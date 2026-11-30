# Sistem Informasi Petani Kopi Giri Mekar (UTS Pemrograman Web 1)

## Isi
- `index.html`  : struktur halaman (header, navigasi, form, tabel, grafik)
- `style.css`   : desain hijau-cokelat, Flexbox/Grid, responsif (media query)
- `script.js`   : validasi, tambah data dinamis, pesan sukses, pencarian, grafik, CRUD ke API
- `api.php`     : API CRUD MySQL (prepared statement)
- `koneksi.php` : konfigurasi koneksi database
- `database.sql`: struktur tabel + data contoh

## Cara menjalankan di port 8080

1. Pastikan PHP tersedia di `PATH` (XAMPP menaruhnya di `C:\xampp\php`) dan jalankan MySQL jika ingin memakai database.
2. Dari folder proyek, jalankan server bawaan PHP:
   ```sh
   php -S 127.0.0.1:8080 -t .
   ```
3. Buka `http://127.0.0.1:8080/`.
4. Di VS Code, konfigurasi **Launch Chrome against localhost** akan menjalankan server secara otomatis sebelum membuka aplikasi.

Jika port 8080 sudah digunakan, hentikan proses yang menggunakannya atau pilih port lain dan ubah konfigurasi server serta URL browser.

## Database dan Apache (XAMPP / Laragon)
1. Salin semua file ke folder `htdocs/giri_mekar/`.
2. Jalankan Apache dan MySQL.
3. Buka phpMyAdmin, lalu Import `database.sql` (otomatis membuat database `giri_mekar`).
4. Jika perlu, ubah user/password di `koneksi.php`.
5. Untuk memakai Apache XAMPP pada port 8080, ubah `Listen` dan `ServerName` di konfigurasi Apache (`httpd.conf`) ke port 8080, lalu restart Apache dan buka `http://localhost:8080/giri_mekar/`. Atau gunakan server bawaan PHP seperti di atas.

Jika `index.html` dibuka langsung (tanpa server), aplikasi memakai localStorage sehingga fitur JavaScript tetap jalan.
Grafik memakai Chart.js dari CDN, jadi butuh koneksi internet.
