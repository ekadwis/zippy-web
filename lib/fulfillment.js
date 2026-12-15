'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const STOCK_FILE = path.join(ROOT_DIR, 'stock', 'akun.json');
const LOGS_DIR = path.join(ROOT_DIR, 'logs');
const FULFILLED_LOG = path.join(LOGS_DIR, 'fulfilled.jsonl');

const AUTO_SLUGS = new Set(['canva-pro-edu', 'netflix', 'viu']);

function ensureLogsDir() {
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }
}

function readStock() {
  if (!fs.existsSync(STOCK_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(STOCK_FILE, 'utf8'));
  } catch (_) {
    return null;
  }
}

function writeStock(data) {
  const dir = path.dirname(STOCK_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(STOCK_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getFulfillmentByOrderId(orderId) {
  if (!orderId || !fs.existsSync(FULFILLED_LOG)) return null;
  const lines = fs.readFileSync(FULFILLED_LOG, 'utf8').split(/\r?\n/).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const row = JSON.parse(lines[i]);
      if (row.order_id === orderId) return row;
    } catch (_) { /* ignore */ }
  }
  return null;
}

function saveFulfillment(record) {
  ensureLogsDir();
  fs.appendFileSync(FULFILLED_LOG, JSON.stringify(record) + '\n', 'utf8');
}

function isAutoProduct(meta) {
  if (!meta || meta.type !== 'premium') return false;
  const slug = String(meta.slug || meta.product || '').toLowerCase();
  return AUTO_SLUGS.has(slug) || slug.includes('canva') || slug.includes('netflix') || slug.includes('viu');
}

/**
 * Cek ketersediaan stok sebelum membuat tagihan QRIS di Sumopod.
 */
function checkStockAvailability(meta) {
  if (!isAutoProduct(meta)) {
    return { available: true, isAuto: false };
  }

  const stock = readStock();
  if (!stock) {
    return {
      available: false,
      isAuto: true,
      error: 'File stok otomatis belum tersedia di server. Silakan order via WhatsApp Admin.'
    };
  }

  const slug = String(meta.slug || '').toLowerCase();
  if (slug.includes('canva')) {
    const canva = stock.canva || {};
    const dIdx = String(meta.durasiIndex ?? 0);
    const url = (canva.invite_urls && canva.invite_urls[dIdx]) || canva.default_invite_url || '';
    if (!url) {
      return {
        available: false,
        isAuto: true,
        error: 'Link invite tim Canva belum dikonfigurasi. Silakan order via WhatsApp Admin.'
      };
    }
    return { available: true, isAuto: true };
  }

  const dIdx = String(meta.durasiIndex ?? 0);
  const pool = stock.accounts && stock.accounts[slug] && stock.accounts[slug][dIdx];
  if (!Array.isArray(pool) || pool.length === 0) {
    return {
      available: false,
      isAuto: true,
      error: `Stok otomatis untuk ${meta.product} (${meta.durasi}) sedang habis. Silakan order via WhatsApp Admin.`
    };
  }

  return { available: true, isAuto: true, remaining: pool.length };
}

/**
 * Proses pengiriman otomatis (idempoten per order_id).
 */
function fulfillOrder(order) {
  if (!order || !order.order_id || !isAutoProduct(order.meta)) {
    return null;
  }

  // Cek apakah sudah pernah dipenuhi (idempotency)
  const existing = getFulfillmentByOrderId(order.order_id);
  if (existing) return existing;

  const stock = readStock();
  if (!stock) {
    const failRec = {
      order_id: order.order_id,
      fulfilled_at: new Date().toISOString(),
      type: 'out_of_stock',
      message: 'Stok server tidak ditemukan. Hubungi Admin WhatsApp.'
    };
    saveFulfillment(failRec);
    return failRec;
  }

  const meta = order.meta;
  const slug = String(meta.slug || meta.product || '').toLowerCase();
  const dIdx = String(meta.durasiIndex ?? 0);

  if (slug.includes('canva')) {
    const canva = stock.canva || {};
    const inviteUrl = (canva.invite_urls && canva.invite_urls[dIdx]) || canva.default_invite_url || '';
    const rec = {
      order_id: order.order_id,
      fulfilled_at: new Date().toISOString(),
      type: 'canva_invite',
      product: meta.product,
      durasi: meta.durasi,
      team_name: canva.team_name || 'AEZ Team',
      invite_url: inviteUrl,
      catatan: canva.catatan || ''
    };
    saveFulfillment(rec);
    return rec;
  }

  const pool = stock.accounts && stock.accounts[slug] && stock.accounts[slug][dIdx];
  if (!Array.isArray(pool) || pool.length === 0) {
    const failRec = {
      order_id: order.order_id,
      fulfilled_at: new Date().toISOString(),
      type: 'out_of_stock',
      product: meta.product,
      durasi: meta.durasi,
      message: 'Stok akun habis saat pembayaran masuk. Silakan klaim langsung ke Admin WhatsApp dengan Order ID ini.'
    };
    saveFulfillment(failRec);
    return failRec;
  }

  // Ambil 1 akun paling atas dan simpan sisa stok
  const account = pool.shift();
  writeStock(stock);

  const rec = {
    order_id: order.order_id,
    fulfilled_at: new Date().toISOString(),
    type: 'account',
    product: meta.product,
    durasi: meta.durasi,
    account: {
      email: account.email || '',
      password: account.password || '',
      profile: account.profile || '',
      pin: account.pin || '',
      catatan: account.catatan || ''
    }
  };
  saveFulfillment(rec);
  return rec;
}

module.exports = {
  checkStockAvailability,
  fulfillOrder,
  getFulfillmentByOrderId
};
