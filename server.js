'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');
const { URL } = require('url');
const { resolveOrder } = require('./lib/pricing');

function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const PORT = parseInt(process.env.PORT || '3000', 10);
const SITE_URL = (process.env.SITE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const AUTO_QRIS_ENABLED = String(process.env.AUTO_QRIS_ENABLED || 'false').toLowerCase() === 'true';
const SUMOPOD_ENV = (process.env.SUMOPOD_ENV || 'sandbox').toLowerCase();
const SUMOPOD_BASE_URL = (
  process.env.SUMOPOD_BASE_URL ||
  (SUMOPOD_ENV === 'live' ? 'https://api-pay.sumopod.com' : 'https://api-pay-sandbox.sumopod.com')
).replace(/\/+$/, '');
const SUMOPOD_API_KEY = process.env.SUMOPOD_API_KEY || '';
const SUMOPOD_WEBHOOK_TOKEN = process.env.SUMOPOD_WEBHOOK_TOKEN || '';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '';
const GITHUB_WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || '';

const LOGS_DIR = path.join(__dirname, 'logs');
const ORDERS_LOG = path.join(LOGS_DIR, 'orders.jsonl');
const WEBHOOKS_LOG = path.join(LOGS_DIR, 'webhooks.jsonl');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const BLOCKED_PREFIXES = ['/logs', '/lib', '/.git', '/node_modules'];
const BLOCKED_FILES = new Set(['/.env', '/.env.example', '/server.js', '/package.json']);

function ensureLogsDir() {
  if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });
}

function appendJsonl(filePath, obj) {
  ensureLogsDir();
  fs.appendFileSync(filePath, JSON.stringify(obj) + '\n', 'utf8');
}

function findOrderById(orderId) {
  if (!fs.existsSync(ORDERS_LOG)) return null;
  const lines = fs.readFileSync(ORDERS_LOG, 'utf8').split(/\r?\n/).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const row = JSON.parse(lines[i]);
      if (row.order_id === orderId) return row;
    } catch (_) { /* ignore */ }
  }
  return null;
}

function findLatestWebhookByOrderId(orderId) {
  if (!fs.existsSync(WEBHOOKS_LOG)) return null;
  const lines = fs.readFileSync(WEBHOOKS_LOG, 'utf8').split(/\r?\n/).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const row = JSON.parse(lines[i]);
      const oid = row.order_id || (row.data && row.data.order_id);
      if (oid === orderId) return row;
    } catch (_) { /* ignore */ }
  }
  return null;
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function readRequestBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload terlalu besar'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function timingSafeEqualStr(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function formatRp(num) {
  return 'Rp ' + (Number(num) || 0).toLocaleString('id-ID');
}

async function sendTelegramNotification(text) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });
  } catch (err) {
    console.error('[Telegram] Gagal kirim notifikasi:', err.message);
  }
}

async function handleCreatePayment(req, res) {
  if (!AUTO_QRIS_ENABLED) {
    return sendJson(res, 503, {
      ok: false,
      error: 'Pembayaran QRIS otomatis sedang dinonaktifkan sementara. Silakan konsultasi & order via WhatsApp Admin.'
    });
  }
  if (!SUMOPOD_API_KEY) {
    return sendJson(res, 503, {
      ok: false,
      error: 'Payment gateway Sumopod belum dikonfigurasi.'
    });
  }

  let payload;
  try {
    payload = JSON.parse((await readRequestBody(req)) || '{}');
  } catch (_) {
    return sendJson(res, 400, { ok: false, error: 'Body JSON tidak valid.' });
  }

  const resolved = resolveOrder(payload);
  if (!resolved.ok) {
    return sendJson(res, resolved.status || 400, { ok: false, error: resolved.error });
  }

  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const orderId = `ZP-${Date.now()}-${rand}`;

  try {
    const apiRes = await fetch(`${SUMOPOD_BASE_URL}/api/v1/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': SUMOPOD_API_KEY
      },
      body: JSON.stringify({
        order_id: orderId,
        amount: resolved.amount,
        currency: 'IDR',
        payment_method_type_code: 'QRIS'
      })
    });

    const data = await apiRes.json().catch(() => ({}));
    if (!apiRes.ok) {
      return sendJson(res, 502, {
        ok: false,
        error: data.message || data.error || `Gagal membuat tagihan Sumopod (HTTP ${apiRes.status}).`
      });
    }

    const payData = data.data || data;
    const paymentLinkUrl = payData.payment_link_url || payData.checkout_url || '';

    appendJsonl(ORDERS_LOG, {
      order_id: orderId,
      created_at: new Date().toISOString(),
      env: SUMOPOD_ENV,
      amount: resolved.amount,
      product_name: resolved.productName,
      summary: resolved.summary,
      meta: resolved.meta,
      payment_link_url: paymentLinkUrl,
      sumopod_payment_id: payData.id || payData.payment_id || null
    });

    return sendJson(res, 200, {
      ok: true,
      order_id: orderId,
      amount: resolved.amount,
      product_name: resolved.productName,
      payment_link_url: paymentLinkUrl
    });
  } catch (err) {
    return sendJson(res, 502, {
      ok: false,
      error: 'Tidak dapat terhubung ke server Sumopod.'
    });
  }
}

async function handleWebhookSumopod(req, res) {
  if (SUMOPOD_WEBHOOK_TOKEN) {
    const incomingToken = req.headers['x-webhook-token'] || '';
    if (!timingSafeEqualStr(incomingToken, SUMOPOD_WEBHOOK_TOKEN)) {
      return sendJson(res, 401, { ok: false, error: 'Invalid webhook token' });
    }
  }

  let body;
  try {
    body = JSON.parse((await readRequestBody(req)) || '{}');
  } catch (_) {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
  }

  const eventName = body.event || body.type || '';
  const payloadData = body.data || body;
  const orderId = payloadData.order_id || body.order_id || '';
  const status = payloadData.status || body.status || '';

  appendJsonl(WEBHOOKS_LOG, {
    received_at: new Date().toISOString(),
    event: eventName,
    order_id: orderId,
    status,
    raw: body
  });

  if (eventName === 'payment.completed' || status === 'completed' || status === 'paid') {
    const order = orderId ? findOrderById(orderId) : null;
    const amount = payloadData.amount || (order && order.amount) || 0;
    const netAmount = payloadData.net_amount || amount;
    const m = (order && order.meta) || {};
    const badge = SUMOPOD_ENV === 'sandbox' ? '🧪 [SANDBOX] ' : '';

    let details = '';
    if (m.customerName) details += `\n👤 Klien: ${m.customerName}`;
    if (m.customerWa) details += `\n📱 WA: ${m.customerWa}`;
    if (m.brief) details += `\n📝 Brief: ${m.brief}`;

    const msg =
      `${badge}✅ <b>ORDER PROJECT LUNAS — ZIPPY STORE</b>\n\n` +
      `🆔 Order ID: <code>${orderId || '-'}</code>\n` +
      `📦 Paket: <b>${order ? order.product_name : 'Order Sumopod'}</b>\n` +
      `💰 Nominal: <b>${formatRp(amount)}</b> (Net: ${formatRp(netAmount)})` +
      details;

    sendTelegramNotification(msg);
  }

  return sendJson(res, 200, { received: true });
}

function handleOrderStatus(req, res, parsedUrl) {
  const orderId = (parsedUrl.searchParams.get('order_id') || '').trim();
  if (!orderId) return sendJson(res, 400, { ok: false, error: 'Parameter order_id wajib diisi.' });

  const order = findOrderById(orderId);
  if (!order) return sendJson(res, 404, { ok: false, error: 'Order ID tidak ditemukan.' });

  const wh = findLatestWebhookByOrderId(orderId);
  let status = 'pending';
  if (wh) {
    if (wh.event === 'payment.completed' || wh.status === 'completed' || wh.status === 'paid') status = 'completed';
    else if (wh.event === 'payment.failed' || wh.status === 'failed') status = 'failed';
    else if (wh.event === 'payment.expired' || wh.status === 'expired') status = 'expired';
  }

  return sendJson(res, 200, {
    ok: true,
    order_id: order.order_id,
    status,
    amount: order.amount,
    product_name: order.product_name,
    summary: order.summary,
    created_at: order.created_at,
    payment_link_url: order.payment_link_url
  });
}

async function handleGithubWebhook(req, res) {
  if (!GITHUB_WEBHOOK_SECRET) {
    return sendJson(res, 503, { ok: false, error: 'GITHUB_WEBHOOK_SECRET belum diatur.' });
  }
  let rawBody = '';
  try {
    rawBody = await readRequestBody(req, 2 * 1024 * 1024);
  } catch (_) {
    return sendJson(res, 400, { ok: false, error: 'Payload tidak valid.' });
  }

  const sig = String(req.headers['x-hub-signature-256'] || '');
  const expected = 'sha256=' + crypto.createHmac('sha256', GITHUB_WEBHOOK_SECRET).update(rawBody).digest('hex');
  if (!timingSafeEqualStr(sig, expected)) {
    return sendJson(res, 401, { ok: false, error: 'Invalid GitHub signature.' });
  }

  const event = String(req.headers['x-github-event'] || '');
  if (event === 'ping') return sendJson(res, 200, { ok: true, msg: 'pong' });
  if (event !== 'push') return sendJson(res, 200, { ok: true, ignored: true, event });

  let payload = {};
  try { payload = JSON.parse(rawBody || '{}'); } catch (_) { /* ignore */ }
  if (payload.ref && payload.ref !== 'refs/heads/main') {
    return sendJson(res, 200, { ok: true, ignored: true, ref: payload.ref });
  }

  sendJson(res, 200, { ok: true, deploying: true });

  exec('git pull origin main', { cwd: __dirname }, (err, stdout, stderr) => {
    if (err) {
      sendTelegramNotification(`⚠️ <b>Auto-Deploy Gagal</b>\n<code>${stderr || err.message}</code>`);
      return;
    }
    const commitMsg = (payload.head_commit && payload.head_commit.message) || 'Update terbaru';
    sendTelegramNotification(`🔄 <b>Auto-Deploy VPS Berhasil!</b>\n📝 Commit: ${commitMsg}\n<code>${stdout.trim()}</code>`);
    if (stdout.includes('server.js') || stdout.includes('lib/')) {
      setTimeout(() => { exec('pm2 restart zippy-web', { cwd: __dirname }); }, 600);
    }
  });
}

function serveStaticFile(req, res, parsedUrl) {
  let reqPath = decodeURIComponent(parsedUrl.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  if (BLOCKED_FILES.has(reqPath) || BLOCKED_PREFIXES.some((p) => reqPath.startsWith(p))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const cleanHtmlPath = filePath + '.html';
    if (fs.existsSync(cleanHtmlPath) && !fs.statSync(cleanHtmlPath).isDirectory()) {
      filePath = cleanHtmlPath;
    } else {
      const notFoundPath = path.join(__dirname, '404.html');
      if (fs.existsSync(notFoundPath)) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        fs.createReadStream(notFoundPath).pipe(res);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
      }
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      env: SUMOPOD_ENV,
      auto_qris_enabled: AUTO_QRIS_ENABLED,
      sumopod_configured: Boolean(SUMOPOD_API_KEY)
    });
  }
  if (req.method === 'POST' && pathname === '/api/create-payment') return handleCreatePayment(req, res);
  if (req.method === 'POST' && pathname === '/api/webhook/sumopod') return handleWebhookSumopod(req, res);
  if (req.method === 'POST' && pathname === '/api/github-webhook') return handleGithubWebhook(req, res);
  if (req.method === 'GET' && pathname === '/api/order-status') return handleOrderStatus(req, res, parsedUrl);
  if (req.method === 'GET' || req.method === 'HEAD') return serveStaticFile(req, res, parsedUrl);

  sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
});

server.listen(PORT, () => {
  console.log(`[Zippy Store] Studio Web Server berjalan di http://localhost:${PORT} (QRIS: ${AUTO_QRIS_ENABLED ? SUMOPOD_ENV : 'OFF'})`);
});
