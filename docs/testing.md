# Pengujian BerbagiKita

Pengujian dilakukan pada aplikasi online: [isi URL]. Tanggal: [isi]. Penguji: [isi].

## Akun Uji

| Peran | Email | Password |
|---|---|---|
| Pengelola | [isi] | [isi] |
| Donatur | [isi] | [isi] |

## Skenario Pengujian

| No | Skenario | Hasil yang diharapkan | Hasil | Status |
|---|---|---|---|---|
| 1 | Login dengan akun valid dan tidak valid | Valid masuk ke dashboard; tidak valid ditolak | [isi] | [isi] |
| 2 | Donatur membuka halaman pengelola | Akses ditolak | [isi] | [isi] |
| 3 | Donatur melihat riwayat milik pengguna lain | Akses ditolak | [isi] | [isi] |
| 4 | CRUD kampanye oleh pengelola | Data dibuat, dilihat, diubah, dihapus | [isi] | [isi] |
| 5 | CRUD kategori oleh pengelola | Data dibuat, dilihat, diubah, dihapus | [isi] | [isi] |
| 6 | Pencarian dan filter kampanye | Hasil sesuai kata kunci dan filter | [isi] | [isi] |
| 7 | Donasi dengan pembayaran simulasi berhasil | Status success, total kampanye bertambah | [isi] | [isi] |
| 8 | Donasi dengan pembayaran simulasi gagal | Status failed, total tidak berubah | [isi] | [isi] |
| 9 | Donasi tidak dibayar hingga batas waktu | Status expired, total tidak berubah | [isi] | [isi] |
| 10 | Donasi pada kampanye non-aktif | Ditolak | [isi] | [isi] |
| 11 | Input tidak valid (nominal negatif, file bukan gambar) | Ditolak oleh backend | [isi] | [isi] |
| 12 | Laporan donasi | Hanya menghitung donasi success | [isi] | [isi] |
| 13 | Tampilan di ponsel, tablet, desktop | Tampilan menyesuaikan | [isi] | [isi] |
| 14 | `docker compose down` lalu `up -d` | Data tetap ada | [isi] | [isi] |
| 15 | Akses HTTPS dan port database dari luar | Sertifikat valid; port 3306 tertutup | [isi] | [isi] |

## Catatan dan Temuan

[Isi bug yang ditemukan dan perbaikannya.]