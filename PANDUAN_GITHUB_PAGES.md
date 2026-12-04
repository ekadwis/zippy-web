# Panduan Hosting Statis Zippy Store ke GitHub Pages

Folder `static` ini adalah versi **100% HTML + CSS + JavaScript Statis** dari website **Zippy Store** — tidak membutuhkan PHP, tidak membutuhkan MySQL Database, dan siap langsung di-hosting **GRATIS selamanya di GitHub Pages**!

---

## 1. Struktur Folder Mandiri
Kamu bebas memindahkan isi folder `static` ini ke mana saja (misalnya ke folder baru `C:\zippystore-web`) untuk dijadikan repository GitHub sendiri:

```text
├── index.html                  # Halaman Utama + Flash Sale + Statistik + FAQ
├── sosmed.html                 # Kalkulator Sosmed (Single & Massal s/d 50 baris) -> WhatsApp
├── premium.html                # Katalog Aplikasi Premium -> WhatsApp / Canva
├── canva.html                  # Form Order Khusus Canva PRO EDU + T&C AEZ Team -> WhatsApp
├── joki.html                   # Form Brief Asistensi & Joki Tugas -> WhatsApp
├── otp.html                    # Daftar Harga Nomor OTP -> WhatsApp
├── gallery.html                # Portofolio + Pencarian + Filter + Tombol Link Demo Web
├── cara-pesan.html             # Panduan 4 Langkah Order & Pembayaran QRIS
├── testimonials.html           # Redirect Arsip Testimoni Channel Telegram
├── about.html                  # Profil Resmi Bisnis Zippy Store
├── tutorial.html               # Daftar Tutorial Mandiri Gratis
├── tutorial-gemini-pro.html    # Tutorial Gemini PRO 1 Tahun
├── tutorial-cloudflare-glm.html# Tutorial GLM 5.2 & Kimi Cloudflare
├── 404.html                    # Auto-redirect link lama (/sosmed -> sosmed.html)
├── admin-generator.html        # Alat Bantu Edit Harga/Produk Visual (Download/Copy JSON)
├── .nojekyll                   # Konfigurasi agar GitHub Pages cepat tanpa build Jekyll
├── css/style.css               # Tema Neo-Brutalist Zippy Store
├── js/
│   ├── default-data.js         # Cadangan data saat dibuka klik 2x offline (file://)
│   └── app.js                  # Mesin navigasi, kalkulator harga tier, & pemuat JSON
└── data/                       # TEMPAT PENYIMPANAN DATA PENGGANTI DATABASE
    ├── flash-sale.json         # Data banner promo & countdown
    ├── premium.json            # Data produk aplikasi premium & durasi
    ├── sosmed.json             # Data platform, layanan, & paket tier SMM
    ├── otp.json                # Data nomor OTP
    ├── galeri.json             # Data foto portofolio & link demo website
    ├── statistik.json          # Data angka pencapaian toko
    └── pengaturan.json         # Nomor WA, link medsos, & nama tim Canva
```

---

## 2. Cara Update Harga / Promo / Produk (Tanpa Coding!)

Ada **2 cara super gampang** setiap kali kamu mau ubah harga, ganti promo, atau tambah portofolio:

### Cara A — Lewat Visual Admin Generator (Anti Salah Ketik!)
1. Buka file `admin-generator.html` di browser laptop (bisa klik 2x langsung atau lewat `https://zippystore.my.id/admin-generator.html`).
2. Pilih menu di kiri (misal **Promo / Flash Sale**, **Aplikasi Premium**, atau **Sosmed Growth**).
3. Tambah/ubah harga sesuai keinginan.
4. Klik tombol **`💾 Download File JSON`** (misal `premium.json`), lalu timpa file tersebut ke dalam folder `data/`, kemudian `git push` ke GitHub.
   *(Atau klik **`📋 Copy JSON`**, buka file `data/premium.json` di website GitHub.com lewat HP/laptop, klik ikon pensil Edit, Paste, lalu klik **Commit changes**!)*

### Cara B — Edit Langsung di GitHub lewat HP / Browser
1. Buka repository GitHub kamu &rarr; masuk ke folder `data/`.
2. Klik file yang mau diubah (contoh: `flash-sale.json` atau `premium.json`).
3. Klik ikon **Pensil (Edit this file)**, ubah angkanya, lalu klik **Commit changes**.
4. Tunggu ~30 detik, website kamu langsung ter-update otomatis!

> **Catatan:** Jangan lupa jika kamu tidak ingin pengunjung membuka `admin-generator.html` di web publik, kamu cukup menyimpan `admin-generator.html` di laptop pribadi saja (tidak perlu ikut di-upload ke GitHub).

---

## 3. Langkah Deploy ke GitHub Pages + Custom Domain `zippystore.my.id`

1. **Buat Repository Baru di GitHub** (misalnya `zippystore-web`, set **Public**).
2. **Pindahkan & Push Isi Folder `static`:**
   Buka terminal di dalam folder hasil pindahan, lalu jalankan:
   ```powershell
   git init
   git branch -M main
   git add .
   git commit -m "Initial static website Zippy Store"
   git remote add origin https://github.com/USERNAME_KAMU/zippystore-web.git
   git push -u origin main
   ```
3. **Aktifkan GitHub Pages:**
   - Buka repo di GitHub &rarr; klik tab **Settings** &rarr; menu kiri **Pages**.
   - Pada bagian **Build and deployment > Source**, pilih **Deploy from a branch**.
   - Pilih branch **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
   - Dalam 1 menit, website sudah online di `https://USERNAME_KAMU.github.io/zippystore-web/`!
4. **(Opsional) Sambungkan Domain `zippystore.my.id` ke GitHub Pages:**
   - Di panel domain tempat kamu beli `zippystore.my.id` (DNS Management), arahkan **A Record** `@` ke 4 IP resmi GitHub Pages:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - Tambahkan **CNAME Record** `www` mengarah ke `USERNAME_KAMU.github.io`.
   - Kembali ke **GitHub Repo > Settings > Pages > Custom domain**, ketik `zippystore.my.id` lalu klik **Save**, dan centang **Enforce HTTPS**. Selesai! 🎉
