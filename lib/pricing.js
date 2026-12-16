'use strict';

const fs = require('fs');
const path = require('path');

const PAKET_FILE = path.join(__dirname, '..', 'data', 'paket.json');

function loadPakets() {
  const raw = fs.readFileSync(PAKET_FILE, 'utf8');
  return JSON.parse(raw);
}

/**
 * Validasi paket layanan Web / Landing Page / UI/UX dan tentukan nominal DP atau Lunas di server.
 */
function resolveOrder(payload) {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, status: 400, error: 'Payload tidak valid.' };
  }

  const paketId = String(payload.paketId || '').trim();
  const payType = String(payload.payType || 'dp').toLowerCase() === 'full' ? 'full' : 'dp';
  const customerName = String(payload.customerName || '').trim().slice(0, 100);
  const customerWa = String(payload.customerWa || '').trim().slice(0, 30);
  const brief = String(payload.brief || '').trim().slice(0, 500);

  const list = loadPakets();
  const paket = list.find((p) => p.is_active !== false && String(p.id) === paketId);
  if (!paket) {
    return { ok: false, status: 404, error: 'Paket layanan tidak ditemukan atau sedang nonaktif.' };
  }

  const amount = Math.round(Number(payType === 'full' ? paket.harga : paket.dp_harga) || 0);
  if (amount <= 0) {
    return { ok: false, status: 400, error: 'Nominal paket tidak valid.' };
  }

  const payLabel = payType === 'full' ? 'Bayar Lunas' : 'DP Awal';
  return {
    ok: true,
    amount,
    productName: `${paket.nama} (${payLabel})`,
    summary: `${paket.nama} — ${payLabel}`,
    meta: {
      paketId: paket.id,
      paketNama: paket.nama,
      kategori: paket.kategori,
      payType,
      payLabel,
      fullPrice: paket.harga,
      customerName,
      customerWa,
      brief
    }
  };
}

module.exports = { resolveOrder };
