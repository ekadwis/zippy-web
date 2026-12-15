'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const STOCK_FILE = path.join(ROOT_DIR, 'stock', 'akun.json');
const PREMIUM_FILE = path.join(ROOT_DIR, 'data', 'premium.json');

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readStock() {
  if (!fs.existsSync(STOCK_FILE)) {
    return {
      canva: { default_invite_url: '', team_name: 'AEZ Team', catatan: '' },
      accounts: { netflix: {}, viu: {} }
    };
  }
  return JSON.parse(fs.readFileSync(STOCK_FILE, 'utf8'));
}

function writeStock(data) {
  const dir = path.dirname(STOCK_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(STOCK_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getDurasiMap(slug) {
  try {
    const list = JSON.parse(fs.readFileSync(PREMIUM_FILE, 'utf8'));
    const prod = list.find((p) => String(p.slug || '').toLowerCase() === slug);
    return prod && Array.isArray(prod.durasi) ? prod.durasi : [];
  } catch (_) {
    return [];
  }
}

function formatAccountLine(a) {
  const base = `${a.email || ''}:${a.password || ''}`;
  if (a.profile || a.pin) {
    return `${base}:${a.profile || ''}:${a.pin || ''}`;
  }
  return base;
}

function handleCommand(rawText) {
  const text = String(rawText || '').trim();
  if (!text.startsWith('/')) return null;

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const firstLineParts = lines[0].split(/\s+/);
  const cmd = firstLineParts[0].split('@')[0].toLowerCase();

  if (cmd === '/start' || cmd === '/help') {
    const nfDur = getDurasiMap('netflix').map((d, i) => `  <code>${i}</code> = ${escHtml(d.label)}`).join('\n');
    const viuDur = getDurasiMap('viu').map((d, i) => `  <code>${i}</code> = ${escHtml(d.label)}`).join('\n');
    return (
      `🤖 <b>ADMIN STOK BOT — ZIPPY STORE</b>\n\n` +
      `<b>Perintah Tersedia:</b>\n` +
      `• <code>/stok</code> — Cek sisa stok &amp; link Canva\n` +
      `• <code>/list netflix [index]</code> — Lihat daftar akun\n` +
      `• <code>/list viu [index]</code> — Lihat daftar akun\n` +
      `• <code>/add netflix 0 email:pass:profile:pin</code> — Tambah 1 akun\n` +
      `• <code>/add netflix 0</code> + baris baru (banyak akun sekaligus)\n` +
      `• <code>/add viu 0 email:pass</code> — Tambah akun Viu\n` +
      `• <code>/del netflix 0 1</code> — Hapus akun nomor 1\n` +
      `• <code>/setcanva https://...</code> — Ganti link invite Canva\n\n` +
      `<b>Index Durasi Netflix:</b>\n${nfDur || '-'}\n\n` +
      `<b>Index Durasi Viu:</b>\n${viuDur || '-'}`
    );
  }

  if (cmd === '/stok') {
    const stock = readStock();
    const canvaUrl = (stock.canva && stock.canva.default_invite_url) || '(belum diisi)';
    let out = `📦 <b>RINGKASAN STOK OTOMATIS</b>\n\n`;
    out += `🎨 <b>Canva PRO EDU:</b>\n<code>${escHtml(canvaUrl)}</code>\n\n`;

    for (const slug of ['netflix', 'viu']) {
      const durasiList = getDurasiMap(slug);
      const poolObj = (stock.accounts && stock.accounts[slug]) || {};
      out += `🎬 <b>${slug.toUpperCase()}:</b>\n`;
      if (durasiList.length === 0) {
        out += `  (tidak ada data durasi)\n`;
      } else {
        durasiList.forEach((d, idx) => {
          const count = Array.isArray(poolObj[String(idx)]) ? poolObj[String(idx)].length : 0;
          out += `  [<code>${idx}</code>] ${escHtml(d.label)}: <b>${count}</b> akun\n`;
        });
      }
      out += '\n';
    }
    return out.trim();
  }

  if (cmd === '/list') {
    const slug = (firstLineParts[1] || '').toLowerCase();
    if (!['netflix', 'viu'].includes(slug)) {
      return '⚠️ Gunakan: <code>/list netflix</code> atau <code>/list viu</code> (opsional tambah index, misal <code>/list netflix 0</code>)';
    }
    const stock = readStock();
    const poolObj = (stock.accounts && stock.accounts[slug]) || {};
    const durasiList = getDurasiMap(slug);
    const filterIdx = firstLineParts[2];

    const keys = filterIdx !== undefined ? [String(filterIdx)] : Object.keys(poolObj);
    let out = `📋 <b>LIST STOK ${slug.toUpperCase()}</b>\n\n`;
    let totalShown = 0;

    for (const k of keys) {
      const arr = Array.isArray(poolObj[k]) ? poolObj[k] : [];
      if (arr.length === 0 && filterIdx === undefined) continue;
      const label = (durasiList[Number(k)] && durasiList[Number(k)].label) || `Index ${k}`;
      out += `<b>[${k}] ${escHtml(label)} (${arr.length}):</b>\n`;
      if (arr.length === 0) {
        out += `  <i>Kosong</i>\n`;
      } else {
        arr.forEach((a, i) => {
          out += `  ${i + 1}. <code>${escHtml(formatAccountLine(a))}</code>\n`;
          totalShown++;
        });
      }
      out += '\n';
    }

    if (totalShown === 0 && filterIdx === undefined) {
      out += `<i>Semua stok ${slug} saat ini kosong.</i>`;
    }
    return out.trim();
  }

  if (cmd === '/add') {
    const slug = (firstLineParts[1] || '').toLowerCase();
    const idxStr = firstLineParts[2];
    if (!['netflix', 'viu'].includes(slug) || idxStr === undefined || isNaN(parseInt(idxStr, 10))) {
      return (
        '⚠️ Format salah.\nContoh:\n' +
        '<code>/add netflix 0 email:pass:profile:pin</code>\n' +
        'atau multi-baris:\n<code>/add netflix 0\nemail1:pass1:Profile 1:1234\nemail2:pass2:Profile 2:5678</code>'
      );
    }

    const durasiIdx = String(parseInt(idxStr, 10));
    const entries = [];

    // Cek jika ada akun di baris pertama setelah index
    if (firstLineParts.length >= 4) {
      entries.push(firstLineParts.slice(3).join(' '));
    }
    // Tambahkan semua baris berikutnya
    for (let i = 1; i < lines.length; i++) {
      entries.push(lines[i]);
    }

    if (entries.length === 0) {
      return '⚠️ Tidak ada akun yang dimasukkan. Format: <code>email:pass:profile:pin</code>';
    }

    const stock = readStock();
    if (!stock.accounts) stock.accounts = {};
    if (!stock.accounts[slug]) stock.accounts[slug] = {};
    if (!Array.isArray(stock.accounts[slug][durasiIdx])) stock.accounts[slug][durasiIdx] = [];

    let added = 0;
    const failed = [];

    for (const line of entries) {
      const parts = line.split(':');
      const email = (parts[0] || '').trim();
      const password = (parts[1] || '').trim();
      const profile = (parts[2] || '').trim();
      const pin = (parts[3] || '').trim();

      if (!email || !password) {
        failed.push(line);
        continue;
      }

      stock.accounts[slug][durasiIdx].push({
        email,
        password,
        profile,
        pin,
        catatan: slug === 'netflix'
          ? 'Jangan ubah password atau profile lain.'
          : 'Login sesuai ketentuan paket.'
      });
      added++;
    }

    writeStock(stock);
    const totalNow = stock.accounts[slug][durasiIdx].length;
    let res = `✅ Berhasil menambahkan <b>${added}</b> akun ke <b>${slug.toUpperCase()} [${durasiIdx}]</b>.\nTotal stok sekarang: <b>${totalNow}</b> akun.`;
    if (failed.length > 0) {
      res += `\n\n⚠️ Gagal parse ${failed.length} baris (format harus minimal <code>email:pass</code>).`;
    }
    return res;
  }

  if (cmd === '/del') {
    const slug = (firstLineParts[1] || '').toLowerCase();
    const idxStr = firstLineParts[2];
    const numStr = firstLineParts[3];
    const num = parseInt(numStr, 10);

    if (!['netflix', 'viu'].includes(slug) || idxStr === undefined || isNaN(num) || num < 1) {
      return '⚠️ Format: <code>/del netflix 0 1</code> (hapus akun urutan ke-1 pada index 0).';
    }

    const durasiIdx = String(parseInt(idxStr, 10));
    const stock = readStock();
    const arr = stock.accounts && stock.accounts[slug] && stock.accounts[slug][durasiIdx];
    if (!Array.isArray(arr) || num > arr.length) {
      return `⚠️ Akun nomor ${num} tidak ditemukan di ${slug} [${durasiIdx}].`;
    }

    const removed = arr.splice(num - 1, 1)[0];
    writeStock(stock);
    return `🗑️ Berhasil menghapus: <code>${escHtml(formatAccountLine(removed))}</code>\nSisa stok ${slug} [${durasiIdx}]: <b>${arr.length}</b> akun.`;
  }

  if (cmd === '/setcanva') {
    const url = firstLineParts.slice(1).join(' ').trim();
    if (!url || !url.startsWith('http')) {
      return '⚠️ Format: <code>/setcanva https://www.canva.com/brand/join?token=...</code>';
    }
    const stock = readStock();
    if (!stock.canva) stock.canva = { team_name: 'AEZ Team', catatan: '' };
    stock.canva.default_invite_url = url;
    writeStock(stock);
    return `✅ Link invite Canva PRO EDU berhasil diperbarui:\n<code>${escHtml(url)}</code>`;
  }

  return '❓ Perintah tidak dikenali. Ketik /help untuk melihat daftar perintah admin.';
}

async function sendReply(token, chatId, text) {
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });
  } catch (err) {
    console.error('[Telegram Bot] Gagal balas pesan:', err.message);
  }
}

function startTelegramPolling(token, adminChatId) {
  if (!token || !adminChatId) return;
  let offset = 0;

  async function poll() {
    try {
      const url = `https://api.telegram.org/bot${token}/getUpdates?offset=${offset}&timeout=20`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          offset = upd.update_id + 1;
          const msg = upd.message;
          if (!msg || !msg.text || !msg.chat) continue;
          // Hanya layani chat dari ADMIN_CHAT_ID
          if (String(msg.chat.id) !== String(adminChatId)) continue;
          const reply = handleCommand(msg.text);
          if (reply) {
            await sendReply(token, msg.chat.id, reply);
          }
        }
      }
    } catch (err) {
      await new Promise((r) => setTimeout(r, 3000));
    }
    setImmediate(poll);
  }

  console.log('[Zippy Store] Telegram Admin Bot polling aktif.');
  poll();
}

module.exports = {
  handleCommand,
  startTelegramPolling
};
