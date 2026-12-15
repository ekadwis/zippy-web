# Panduan Deploy Zippy Store (Node.js + Caddy) di VPS 1 GB

Setup ini dirancang **super ringan (~60 MB RAM tambahan)**, **tanpa database**, dan mendukung alur **Edit di Lokal → `git push` → `git pull` di VPS**.

---

## 1. Persiapan Awal di VPS (Cukup Sekali Saja)

Login ke VPS via SSH (`root@vps`), lalu jalankan perintah berikut:

### A. (Opsional tapi disarankan) Tambah Swap 1 GB
Karena RAM VPS 1 GB, tambahkan swap 1 GB agar aman:
```bash
fallocate -l 1G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### B. Install Node.js 20+ & PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs git
npm install -g pm2
```

### C. Install Caddy (Web Server + SSL HTTPS Otomatis)
```bash
apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.tar.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
apt update && apt install -y caddy
```

---

## 2. Clone Repository & Setup `.env`

1. Clone repo GitHub Anda ke `/var/www/zippyweb`:
   ```bash
   mkdir -p /var/www
   cd /var/www
   git clone https://github.com/USERNAME_ANDA/REPO_ANDA.git zippyweb
   cd zippyweb
   ```
   *(Tidak perlu `npm install` karena backend memakai Node.js bawaan tanpa dependency eksternal!)*

2. Buat file `.env` dari template:
   ```bash
   cp .env.example .env
   nano .env
   ```
   Isi bagian penting:
   - `SITE_URL=https://zippystore.my.id`
   - `SUMOPOD_ENV=sandbox` *(ganti `live` jika sudah siap produksi)*
   - `SUMOPOD_API_KEY=...` *(dari Dashboard Sumopod → Managed Payment → Quick Start)*
   - `SUMOPOD_WEBHOOK_TOKEN=...` *(dari Dashboard Sumopod → Managed Payment → Settings → Webhook)*
   - `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` *(opsional, untuk notif otomatis setiap ada order lunas)*

3. Jalankan server Node.js dengan PM2:
   ```bash
   pm2 start server.js --name zippy-store
   pm2 save
   pm2 startup
   ```

4. Aktifkan Caddy dengan `Caddyfile`:
   ```bash
   cp /var/www/zippyweb/Caddyfile /etc/caddy/Caddyfile
   systemctl reload caddy
   ```
   Pastikan DNS domain `zippystore.my.id` (A Record) sudah diarahkan ke IP VPS Anda. Caddy akan otomatis membuatkan sertifikat SSL HTTPS!

---

## 3. Setting Webhook di Dashboard Sumopod
1. Buka Dashboard Sumopod → **Managed Payment** → **Settings** → **Webhook**.
2. Masukkan Endpoint URL:
   `https://zippystore.my.id/api/webhook/sumopod`
3. Salin **Webhook Token (`whtok_...`)** dan masukkan ke `SUMOPOD_WEBHOOK_TOKEN` di file `.env` VPS, lalu jalankan `pm2 restart zippy-store`.

---

## 4. Cara Update Website Sehari-hari
Setiap kali ada perubahan harga, promo, atau kode di laptop:
1. Di laptop: `git add . && git commit -m "update" && git push`
2. Di VPS:
   ```bash
   cd /var/www/zippyweb && git pull && pm2 restart zippy-store
   ```
   *(Jika hanya mengubah file HTML/CSS/JSON di `data/`, `pm2 restart` bahkan tidak wajib—cukup `git pull` saja sudah langsung live!)*
