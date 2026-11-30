<?php
// API CRUD Petani & Panen (MySQL)
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/koneksi.php';

$action = $_GET['action'] ?? '';
$in = json_decode(file_get_contents('php://input'), true) ?: [];

function out($ok, $msg = '', $data = [], $code = 200)
{
    http_response_code($code);
    echo json_encode(['success' => $ok, 'message' => $msg, 'data' => $data]);
    exit;
}

function teks($v)
{
    return trim((string)($v ?? ''));
}

try {
    switch ($action) {

        /* ===== READ + SEARCH petani berdasarkan nama ===== */
        case 'list_petani':
            $q = '%' . teks($in['q'] ?? '') . '%';
            $st = $db->prepare('SELECT id, id_petani, nama, alamat, luas_lahan FROM petani WHERE nama LIKE ? ORDER BY id ASC');
            $st->bind_param('s', $q);
            $st->execute();
            out(true, '', $st->get_result()->fetch_all(MYSQLI_ASSOC));
            break;

        /* ===== CREATE petani ===== */
        case 'add_petani':
            $nama = teks($in['nama'] ?? '');
            $idp  = teks($in['id_petani'] ?? '');
            $alamat = teks($in['alamat'] ?? '');
            $luas = $in['luas_lahan'] ?? null;
            if ($nama === '' || $idp === '') out(false, 'Nama petani dan ID petani tidak boleh kosong', [], 400);
            if (!is_numeric($luas) || $luas < 0) out(false, 'Luas lahan harus berupa angka', [], 400);
            $luas = (float)$luas;

            $st = $db->prepare('INSERT INTO petani (id_petani, nama, alamat, luas_lahan) VALUES (?, ?, ?, ?)');
            $st->bind_param('sssd', $idp, $nama, $alamat, $luas);
            $st->execute();
            out(true, 'Data berhasil ditambahkan');
            break;

        /* ===== UPDATE petani ===== */
        case 'update_petani':
            $id   = (int)($in['id'] ?? 0);
            $nama = teks($in['nama'] ?? '');
            $idp  = teks($in['id_petani'] ?? '');
            $alamat = teks($in['alamat'] ?? '');
            $luas = $in['luas_lahan'] ?? null;
            if ($id <= 0 || $nama === '' || $idp === '') out(false, 'Nama petani dan ID petani tidak boleh kosong', [], 400);
            if (!is_numeric($luas) || $luas < 0) out(false, 'Luas lahan harus berupa angka', [], 400);
            $luas = (float)$luas;

            $st = $db->prepare('UPDATE petani SET id_petani = ?, nama = ?, alamat = ?, luas_lahan = ? WHERE id = ?');
            $st->bind_param('sssdi', $idp, $nama, $alamat, $luas, $id);
            $st->execute();
            out(true, 'Data berhasil diperbarui');
            break;

        /* ===== DELETE petani (panen ikut terhapus via ON DELETE CASCADE) ===== */
        case 'delete_petani':
            $id = (int)($in['id'] ?? 0);
            $st = $db->prepare('DELETE FROM petani WHERE id = ?');
            $st->bind_param('i', $id);
            $st->execute();
            out(true, 'Data berhasil dihapus');
            break;

        /* ===== READ panen ===== */
        case 'list_panen':
            $res = $db->query('SELECT h.id, h.id_petani, p.nama, h.tanggal, h.jenis_kopi, h.jumlah_kg
                               FROM panen h JOIN petani p ON p.id_petani = h.id_petani
                               ORDER BY h.tanggal DESC, h.id DESC');
            out(true, '', $res->fetch_all(MYSQLI_ASSOC));
            break;

        /* ===== CREATE panen ===== */
        case 'add_panen':
            $idp   = teks($in['id_petani'] ?? '');
            $tgl   = teks($in['tanggal'] ?? '');
            $jenis = teks($in['jenis_kopi'] ?? '');
            $jml   = $in['jumlah_kg'] ?? null;
            if ($idp === '' || $tgl === '' || $jenis === '') out(false, 'Data panen tidak lengkap', [], 400);
            if (!is_numeric($jml) || $jml <= 0) out(false, 'Jumlah panen harus lebih dari 0', [], 400);
            $jml = (float)$jml;

            $st = $db->prepare('INSERT INTO panen (id_petani, tanggal, jenis_kopi, jumlah_kg) VALUES (?, ?, ?, ?)');
            $st->bind_param('sssd', $idp, $tgl, $jenis, $jml);
            $st->execute();
            out(true, 'Data panen berhasil ditambahkan');
            break;

        /* ===== DELETE panen ===== */
        case 'delete_panen':
            $id = (int)($in['id'] ?? 0);
            $st = $db->prepare('DELETE FROM panen WHERE id = ?');
            $st->bind_param('i', $id);
            $st->execute();
            out(true, 'Data panen berhasil dihapus');
            break;

        default:
            out(false, 'Aksi tidak dikenal', [], 400);
    }
} catch (mysqli_sql_exception $e) {
    if ($e->getCode() === 1062) {
        out(false, 'ID Petani sudah terdaftar', [], 409);
    }
    out(false, 'Kesalahan database', [], 500);
}
