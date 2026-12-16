# Integrasi Frontend ↔ API Laravel

Frontend (`src/frontend`) sebelumnya memakai data tiruan di `localStorage`
(`data/mockData.js` + `data/store.js`). Kini seluruh data berasal dari API Laravel
melalui `/api` (satu domain lewat Caddy, tanpa CORS).

## Cara kerja

| Bagian | Peran |
|---|---|
| `assets/js/api.js` | `apiFetch` (Bearer token, JSON/FormData, terjemah pesan validasi ke Indonesia, event `auth:expired` saat 401) |
| `data/store.js` | Adapter: nama fungsi sama seperti versi mock, tetapi **async**. Menerjemahkan bentuk data API ke bentuk yang dipakai UI |
| `data/paymentMethods.js` | Daftar metode bayar simulasi (dipindah dari `mockData.js`) |
| `routes/router.js` | Tiap halaman dirender ke kontainer sendiri + indikator memuat + layar error dengan tombol "Coba Lagi" |
| `assets/js/app.js` | `initAuth()` memvalidasi token (`GET /api/me`) sebelum router berjalan |

### Pemetaan data

| UI | API |
|---|---|
| status kampanye `active` / `closed` / `draft` | `aktif` / `selesai`+`ditutup` / `draft` |
| id transaksi (`BK-261216-AB12CD34`) | `payment.reference_code` (id numerik disimpan internal) |
| metode `Transfer Bank` / `E-Wallet` / `QRIS` | `transfer_bank` / `ewallet` / `qris` |
| riwayat status transaksi | dihitung dari `status`, `created_at`, `paid_at`, `updated_at` |
| ikon kategori | diturunkan dari nama kategori (tidak disimpan di DB) |
| daftar/filter/urut kampanye & transaksi | diambil semua halaman (50/baris), lalu disaring di klien (cache 10 detik) |

## Tambahan di backend (minimal)

1. `GET /api/campaigns/{id}/donors` — daftar donatur publik (donasi berhasil), nama disamarkan (BR-12).
2. `GET /api/donations?reference=BK-...` — cari donasi dari kode referensi.
3. `POST /api/donations/{id}/pay` menerima `method` opsional (donatur boleh ganti metode sebelum membayar).
4. `DonationResource`: menambah `campaign.image_url`, `campaign.category`, `updated_at`.

## Perubahan perilaku UI (karena API tidak menyimpan datanya)

- **Nomor telepon** dihapus dari form daftar dan form donasi (tidak ada kolomnya di API).
- Nama & email pada form donasi diambil dari akun yang login (tidak bisa diubah per donasi).
- Kata sandi minimal **8** karakter (aturan API; sebelumnya 6).
- Form kampanye: **tanggal mulai** dihapus (API hanya punya `deadline`); gambar diunggah sungguhan
  (JPG/PNG/WebP, maks 2 MB); preset gambar diunggah sebagai file.
- Form kategori: pilihan **ikon** dihapus (ikon mengikuti nama kategori).
- Batas bayar di halaman pembayaran mengikuti server (**24 jam**, BR-10), bukan hitung mundur 15 menit.
- Tabel **"Rencana Alokasi Anggaran"** di detail kampanye dihapus: angkanya karangan (50/30/20% dari target), bukan data API.
- Email & telepon donatur tidak ditampilkan di halaman transaksi pengelola (tidak tersedia dari API).
- Ditambahkan: pengelola dapat **menulis/menghapus Kabar Terbaru** langsung di halaman detail kampanyenya (FR-17).
- Ekspor CSV di klien kini menetralkan sel berawalan `= + - @` (CSV injection).

## Belum didukung API / catatan

- "Lupa password" masih simulasi tampilan (tidak ada endpoint reset).
- Cerita rinci, galeri, FAQ, lokasi, dan deskripsi penggalang di detail kampanye kosong (kolomnya tidak ada di DB);
  halaman memakai teks bawaan/deskripsi kampanye.
- Daftar donatur publik menampilkan 50 donasi terbaru; jumlah total tetap dari `donors_count`.

## Daftar uji manual (jalankan setelah `docker compose up`)

1. Daftar akun baru → otomatis masuk sebagai Donatur; coba email yang sama lagi → pesan "Email sudah digunakan".
2. Masuk sebagai Pengelola (akun seeder) → dashboard terbuka; Donatur membuka `#/admin/dashboard` → ditolak.
3. Pengelola: buat kategori, buat kampanye (draf → aktif), unggah gambar, tulis kabar.
4. Donatur: donasi → pilih metode → "Saya Sudah Membayar" → halaman sukses; total & jumlah donatur kampanye bertambah.
5. Donasi lain → "Batalkan" → halaman gagal; total tidak berubah.
6. Pengelola: lihat transaksi & laporan, ekspor CSV; coba hapus kampanye yang sudah punya donasi → ditolak.
7. Muat ulang halaman saat login → sesi tetap; hapus token di localStorage → diarahkan ke login.