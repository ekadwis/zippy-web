'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function readJsonData(filename) {
  const filePath = path.join(DATA_DIR, filename);
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Hitung harga sosmed (identik dengan logika di js/app.js)
 */
function hitungHargaSosmed(pakets, jumlah, isIgTtViews) {
  const qty = parseInt(jumlah, 10) || 0;
  if (qty <= 0) return { harga: 0, unit: 0, tier: '-' };

  if (isIgTtViews) {
    if (qty < 1000) return { harga: 0, unit: 0, tier: 'invalid_min' };
    let harga = 0;
    let tier = '';
    if (qty >= 100000) {
      harga = (qty / 100000) * 110000;
      tier = '>=100k';
    } else if (qty >= 10000) {
      harga = (qty / 10000) * 15000;
      tier = '10k-99k';
    } else {
      harga = (qty / 1000) * 2000;
      tier = '1k-9k';
    }
    harga = Math.round(harga / 100) * 100;
    return { harga, unit: Number((harga / qty).toFixed(4)), tier };
  }

  if (!Array.isArray(pakets) || pakets.length === 0) {
    return { harga: 0, unit: 0, tier: '-' };
  }

  const sorted = pakets
    .map((p) => ({ jumlah: parseInt(p.jumlah, 10), harga: Number(p.harga) }))
    .filter((p) => p.jumlah > 0)
    .sort((a, b) => a.jumlah - b.jumlah);

  if (sorted.length === 0) return { harga: 0, unit: 0, tier: '-' };

  const exact = sorted.find((p) => p.jumlah === qty);
  if (exact) {
    return {
      harga: Math.round(exact.harga),
      unit: Number((exact.harga / qty).toFixed(2)),
      tier: `Paket Pas (${qty})`
    };
  }

  let chosen = sorted[0];
  for (const p of sorted) {
    if (qty >= p.jumlah) chosen = p;
  }

  const ratePerUnit = chosen.harga / chosen.jumlah;
  const harga = Math.round((qty * ratePerUnit) / 100) * 100;
  return {
    harga,
    unit: Number(ratePerUnit.toFixed(2)),
    tier: `Tier ${chosen.jumlah}`
  };
}

/**
 * Validasi payload order dari client dan hitung harga resmi di server.
 * Mengembalikan { ok: true, amount, productName, summary, meta } atau { ok: false, error, status }
 */
function resolveOrder(payload) {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, status: 400, error: 'Payload tidak valid.' };
  }

  const type = String(payload.type || '').trim();
  const note = String(payload.note || '').trim().slice(0, 300);
  const customerWa = String(payload.customerWa || '').trim().slice(0, 30);
  const customerEmail = String(payload.customerEmail || '').trim().slice(0, 120);

  if (type === 'premium') {
    const list = readJsonData('premium.json');
    const slug = String(payload.productSlug || '').trim();
    const dIdx = parseInt(payload.durasiIndex, 10);

    const prod = list.find((p) => p.is_active !== false && (p.slug === slug || String(p.id) === slug));
    if (!prod) {
      return { ok: false, status: 404, error: 'Produk aplikasi premium tidak ditemukan atau nonaktif.' };
    }
    if (!Array.isArray(prod.durasi) || isNaN(dIdx) || dIdx < 0 || dIdx >= prod.durasi.length) {
      return { ok: false, status: 400, error: 'Pilihan durasi tidak valid.' };
    }

    const dur = prod.durasi[dIdx];
    const amount = Math.round(Number(dur.harga) || 0);
    if (amount <= 0) {
      return { ok: false, status: 400, error: 'Harga produk tidak valid.' };
    }

    if (String(prod.slug || '').includes('canva') && !customerEmail) {
      return { ok: false, status: 400, error: 'Email akun Canva wajib diisi.' };
    }

    return {
      ok: true,
      amount,
      productName: `${prod.nama} — ${dur.label}`,
      summary: `${prod.nama} (${dur.label})`,
      meta: {
        type,
        slug: prod.slug || String(prod.id),
        durasiIndex: dIdx,
        product: prod.nama,
        durasi: dur.label,
        customerEmail,
        customerWa,
        note
      }
    };
  }

  if (type === 'otp') {
    const list = readJsonData('otp.json');
    const otpId = String(payload.otpId || '').trim();
    const prod = list.find((p) => p.is_active !== false && String(p.id) === otpId);
    if (!prod) {
      return { ok: false, status: 404, error: 'Layanan OTP tidak ditemukan atau nonaktif.' };
    }
    const amount = Math.round(Number(prod.harga) || 0);
    if (amount <= 0) {
      return { ok: false, status: 400, error: 'Harga layanan OTP tidak valid.' };
    }

    return {
      ok: true,
      amount,
      productName: `Nomor OTP ${prod.nama}`,
      summary: `Sewa Nomor OTP ${prod.nama}`,
      meta: { type, product: prod.nama, customerWa, note }
    };
  }

  if (type === 'flash_sale') {
    const fsData = readJsonData('flash-sale.json');
    if (!fsData || !fsData.is_active) {
      return { ok: false, status: 400, error: 'Promo Flash Sale sedang tidak aktif.' };
    }
    if (fsData.end_time) {
      const endMs = new Date(String(fsData.end_time).replace(/-/g, '/')).getTime();
      if (!isNaN(endMs) && Date.now() > endMs) {
        return { ok: false, status: 400, error: 'Masa berlaku promo Flash Sale sudah berakhir.' };
      }
    }

    const itemId = String(payload.itemId || '').trim();
    const item = (fsData.items || []).find((i) => String(i.id) === itemId);
    if (!item) {
      return { ok: false, status: 404, error: 'Item promo tidak ditemukan.' };
    }
    const totalQ = parseInt(item.total_quota, 10) || 0;
    const soldQ = parseInt(item.sold_quota, 10) || 0;
    if (totalQ > 0 && soldQ >= totalQ) {
      return { ok: false, status: 400, error: 'Kuota promo untuk item ini sudah habis.' };
    }

    const amount = Math.round(Number(item.discount_price) || 0);
    if (amount <= 0) {
      return { ok: false, status: 400, error: 'Harga promo tidak valid.' };
    }

    return {
      ok: true,
      amount,
      productName: `[PROMO] ${item.name}`,
      summary: `Promo: ${item.name}`,
      meta: { type, product: item.name, customerWa, note }
    };
  }

  if (type === 'sosmed') {
    const smData = readJsonData('sosmed.json');
    const platformId = String(payload.platformId || '').trim();
    const layananId = String(payload.layananId || '').trim();

    const plat = (smData.platforms || []).find((p) => p.is_active !== false && String(p.id) === platformId);
    if (!plat) {
      return { ok: false, status: 404, error: 'Platform sosmed tidak ditemukan.' };
    }

    const lay = (plat.layanans || []).find((l) => l.is_active !== false && String(l.id) === layananId);
    if (!lay) {
      return { ok: false, status: 404, error: 'Kategori layanan sosmed tidak ditemukan.' };
    }

    const slug = String(lay.slug || '').toLowerCase();
    const namaLow = String(lay.nama || '').toLowerCase();
    const isIgTtViews = slug.includes('views-instagram') || slug.includes('views-tiktok') ||
      (namaLow.includes('views') && (namaLow.includes('instagram') || namaLow.includes('tiktok')));

    const minOrder = parseInt(lay.min_order, 10) || 100;
    const maxOrder = parseInt(lay.max_order, 10) || 100000;
    const isMass = Boolean(payload.isMass);

    if (isMass) {
      const items = Array.isArray(payload.items) ? payload.items : [];
      if (items.length === 0 || items.length > 50) {
        return { ok: false, status: 400, error: 'Order massal harus berisi 1 sampai 50 target.' };
      }

      let totalAmount = 0;
      let totalQty = 0;
      const cleanItems = [];

      for (let i = 0; i < items.length; i++) {
        const it = items[i] || {};
        const tgt = String(it.target || '').trim().slice(0, 250);
        const qty = parseInt(it.jumlah, 10);
        if (!tgt || isNaN(qty) || qty < minOrder || qty > maxOrder) {
          return {
            ok: false,
            status: 400,
            error: `Baris #${i + 1}: Target kosong atau jumlah di luar batas (${minOrder} - ${maxOrder}).`
          };
        }
        const calc = hitungHargaSosmed(lay.pakets || [], qty, isIgTtViews);
        if (calc.harga <= 0) {
          return { ok: false, status: 400, error: `Baris #${i + 1}: Gagal menghitung harga.` };
        }
        totalAmount += calc.harga;
        totalQty += qty;
        cleanItems.push({ target: tgt, jumlah: qty, harga: calc.harga });
      }

      return {
        ok: true,
        amount: Math.round(totalAmount),
        productName: `${plat.nama} - ${lay.nama} (Massal ${cleanItems.length} Target)`,
        summary: `${plat.nama} ${lay.nama} (${cleanItems.length} target, total ${totalQty})`,
        meta: {
          type,
          isMass: true,
          platform: plat.nama,
          layanan: lay.nama,
          service_id: lay.service_id || '',
          items: cleanItems,
          totalQty,
          customerWa,
          note
        }
      };
    }

    const target = String(payload.target || '').trim().slice(0, 250);
    const qty = parseInt(payload.jumlah, 10);
    if (!target) {
      return { ok: false, status: 400, error: 'Target (Link/Username) wajib diisi.' };
    }
    if (isNaN(qty) || qty < minOrder || qty > maxOrder) {
      return { ok: false, status: 400, error: `Jumlah pesanan harus antara ${minOrder} dan ${maxOrder}.` };
    }

    const calc = hitungHargaSosmed(lay.pakets || [], qty, isIgTtViews);
    if (calc.harga <= 0) {
      return { ok: false, status: 400, error: 'Gagal menghitung harga layanan.' };
    }

    return {
      ok: true,
      amount: Math.round(calc.harga),
      productName: `${plat.nama} - ${lay.nama} (${qty})`,
      summary: `${plat.nama} ${lay.nama} x${qty}`,
      meta: {
        type,
        isMass: false,
        platform: plat.nama,
        layanan: lay.nama,
        service_id: lay.service_id || '',
        target,
        jumlah: qty,
        customerWa,
        note
      }
    };
  }

  return { ok: false, status: 400, error: 'Tipe order tidak dikenali.' };
}

module.exports = {
  hitungHargaSosmed,
  resolveOrder
};
