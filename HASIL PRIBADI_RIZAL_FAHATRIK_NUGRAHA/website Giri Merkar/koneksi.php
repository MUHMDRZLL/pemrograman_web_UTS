<?php
// Konfigurasi koneksi database
$DB_HOST = 'localhost';
$DB_USER = 'root';
$DB_PASS = '';
$DB_NAME = 'giri_mekar';

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $db = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);
    $db->set_charset('utf8mb4');
} catch (Throwable $e) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success'  => false,
        'fallback' => true,
        'message'  => 'Koneksi database gagal. Pastikan MySQL aktif dan database sudah di-import.'
    ]);
    exit;
}
