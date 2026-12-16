// Zippy Store — Web & UI/UX Studio Core Engine
(function () {
  const DEFAULT_SET = {
    nama_toko: 'Zippy Store',
    no_wa: '6285177838705',
    no_wa_tampil: '+62 851-7783-8705',
    email: 'zippystore08@gmail.com',
    ig_link: 'https://instagram.com/zippystoree',
    tele_link: 'https://t.me/storezippy',
    twitter_link: 'https://x.com/yyejiizy'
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
    return 'Rp ' + (Number(num) || 0).toLocaleString('id-ID');
  }

  function cleanWaNumber(raw) {
    const cleaned = String(raw || '').replace(/[^0-9]/g, '');
    if (!cleaned) return '6285177838705';
    return cleaned.startsWith('0') ? '62' + cleaned.slice(1) : cleaned;
  }

  function buildWaUrl(waNumber, message) {
    const num = cleanWaNumber(waNumber);
    return message ? `https://wa.me/${num}?text=${encodeURIComponent(message)}` : `https://wa.me/${num}`;
  }

  async function loadJson(path, fallback) {
    try {
      const res = await fetch(path, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (_) {
      return fallback !== undefined ? fallback : null;
    }
  }

  function renderNavbar(activePage, set) {
    const wrap = document.getElementById('site-navbar');
    if (!wrap) return;
    const s = set || DEFAULT_SET;
    const waLink = buildWaUrl(s.no_wa, 'Halo Zippy Store, saya ingin konsultasi pembuatan Website / Desain UI/UX.');

    wrap.innerHTML = `
      <nav class="navbar navbar-expand-lg fixed-top" id="mainNav">
        <div class="container">
          <a class="navbar-brand d-inline-flex align-items-center gap-2" href="index.html">
            <span class="brand-text">${escHtml(s.nama_toko || 'Zippy Store')}</span>
            <span class="badge-est">WEB &amp; UI/UX</span>
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="navMenu">
            <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              <li class="nav-item"><a class="nav-link ${activePage === 'home' ? 'active' : ''}" href="index.html">Beranda</a></li>
              <li class="nav-item"><a class="nav-link ${activePage === 'layanan' ? 'active' : ''}" href="layanan.html">Layanan &amp; Harga</a></li>
              <li class="nav-item"><a class="nav-link ${activePage === 'portfolio' ? 'active' : ''}" href="portfolio.html">Portofolio</a></li>
              <li class="nav-item"><a class="nav-link ${activePage === 'cara-pesan' ? 'active' : ''}" href="cara-pesan.html">Cara Pesan</a></li>
              <li class="nav-item"><a class="nav-link ${activePage === 'about' ? 'active' : ''}" href="about.html">Tentang Kami</a></li>
              <li class="nav-item ms-lg-2 my-2 my-lg-0">
                <a class="btn btn-sm btn-neo btn-wa-hero px-3 py-2" href="${escHtml(waLink)}" target="_blank" rel="noopener">
                  <i class="fab fa-whatsapp me-1"></i> Konsultasi
                </a>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    `;

    const nav = document.getElementById('mainNav');
    if (nav) {
      const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  function renderFooter(set) {
    const wrap = document.getElementById('site-footer');
    if (!wrap) return;
    const s = set || DEFAULT_SET;
    const waLink = buildWaUrl(s.no_wa);
    const year = new Date().getFullYear();

    wrap.innerHTML = `
      <footer class="footer pt-5 pb-4 mt-5">
        <div class="container">
          <div class="row gy-4 gx-lg-5">
            <div class="col-12 col-md-4">
              <div class="mb-2 d-flex align-items-center gap-2">
                <span class="brand-text">${escHtml(s.nama_toko || 'Zippy Store')}</span>
                <span class="badge-est">EST. 2019</span>
              </div>
              <p class="text-muted-2 small mb-3">
                Studio independen jasa pembuatan website, landing page konversi tinggi, dan desain UI/UX Figma untuk UMKM, startup, dan bisnis profesional.
              </p>
              <div class="small text-muted-2">📧 ${escHtml(s.email || 'zippystore08@gmail.com')}</div>
            </div>
            <div class="col-6 col-md-3">
              <h6 class="footer-heading mb-3">Layanan Kami</h6>
              <ul class="footer-links list-unstyled small mb-0">
                <li><a href="layanan.html">Landing Page UMKM</a></li>
                <li><a href="layanan.html">Website Company Profile</a></li>
                <li><a href="layanan.html">Website Custom &amp; Web App</a></li>
                <li><a href="layanan.html">Desain UI/UX Figma</a></li>
                <li><a href="layanan.html">Redesign Website Lama</a></li>
              </ul>
            </div>
            <div class="col-6 col-md-2">
              <h6 class="footer-heading mb-3">Navigasi</h6>
              <ul class="footer-links list-unstyled small mb-0">
                <li><a href="portfolio.html">Portofolio Karya</a></li>
                <li><a href="order.html">Form Brief Project</a></li>
                <li><a href="cara-pesan.html">Alur &amp; Ketentuan</a></li>
                <li><a href="about.html">Tentang Kami</a></li>
              </ul>
            </div>
            <div class="col-12 col-md-3">
              <h6 class="footer-heading mb-3">Pembayaran Resmi</h6>
              <div class="mb-3">
                <span class="badge-pay">⚡ QRIS</span>
                <span class="badge-pay">BCA</span>
                <span class="badge-pay">Mandiri</span>
                <span class="badge-pay">GoPay</span>
                <span class="badge-pay">OVO</span>
                <span class="badge-pay">Dana</span>
              </div>
              <h6 class="footer-heading mb-2">Kontak Resmi</h6>
              <div class="d-flex gap-2">
                <a class="social-ico" href="${escHtml(s.ig_link || '#')}" target="_blank" rel="noopener" title="Instagram">IG</a>
                <a class="social-ico" href="${escHtml(s.tele_link || '#')}" target="_blank" rel="noopener" title="Telegram">TG</a>
                <a class="social-ico" href="${escHtml(s.twitter_link || '#')}" target="_blank" rel="noopener" title="X">X</a>
                <a class="social-ico" href="${escHtml(waLink)}" target="_blank" rel="noopener" title="WhatsApp">WA</a>
              </div>
            </div>
          </div>
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 border-top mt-4 pt-3 small text-muted-2">
            <div>&copy; 2019 &ndash; ${year} <strong>${escHtml(s.nama_toko || 'Zippy Store')}</strong> (zippystore.my.id).</div>
            <div>Jasa Pembuatan Website, Landing Page &amp; Desain UI/UX Profesional</div>
          </div>
        </div>
      </footer>
    `;
  }

  function initReveal() {
    const els = document.querySelectorAll('.reveal:not(.show)');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('show');
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.06 });
      els.forEach((el) => io.observe(el));
    } else {
      els.forEach((el) => el.classList.add('show'));
    }
  }

  async function payWithQris(payload, triggerBtn) {
    const orig = triggerBtn ? triggerBtn.innerHTML : '';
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
        alert(data.error || 'Gagal membuat tagihan QRIS. Silakan konsultasi via WhatsApp.');
        return;
      }
      if (data.order_id) {
        try { localStorage.setItem('zippy_last_order_id', data.order_id); } catch (_) {}
      }
      if (data.payment_link_url) {
        window.location.href = data.payment_link_url;
      } else {
        window.location.href = 'payment-status.html?order_id=' + encodeURIComponent(data.order_id);
      }
    } catch (_) {
      alert('Gagal terhubung ke server pembayaran. Silakan hubungi WhatsApp Admin.');
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = orig;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const activePage = document.body.getAttribute('data-page') || 'home';
    renderNavbar(activePage, DEFAULT_SET);
    renderFooter(DEFAULT_SET);
    initReveal();

    const style = document.createElement('style');
    style.textContent = '.qris-off .qris-btn { display: none !important; }';
    document.head.appendChild(style);

    const [set, health] = await Promise.all([
      loadJson('data/pengaturan.json', DEFAULT_SET),
      loadJson('/api/health', { auto_qris_enabled: false })
    ]);

    if (set) {
      renderNavbar(activePage, set);
      renderFooter(set);
    }
    if (health && health.auto_qris_enabled === false) {
      document.body.classList.add('qris-off');
    }
  });

  window.ZippyApp = {
    escHtml,
    formatRupiah,
    buildWaUrl,
    loadJson,
    initReveal,
    payWithQris,
    DEFAULT_SET
  };
})();
