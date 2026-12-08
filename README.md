# BerbagiKita - Manajemen Donasi Sosial

Aplikasi web manajemen donasi sosial (peran Pengelola dan Donatur) dengan pembayaran **simulasi**.

| Bagian | Teknologi |
|---|---|
| Frontend | HTML, CSS, JavaScript, Tailwind CSS (CLI) |
| Backend | Laravel (REST API, Sanctum) |
| Database | MySQL |
| Server | Docker Compose, Caddy (reverse proxy + HTTPS), VPS Linux |

## Cara Kerja

```
Browser --> Caddy (web) --+--> /api/*, /storage/*  --> Laravel (backend) --> MySQL (db)
                          +--> selain itu           --> file statis frontend (HTML/CSS/JS)
```

Frontend dan backend berada pada **satu domain**, jadi JavaScript cukup memanggil `/api/...`
tanpa masalah CORS. Backend dan database tidak punya port yang terbuka ke luar; hanya Caddy.

## Struktur Folder

```
berbagikita/
├── src/
│   ├── frontend/                 # HTML, CSS, JS, Tailwind
│   │   ├── assets/
│   │   │   ├── css/              # input.css (sumber Tailwind); output.css dibuat otomatis
│   │   │   ├── js/               # api.js dan skrip halaman
│   │   │   └── images/
│   │   ├── components/           # potongan HTML yang dipakai ulang
│   │   ├── pages/                # halaman: login, kampanye, donasi, dll.
│   │   ├── index.html            # beranda
│   │   └── package.json
│   └── backend/                  # Laravel (dibuat oleh Composer, bukan manual)
├── database/                     # dokumen database (ERD)
├── docker/
│   ├── backend/entrypoint.sh
│   └── web/                      # web.Dockerfile dan Caddyfile untuk frontend + proxy
├── docs/
│   ├── deployment.md
│   └── testing.md
├── Dockerfile                    # image backend
├── compose.yaml                  # backend, db, web
├── compose.dev.yaml              # tambahan mode lokal
├── compose.prod.yaml             # tambahan mode server
├── .dockerignore
├── .env.example
├── .gitignore
└── README.md
```

## Persiapan Awal dari Nol (dikerjakan satu anggota)

**0. Nyalakan Docker Desktop (wajib, setiap kali mulai bekerja)**

Buka **Docker Desktop** dari Start Menu dan tunggu sampai di jendelanya tertulis **Engine running**
(ikon paus di system tray berhenti beranimasi). Cek dari terminal:

```bash
docker info
```

Jika keluarannya panjang tanpa error, Docker siap. Jika muncul error "failed to connect to the docker API",
berarti Docker Desktop belum menyala.

Semua perintah `docker compose ...` di bawah dijalankan dari **folder akar proyek** (`berbagikita`).
Perintah `docker` bisa dijalankan di PowerShell maupun Git Bash. Khusus perintah membuat folder pada
langkah 1, ada dua versi (Git Bash/Linux/macOS dan PowerShell).

**1. Buat folder dan inisialisasi Git**

Git Bash / Linux / macOS:

```bash
mkdir berbagikita && cd berbagikita
git init && git branch -M main
mkdir -p src/frontend/assets/css src/frontend/assets/js src/frontend/assets/images
mkdir -p src/frontend/components src/frontend/pages
mkdir -p database docker/backend docker/web docs
touch src/frontend/assets/images/.gitkeep src/frontend/components/.gitkeep src/frontend/pages/.gitkeep
```

PowerShell:

```powershell
mkdir berbagikita; cd berbagikita
git init; git branch -M main
mkdir src\frontend\assets\css, src\frontend\assets\js, src\frontend\assets\images
mkdir src\frontend\components, src\frontend\pages
mkdir database, docker\backend, docker\web, docs
New-Item src\frontend\assets\images\.gitkeep, src\frontend\components\.gitkeep, src\frontend\pages\.gitkeep -ItemType File
```

(`.gitkeep` hanya agar folder kosong ikut tersimpan di Git.)

Jangan membuat folder `src/backend`; folder itu dibuat otomatis di langkah 4.

**2. Letakkan file** sesuai struktur di atas (Dockerfile, compose, .env.example, dan seterusnya).

**3. Buat file `.env`**

```bash
cp .env.example .env            # PowerShell: Copy-Item .env.example .env
```

Buka `.env`, ganti `DB_PASSWORD` dan `DB_ROOT_PASSWORD`.

**4. Buat proyek Laravel di `src/backend`**

```bash
docker compose run --rm composer create-project laravel/laravel backend
```

Jika muncul folder `src/backend/.git`, hapus folder itu.

**5. Pasang Tailwind (frontend)**

```bash
docker compose run --rm tailwind npm install
```

**6. Buat APP_KEY**

```bash
docker run --rm php:8.4-cli php -r "echo 'base64:'.base64_encode(random_bytes(32)).PHP_EOL;"
```

Tempel hasilnya ke `APP_KEY=` di `.env`.

**7. Jalankan semua container**

```bash
docker compose up -d --build
docker compose ps
```

Container yang berjalan: `backend`, `db`, `web`, `tailwind`.

**8. Aktifkan API Laravel**

```bash
docker compose exec backend php artisan install:api --no-interaction
```

Lalu edit `src/backend/routes/api.php`, tambahkan rute pengecekan:

```php
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));
```

Edit `src/backend/bootstrap/app.php`, pada bagian `withMiddleware` tambahkan:

```php
$middleware->trustProxies(at: '*');
```

Jalankan migrasi:

```bash
docker compose exec backend php artisan migrate
```

**9. Uji**

Buka http://localhost:8080, klik tombol **Cek backend**. Jika muncul "Backend merespons: ok",
fondasi sudah berjalan.

**10. Commit dan push**

```bash
git add .
git commit -m "Fondasi proyek: frontend, backend, Docker"
git remote add origin [URL repository GitHub]
git push -u origin main
```

## Anggota Lain

```bash
git clone [URL repository GitHub] berbagikita
cd berbagikita
cp .env.example .env        # isi password dan APP_KEY (sama seperti langkah 3 dan 6)
docker compose run --rm -w /src/backend composer install
docker compose up -d --build
docker compose exec backend php artisan migrate
```

## Pengembangan Sehari-hari

| Tugas | Perintah |
|---|---|
| Jalankan semua | `docker compose up -d` |
| Hentikan semua | `docker compose down` |
| Lihat log backend | `docker compose logs -f backend` |
| Perintah Artisan | `docker compose exec backend php artisan [perintah]` |
| Tambah paket PHP | `docker compose exec backend composer require [paket]` |
| Tambah paket JS | `docker compose run --rm tailwind npm install [paket]` |
| Masuk container | `docker compose exec backend sh` |

Edit file di `src/frontend` lalu refresh browser. CSS Tailwind dibangun ulang otomatis oleh
container `tailwind`. Edit file di `src/backend` langsung berlaku tanpa build ulang.

## Perintah Docker Dasar

| Perintah | Fungsi |
|---|---|
| `docker compose up -d --build` | Build dan jalankan semua container |
| `docker compose ps` | Status container |
| `docker compose logs` | Log semua container |
| `docker ps` / `docker images` | Daftar container dan image |
| `docker stats` | Pemakaian resource |
| `docker compose down` | Hentikan container (data volume tetap ada) |

## Akun Demo

Akun demo untuk Pengelola dan Donatur dibuat lewat seeder: [isi setelah seeder dibuat].

## Dokumentasi Lain

- Deployment ke VPS: [docs/deployment.md](docs/deployment.md)
- Pengujian: [docs/testing.md](docs/testing.md)