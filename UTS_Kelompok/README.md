# Sistem Informasi Petani Kopi Giri Mekar

Aplikasi terdiri dari halaman **HTML**, stylesheet **CSS**, dan logika antarmuka **JavaScript**. PHP hanya menjadi jembatan server untuk koneksi dan operasi database MySQL, karena browser tidak dapat mengakses MySQL secara langsung.

## Struktur file

- `index.html` — halaman aplikasi.
- `styles.css` — tampilan responsif.
- `app.js` — validasi antarmuka, pencarian, CRUD melalui API, dan grafik.
- `db.php` — konfigurasi koneksi PDO MySQL saja.
- `api.php` — endpoint database yang dipanggil JavaScript.
- `db.sql` — pembuatan database dan tabel.

## Menjalankan dengan Laragon

1. Letakkan folder proyek di `C:\laragon\www\giri-mekar`.
2. Jalankan Apache dan MySQL dari Laragon.
3. Buka `http://localhost/phpmyadmin`, pilih **Import**, lalu impor `db.sql`.
4. Jika perlu, sesuaikan host, nama database, username, atau password di `db.php`.
5. Buka `http://localhost/giri-mekar/` (atau `http://localhost/giri-mekar/index.html`). Jangan membuka `index.html` sebagai file lokal karena PHP API harus dijalankan melalui Apache.

Fitur mencakup tambah, ubah, hapus, dan pencarian data petani; pencatatan panen; ringkasan; dan grafik luas lahan serta panen bulanan. Catatan panen terkait otomatis terhapus jika data petaninya dihapus.
