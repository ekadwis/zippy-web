// Zippy Store - Static Site Core Engine (GitHub Pages Ready)
(function () {
  const DATA_FILES = {
    pengaturan: 'data/pengaturan.json',
    flashSale: 'data/flash-sale.json',
    statistik: 'data/statistik.json',
    sosmed: 'data/sosmed.json',
    premium: 'data/premium.json',
    otp: 'data/otp.json',
    galeri: 'data/galeri.json'
  };

  function escHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(num) {
    const n = Number(num) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function formatNumber(num) {
    const n = Number(num) || 0;
    return n.toLocaleString('id-ID');
  }

  function cleanWaNumber(raw) {
    const cleaned = String(raw || '').replace(/[^0-9]/g, '');
    if (!cleaned) return '6285177838705';
    if (cleaned.startsWith('0')) return '62' + cleaned.slice(1);
    return cleaned;
  }

  function buildWaUrl(waNumber, message) {
    const num = cleanWaNumber(waNumber);
    if (!message) return 'https://wa.me/' + num;
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(message);
  }

  async function fetchSingleData(key) {
    const fallbackAll = window.ZIPPY_DEFAULT_DATA || {};
    if (window.location.protocol === 'file:') {
      return fallbackAll[key] !== undefined ? fallbackAll[key] : null;
    }
    try {
      const res = await fetch(DATA_FILES[key], { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      return fallbackAll[key] !== undefined ? fallbackAll[key] : null;
    }
  }

  async function loadData(keys) {
    const list = Array.isArray(keys) ? keys : Object.keys(DATA_FILES);
    const needed = list.includes('pengaturan') ? list : ['pengaturan', ...list];
    const entries = await Promise.all(
      needed.map(async (k) => [k, await fetchSingleData(k)])
    );
    const result = {};
    entries.forEach(([k, val]) => {
      result[k] = val;
    });
    return result;
  }

  function renderNavbar(activePage, pengaturan) {
    const navWrap = document.getElementById('site-navbar');
    if (!navWrap) return;

    const set = pengaturan || (window.ZIPPY_DEFAULT_DATA && window.ZIPPY_DEFAULT_DATA.pengaturan) || {};
    const namaToko = set.nama_toko || 'Zippy Store';
    const waLink = buildWaUrl(set.no_wa);
    const isLayanan = ['joki', 'premium', 'canva', 'sosmed', 'otp'].includes(activePage);

    navWrap.innerHTML = `
      <nav class="navbar navbar-expand-lg fixed-top" id="mainNav">
        <div class="container">
          <a class="navbar-brand d-inline-flex align-items-center gap-2" href="index.html">
            <span class="brand-text">${escHtml(namaToko)}</span>
            <span class="badge-est">EST. 2019</span>
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu" aria-controls="navMenu" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="navMenu">
            <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2">
              <li class="nav-item">
                <a class="nav-link ${activePage === 'home' ? 'active' : ''}" href="index.html">Beranda</a>
              </li>

              <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle ${isLayanan ? 'active fw-bold' : ''}" href="#" id="dropdownLayanan" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                  Layanan
                </a>
                <ul class="dropdown-menu dropdown-menu-end shadow-sm border-2" aria-labelledby="dropdownLayanan" style="border-radius:10px; border-color:#18181b">
                  <li>
                    <a class="dropdown-item py-2 d-flex align-items-center gap-2 ${activePage === 'joki' ? 'active' : ''}" href="joki.html">
                      <span class="nav-dot dot-amber"></span> Asistensi &amp; Joki IT/Tugas
                    </a>
                  </li>
                  <li>
                    <a class="dropdown-item py-2 d-flex align-items-center gap-2 ${activePage === 'premium' || activePage === 'canva' ? 'active' : ''}" href="premium.html">
                      <span class="nav-dot dot-blue"></span> Aplikasi Premium
                    </a>
                  </li>
                  <li>
                    <a class="dropdown-item py-2 d-flex align-items-center gap-2 ${activePage === 'sosmed' ? 'active' : ''}" href="sosmed.html">
                      <span class="nav-dot dot-emerald"></span> Social Media Growth (SMM)
                    </a>
                  </li>
                  <li>
                    <a class="dropdown-item py-2 d-flex align-items-center gap-2 ${activePage === 'otp' ? 'active' : ''}" href="otp.html">
                      <span class="nav-dot dot-amber"></span> Sewa Nomor OTP
                    </a>
                  </li>
                </ul>
              </li>

              <li class="nav-item">
                <a class="nav-link ${activePage === 'cara-pesan' ? 'active' : ''}" href="cara-pesan.html">Cara Pesan</a>
              </li>
              <li class="nav-item">
                <a class="nav-link ${activePage === 'testimonials' ? 'active' : ''}" href="testimonials.html">Testimoni</a>
              </li>
              <li class="nav-item">
                <a class="nav-link ${activePage === 'gallery' ? 'active' : ''}" href="gallery.html">Galeri</a>
              </li>
              <li class="nav-item">
                <a class="nav-link ${activePage === 'about' ? 'active' : ''}" href="about.html">Tentang Kami</a>
              </li>

              <li class="nav-item ms-lg-2 my-2 my-lg-0">
                <a class="btn btn-wa-icon d-inline-flex align-items-center justify-content-center" href="${escHtml(waLink)}" target="_blank" rel="noopener" title="Chat WhatsApp Kami" style="width:38px; height:38px; border-radius:50%; background:#25D366; color:#ffffff; font-size:1.15rem; border:2px solid #18181b; box-shadow:2px 2px 0px 0px #18181b; text-decoration:none;">
                  <i class="fab fa-whatsapp"></i>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    `;

    const navbar = document.getElementById('mainNav');
    if (navbar) {
      const handleScroll = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 30);
      };
      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll();
    }
  }

  function renderFooter(pengaturan) {
    const footWrap = document.getElementById('site-footer');
    if (!footWrap) return;

    const set = pengaturan || (window.ZIPPY_DEFAULT_DATA && window.ZIPPY_DEFAULT_DATA.pengaturan) || {};
    const namaToko = set.nama_toko || 'Zippy Store';
    const waLink = buildWaUrl(set.no_wa);
    const igLink = set.ig_link || '#';
    const teleLink = set.tele_link || 'https://t.me/storezippy';
    const twitterLink = set.twitter_link || '#';
    const year = new Date().getFullYear();

    footWrap.innerHTML = `
      <footer class="footer pt-5 pb-4 mt-5">
        <div class="container">
          <div class="row gy-4 gx-lg-5 align-items-start">
            <div class="col-12 col-md-4">
              <div class="footer-brand mb-2">
                <span class="brand-text">${escHtml(namaToko)}</span>
                <span class="badge-est ms-2">EST. 2019</span>
              </div>
              <p class="text-muted-2 small mb-3" style="line-height:1.7">
                Penyedia Layanan Digital Independen untuk pelajar, mahasiswa, dan profesional muda. Menghubungkan kebutuhan tugas, aplikasi premium, dan optimasi digital sejak 2019 dengan ribuan transaksi sukses.
              </p>
              <div class="footer-status-pill d-inline-flex align-items-center gap-2">
                <span class="live-dot"></span>
                <span class="small text-muted-2">Respon Cepat &lt;24 Jam &bull; Layanan Terpercaya</span>
              </div>
            </div>

            <div class="col-6 col-md-3">
              <h6 class="footer-heading mb-3">Layanan Utama</h6>
              <ul class="footer-links list-unstyled small mb-0">
                <li><a href="joki.html">Asistensi Tugas &amp; Coding IT</a></li>
                <li><a href="joki.html">Olah Data Excel &amp; Sheets</a></li>
                <li><a href="joki.html">Pembuatan CV ATS &amp; Administrasi</a></li>
                <li><a href="premium.html">Akun &amp; App Premium (Garansi)</a></li>
                <li><a href="sosmed.html">Sosmed Growth (SMM Panel)</a></li>
                <li><a href="otp.html">Sewa Nomor OTP Verifikasi</a></li>
              </ul>
            </div>

            <div class="col-6 col-md-2">
              <h6 class="footer-heading mb-3">Panduan &amp; Bukti</h6>
              <ul class="footer-links list-unstyled small mb-0">
                <li><a href="cara-pesan.html">Alur &amp; Cara Pesan</a></li>
                <li><a href="testimonials.html">Testimoni Asli</a></li>
                <li><a href="gallery.html">Galeri Pekerjaan</a></li>
                <li><a href="tutorial.html">Tutorial Gratis</a></li>
                <li><a href="about.html">Profil Bisnis</a></li>
              </ul>
            </div>

            <div class="col-12 col-md-3">
              <h6 class="footer-heading mb-3">Metode Pembayaran</h6>
              <div class="payment-badges-wrap mb-3">
                <span class="badge-pay">⚡ QRIS</span>
                <span class="badge-pay">GoPay</span>
                <span class="badge-pay">OVO</span>
                <span class="badge-pay">Dana</span>
                <span class="badge-pay">ShopeePay</span>
                <span class="badge-pay">BCA</span>
                <span class="badge-pay">Mandiri</span>
              </div>
              <h6 class="footer-heading mb-2">Saluran Resmi</h6>
              <div class="d-flex gap-2">
                <a class="social-ico" href="${escHtml(igLink)}" target="_blank" rel="noopener" title="Instagram">IG</a>
                <a class="social-ico" href="${escHtml(teleLink)}" target="_blank" rel="noopener" title="Telegram">TG</a>
                <a class="social-ico" href="${escHtml(twitterLink)}" target="_blank" rel="noopener" title="X (Twitter)">X</a>
                <a class="social-ico" href="${escHtml(waLink)}" target="_blank" rel="noopener" title="WhatsApp">WA</a>
              </div>
            </div>
          </div>

          <div class="footer-bottom d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 border-top mt-4 pt-3">
            <div class="text-muted-2 small">
              &copy; 2019 &ndash; ${year} <strong>${escHtml(namaToko)}</strong> (zippystore.my.id). Hak Cipta Dilindungi.
            </div>
            <div class="text-muted-2 small">
              Penyedia Layanan Digital Independen &bull; Direct WhatsApp &amp; Komunitas
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  function hydrateDynamicLinks(pengaturan) {
    if (!pengaturan) return;
    const waNum = cleanWaNumber(pengaturan.no_wa);
    document.querySelectorAll('[data-wa-direct]').forEach((el) => {
      const msg = el.getAttribute('data-wa-text') || '';
      el.href = buildWaUrl(waNum, msg);
    });
    document.querySelectorAll('[data-wa-display]').forEach((el) => {
      el.textContent = pengaturan.no_wa_tampil || pengaturan.no_wa || '+62 851-7783-8705';
    });
    document.querySelectorAll('[data-tele-link]').forEach((el) => {
      el.href = pengaturan.tele_link || 'https://t.me/storezippy';
    });
    document.querySelectorAll('[data-testi-tele-link]').forEach((el) => {
      const link = pengaturan.testi_tele_link || pengaturan.tele_link || 'https://t.me/klddies';
      el.href = link;
      if (el.hasAttribute('data-show-url')) el.textContent = link;
    });
    document.querySelectorAll('[data-ig-link]').forEach((el) => {
      el.href = pengaturan.ig_link || '#';
    });
    document.querySelectorAll('[data-twitter-link]').forEach((el) => {
      el.href = pengaturan.twitter_link || '#';
    });
  }

  function initReveal() {
    const revealElements = document.querySelectorAll('.reveal:not(.show)');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('show');
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
      );
      revealElements.forEach((el) => io.observe(el));
    } else {
      revealElements.forEach((el) => el.classList.add('show'));
    }
  }

  /**
   * Kalkulasi Harga Sosmed (Identik 100% dengan sosmed_helper.php)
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
        tier = '>=100k (Rate Rp 110.000 / 100k)';
      } else if (qty >= 10000) {
        harga = (qty / 10000) * 15000;
        tier = '10k-99k (Rate Rp 15.000 / 10k)';
      } else {
        harga = (qty / 1000) * 2000;
        tier = '1k-9k (Rate Rp 2.000 / 1k)';
      }
      harga = Math.round(harga / 100) * 100;
      return {
        harga,
        unit: Number((harga / qty).toFixed(4)),
        tier
      };
    }

    if (!Array.isArray(pakets) || pakets.length === 0) {
      return { harga: 0, unit: 0, tier: '-' };
    }

    const sorted = [...pakets]
      .map((p) => ({ jumlah: parseInt(p.jumlah, 10), harga: Number(p.harga) }))
      .filter((p) => p.jumlah > 0)
      .sort((a, b) => a.jumlah - b.jumlah);

    if (sorted.length === 0) return { harga: 0, unit: 0, tier: '-' };

    const exact = sorted.find((p) => p.jumlah === qty);
    if (exact) {
      return {
        harga: Math.round(exact.harga),
        unit: Number((exact.harga / qty).toFixed(2)),
        tier: 'Paket Pas (' + formatNumber(qty) + ')'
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
      tier: 'Ikut Rate Tier ' + formatNumber(chosen.jumlah) + ' (' + formatRupiah(Math.round(chosen.harga)) + '/' + formatNumber(chosen.jumlah) + ')'
    };
  }

  // Render initial shell immediately with fallback, then hydrate once JSON loads
  document.addEventListener('DOMContentLoaded', () => {
    const activePage = document.body.getAttribute('data-page') || 'home';
    const initialSet = (window.ZIPPY_DEFAULT_DATA && window.ZIPPY_DEFAULT_DATA.pengaturan) || {};
    renderNavbar(activePage, initialSet);
    renderFooter(initialSet);
    hydrateDynamicLinks(initialSet);
    initReveal();

    // Sync latest pengaturan.json if hosted over HTTP/HTTPS
    if (window.location.protocol !== 'file:') {
      fetchSingleData('pengaturan').then((freshSet) => {
        if (freshSet) {
          renderNavbar(activePage, freshSet);
          renderFooter(freshSet);
          hydrateDynamicLinks(freshSet);
        }
      });

      const qrisStyle = document.createElement('style');
      qrisStyle.textContent = '.qris-off .btn-qris-premium, .qris-off .btn-qris-otp, .qris-off .btn-qris-fs, .qris-off #btnCanvaQris, .qris-off #btnQrisSosmed { display: none !important; }';
      document.head.appendChild(qrisStyle);

      fetch('/api/health', { cache: 'no-store' })
        .then((r) => r.json())
        .then((h) => {
          if (h && h.auto_qris_enabled === false) {
            document.body.classList.add('qris-off');
          }
        })
        .catch(() => {});
    }
  });

  async function payWithQris(payload, triggerBtn) {
    if (window.location.protocol === 'file:') {
      alert('Pembayaran QRIS otomatis hanya aktif saat website dijalankan lewat server (http/https). Silakan gunakan tombol Order WhatsApp untuk pemesanan manual.');
      return;
    }

    const originalHtml = triggerBtn ? triggerBtn.innerHTML : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = '⏳ Memproses...';
    }

    try {
      const res = await fetch('/api/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        alert(data.error || 'Gagal membuat tagihan QRIS. Silakan coba lagi atau order via WhatsApp.');
        return;
      }

      if (data.order_id) {
        try {
          localStorage.setItem('zippy_last_order_id', data.order_id);
        } catch (_) { /* ignore */ }
      }

      if (data.payment_link_url) {
        window.location.href = data.payment_link_url;
      } else {
        window.location.href = 'payment-status.html?order_id=' + encodeURIComponent(data.order_id);
      }
    } catch (err) {
      alert('Gagal terhubung ke server pembayaran. Silakan gunakan tombol WhatsApp atau coba lagi.');
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = originalHtml;
      }
    }
  }

  window.ZippyApp = {
    escHtml,
    formatRupiah,
    formatNumber,
    cleanWaNumber,
    buildWaUrl,
    loadData,
    initReveal,
    hitungHargaSosmed,
    hydrateDynamicLinks,
    payWithQris
  };
})();
