# Deployment BerbagiKita ke VPS

> Akses server mengikuti arahan administrator. Pada VPS bersama, jangan memakai akses root
> atau Docker daemon tanpa pembatasan. Jika administrator sudah menyediakan reverse proxy,
> arahkan proxy itu ke container `web` dan sesuaikan `compose.prod.yaml` (hapus pemetaan port 80/443).

## 1. Prasyarat

- VPS Linux dengan Docker dan Docker Compose
- Domain/subdomain unik kelompok: [isi domain]
- DNS: A record domain mengarah ke IP VPS: [isi IP]
- Port 80 dan 443 terbuka (untuk HTTPS)

## 2. Ambil Kode

```bash
git clone [isi URL repository] berbagikita
cd berbagikita
```

## 3. Konfigurasi Environment

```bash
cp .env.example .env
nano .env
```

Ubah nilai berikut untuk server:

```
COMPOSE_FILE=compose.yaml:compose.prod.yaml
APP_ENV=production
APP_DEBUG=false
APP_URL=https://[domain]
SITE_ADDRESS=[domain]
APP_KEY=[hasil perintah pembuat key, lihat README langkah 6]
DB_PASSWORD=[password kuat]
DB_ROOT_PASSWORD=[password kuat]
RUN_MIGRATIONS=true
```

File `.env` tidak boleh masuk repository.

## 4. Build dan Jalankan

```bash
docker compose up -d --build
```

Image frontend membangun CSS Tailwind otomatis saat build. Saat pertama kali,
`RUN_MIGRATIONS=true` membuat tabel; setelah itu boleh diubah menjadi `false`.

Mengisi akun demo:

```bash
docker compose exec backend php artisan db:seed --force
```

## 5. Verifikasi

```bash
docker compose ps                  # backend, web: Up; db: healthy
docker compose logs -f backend     # log aplikasi
docker compose logs -f web         # log Caddy / sertifikat TLS
docker ps
docker images
docker stats --no-stream
```

Buka `https://[domain]` dan pastikan sertifikat valid, lalu klik **Cek backend** di beranda.
Pastikan database **tidak** dapat diakses dari luar (tidak ada port 3306 yang terbuka).

## 6. Pembaruan Aplikasi

```bash
git pull
docker compose up -d --build
```

## 7. Persistensi Data

Data disimpan di volume Docker: `db_data` (database), `backend_storage` (unggahan dan log),
dan `caddy_data` (sertifikat TLS). Uji: `docker compose down` lalu `docker compose up -d`,
data harus tetap ada.

## 8. Hentikan

```bash
docker compose down
```

Jangan memakai `down -v` kecuali ingin menghapus seluruh data.