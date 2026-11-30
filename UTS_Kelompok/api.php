<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

function respond(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

try {
    require __DIR__ . '/db.php';
    $action = $_GET['action'] ?? '';
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $query = trim((string)($_GET['q'] ?? ''));
        $stmt = $pdo->prepare('SELECT id_petani, nama, alamat, luas_lahan FROM petani WHERE nama LIKE ? ORDER BY nama');
        $stmt->execute(['%' . $query . '%']);
        $farmers = $stmt->fetchAll();
        $farmerOptions = $pdo->query('SELECT id_petani, nama FROM petani ORDER BY nama')->fetchAll();
        $harvest = $pdo->query('SELECT DATE_FORMAT(tanggal, "%Y-%m") AS bulan, SUM(jumlah_kg) AS total FROM panen GROUP BY DATE_FORMAT(tanggal, "%Y-%m") ORDER BY bulan DESC LIMIT 6')->fetchAll();
        $land = $pdo->query('SELECT nama, luas_lahan FROM petani ORDER BY luas_lahan DESC LIMIT 6')->fetchAll();
        $stats = $pdo->query('SELECT COUNT(*) AS jumlah_petani, COALESCE(SUM(luas_lahan),0) AS total_lahan, (SELECT COALESCE(SUM(jumlah_kg),0) FROM panen) AS total_panen FROM petani')->fetch();
        respond(['farmers' => $farmers, 'farmerOptions' => $farmerOptions, 'harvest' => $harvest, 'land' => $land, 'stats' => $stats]);
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(['message' => 'Metode tidak didukung.'], 405);
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    switch ($action) {
        case 'save_farmer':
            $id = trim((string)($input['id_petani'] ?? ''));
            $name = trim((string)($input['nama'] ?? ''));
            $address = trim((string)($input['alamat'] ?? ''));
            $area = filter_var($input['luas_lahan'] ?? 0, FILTER_VALIDATE_FLOAT);
            if ($id === '' || $name === '') respond(['message' => 'ID dan nama petani wajib diisi.'], 422);
            if ($area === false || $area < 0) respond(['message' => 'Luas lahan harus berupa angka nol atau lebih.'], 422);
            $stmt = $pdo->prepare('INSERT INTO petani (id_petani, nama, alamat, luas_lahan) VALUES (?, ?, ?, ?)');
            $stmt->execute([$id, $name, $address, $area]);
            respond(['message' => 'Data petani berhasil ditambahkan.']);
        case 'update_farmer':
            $id = trim((string)($input['id_petani'] ?? ''));
            $name = trim((string)($input['nama'] ?? ''));
            $address = trim((string)($input['alamat'] ?? ''));
            $area = filter_var($input['luas_lahan'] ?? null, FILTER_VALIDATE_FLOAT);
            if ($id === '' || $name === '') respond(['message' => 'ID dan nama petani wajib diisi.'], 422);
            if ($area === false || $area < 0) respond(['message' => 'Luas lahan harus berupa angka nol atau lebih.'], 422);
            $stmt = $pdo->prepare('UPDATE petani SET nama = ?, alamat = ?, luas_lahan = ? WHERE id_petani = ?');
            $stmt->execute([$name, $address, $area, $id]);
            respond(['message' => 'Data petani berhasil diperbarui.']);
        case 'delete_farmer':
            $stmt = $pdo->prepare('DELETE FROM petani WHERE id_petani = ?');
            $stmt->execute([trim((string)($input['id_petani'] ?? ''))]);
            respond(['message' => 'Data petani berhasil dihapus.']);
        case 'save_harvest':
            $farmerId = trim((string)($input['id_petani'] ?? ''));
            $date = trim((string)($input['tanggal'] ?? ''));
            $amount = filter_var($input['jumlah_kg'] ?? null, FILTER_VALIDATE_FLOAT);
            if ($farmerId === '' || $date === '' || $amount === false || $amount <= 0) respond(['message' => 'Petani, tanggal, dan jumlah panen lebih dari nol wajib diisi.'], 422);
            $stmt = $pdo->prepare('INSERT INTO panen (id_petani, tanggal, jumlah_kg) VALUES (?, ?, ?)');
            $stmt->execute([$farmerId, $date, $amount]);
            respond(['message' => 'Data panen berhasil ditambahkan.']);
        default: respond(['message' => 'Aksi tidak dikenal.'], 404);
    }
} catch (PDOException $e) {
    $message = $e->getCode() === '23000' ? 'ID petani sudah terdaftar atau petani tidak ditemukan.' : 'Database belum siap. Pastikan MySQL aktif dan db.sql sudah diimpor.';
    respond(['message' => $message], 500);
} catch (Throwable $e) {
    respond(['message' => 'Tidak dapat menghubungi database. Periksa pengaturan db.php.'], 500);
}
