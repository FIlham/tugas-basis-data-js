# Sistem Informasi Perpustakaan

Aplikasi web sederhana untuk mengelola data buku, anggota, dan peminjaman. Dibuat untuk tugas mata kuliah **Basis Data** menggunakan Node.js, Express, dan MySQL.

## Biodata

| Keterangan | Isi |
| --- | --- |
| Nama | Marsheila Helsa Savera |
| Kelas | 2026E |
| NIM | 26091397159 |

## Fitur

- Mengelola data buku dan mencari berdasarkan judul atau pengarang.
- Melihat anggota dan daftar peminjaman.
- Mencatat peminjaman, memproses pengembalian, serta menghitung keterlambatan.
- REST API dengan validasi data.

## Menjalankan aplikasi

**Persyaratan:** Node.js dan MySQL/MariaDB.

1. Instal dependensi:

   ```bash
   npm install
   ```

2. Buat database dan tabel dari skrip berikut:

   ```bash
   mysql -u root < database/db_perpustakaan.sql
   ```

   Skrip membuat database `db_perpustakaan` dan **menghapus tabel bernama sama** sebelum membuat ulang.

3. Jika konfigurasi MySQL berbeda dari default, buat `.env` di folder utama. Isi `DB_HOST`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME`. Jangan unggah `.env` ke GitHub.

4. Jalankan aplikasi dan buka <http://localhost:3000>:

   ```bash
   npm start
   ```

## Struktur utama

- `server.js` — server Express.
- `src/routes/` — endpoint buku, anggota, dan peminjaman.
- `public/` — halaman web, CSS, dan JavaScript.
- `database/db_perpustakaan.sql` — skema dan data contoh.
- `scripts/uji-api.js` — skrip uji API.
