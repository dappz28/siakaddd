<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Jakarta');
session_start();

require_once __DIR__ . '/config/database.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'login':
            login();
            break;
        case 'logout':
            logout();
            break;
        case 'session':
            sessionInfo();
            break;
        case 'dashboard':
            dashboard();
            break;
        case 'mahasiswa':
            mahasiswa();
            break;
        case 'dosen':
            dosen();
            break;
        case 'kuliah':
            kuliah();
            break;
        case 'kelas':
            kelas();
            break;
        case 'jadwal':
            jadwal();
            break;
        case 'pengumuman':
            pengumuman();
            break;
        case 'materi':
            materi();
            break;
        case 'tugas':
            tugas();
            break;
        case 'upload_tugas':
            uploadTugas();
            break;
        case 'nilai':
            nilai();
            break;
        case 'ipk':
            ipk();
            break;
        case 'profil':
            profil();
            break;
        default:
            fail('Aksi API tidak ditemukan.', 404);
    }
} catch (Throwable $exception) {
    fail('Terjadi kesalahan server: ' . $exception->getMessage(), 500);
}

function pdo(): PDO
{
    return Database::connection();
}

function ok(array $payload = []): void
{
    echo json_encode(array_merge(['success' => true], $payload), JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $status = 400): void
{
    http_response_code($status);
    echo json_encode(['success' => false, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function requestData(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    if (strpos($contentType, 'application/json') !== false) {
        $raw = file_get_contents('php://input');
        $json = json_decode($raw ?: '{}', true);
        return is_array($json) ? $json : [];
    }

    return $_POST ?: [];
}

function clean($value): string
{
    return trim((string) ($value ?? ''));
}

function numberOrZero($value): float
{
    return is_numeric($value) ? (float) $value : 0.0;
}

function fetchAll(string $sql, array $params = []): array
{
    $statement = pdo()->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

function fetchOne(string $sql, array $params = []): ?array
{
    $statement = pdo()->prepare($sql);
    $statement->execute($params);
    $row = $statement->fetch();
    return $row ?: null;
}

function requireAuth(): array
{
    if (empty($_SESSION['user'])) {
        fail('Sesi login berakhir. Silakan masuk kembali.', 401);
    }

    return $_SESSION['user'];
}

function requireRole(array $roles): array
{
    $user = requireAuth();

    if (!in_array($user['role'], $roles, true)) {
        fail('Akses ditolak untuk role ini.', 403);
    }

    return $user;
}

function ensureRequired(array $data, array $fields): void
{
    foreach ($fields as $field) {
        if (clean($data[$field] ?? '') === '') {
            fail("Field {$field} wajib diisi.");
        }
    }
}

function login(): void
{
    $data = requestData();
    ensureRequired($data, ['username', 'password']);

    $user = fetchOne(
        'SELECT * FROM users WHERE username = ? AND is_active = 1 LIMIT 1',
        [clean($data['username'])]
    );

    if (!$user || !password_verify((string) $data['password'], $user['password'])) {
        fail('Username atau password salah.', 401);
    }

    $_SESSION['user'] = [
        'id' => (int) $user['id'],
        'username' => $user['username'],
        'nama' => $user['nama'],
        'role' => $user['role'],
        'ref_id' => $user['ref_id'] ? (int) $user['ref_id'] : null,
    ];

    ok(['user' => $_SESSION['user']]);
}

function logout(): void
{
    $_SESSION = [];
    session_destroy();
    ok();
}

function sessionInfo(): void
{
    ok(['user' => $_SESSION['user'] ?? null]);
}

function dashboard(): void
{
    $user = requireAuth();
    $role = $user['role'];
    $summary = [];
    $jadwalSql = "
        SELECT j.*, k.nama AS kelas, mk.kode, mk.nama AS mata_kuliah, d.nama AS dosen
        FROM jadwal j
        JOIN kelas k ON k.id = j.kelas_id
        JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
        JOIN dosen d ON d.id = k.dosen_id
    ";
    $jadwalParams = [];

    if ($role === 'admin') {
        $summary = [
            ['label' => 'Mahasiswa Aktif', 'value' => (int) fetchOne("SELECT COUNT(*) AS total FROM mahasiswa WHERE status = 'aktif'")['total']],
            ['label' => 'Dosen Aktif', 'value' => (int) fetchOne("SELECT COUNT(*) AS total FROM dosen WHERE status = 'aktif'")['total']],
            ['label' => 'Mata Kuliah', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM mata_kuliah')['total']],
            ['label' => 'Kelas Berjalan', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM kelas')['total']],
        ];
    } elseif ($role === 'dosen') {
        $dosenId = (int) $user['ref_id'];
        $summary = [
            ['label' => 'Kelas Diampu', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM kelas WHERE dosen_id = ?', [$dosenId])['total']],
            ['label' => 'Materi Terunggah', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM materi WHERE uploaded_by = ?', [$user['id']])['total']],
            ['label' => 'Tugas Dibuat', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM tugas WHERE created_by = ?', [$user['id']])['total']],
            ['label' => 'Pengumpulan', 'value' => (int) fetchOne("
                SELECT COUNT(*) AS total FROM pengumpulan_tugas pt
                JOIN tugas t ON t.id = pt.tugas_id
                JOIN kelas k ON k.id = t.kelas_id
                WHERE k.dosen_id = ?
            ", [$dosenId])['total']],
        ];
        $jadwalSql .= ' WHERE k.dosen_id = ?';
        $jadwalParams[] = $dosenId;
    } else {
        $mahasiswaId = (int) $user['ref_id'];
        $summary = [
            ['label' => 'KRS Aktif', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM krs WHERE mahasiswa_id = ?', [$mahasiswaId])['total']],
            ['label' => 'Materi Kelas', 'value' => (int) fetchOne("
                SELECT COUNT(*) AS total FROM materi m
                JOIN krs kr ON kr.kelas_id = m.kelas_id
                WHERE kr.mahasiswa_id = ?
            ", [$mahasiswaId])['total']],
            ['label' => 'Tugas Aktif', 'value' => (int) fetchOne("
                SELECT COUNT(*) AS total FROM tugas t
                JOIN krs kr ON kr.kelas_id = t.kelas_id
                WHERE kr.mahasiswa_id = ?
            ", [$mahasiswaId])['total']],
            ['label' => 'Nilai Masuk', 'value' => (int) fetchOne('SELECT COUNT(*) AS total FROM nilai WHERE mahasiswa_id = ?', [$mahasiswaId])['total']],
        ];
        $jadwalSql .= ' JOIN krs kr ON kr.kelas_id = k.id WHERE kr.mahasiswa_id = ?';
        $jadwalParams[] = $mahasiswaId;
    }

    $jadwal = fetchAll(
        $jadwalSql . " ORDER BY FIELD(j.hari, 'Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'), j.jam_mulai LIMIT 7",
        $jadwalParams
    );

    $pengumuman = fetchAll("
        SELECT p.*, u.nama AS pembuat
        FROM pengumuman p
        LEFT JOIN users u ON u.id = p.created_by
        WHERE p.status = 'publish' AND p.target IN ('semua', ?)
        ORDER BY p.created_at DESC
        LIMIT 5
    ", [$role]);

    ok([
        'summary' => $summary,
        'jadwal' => $jadwal,
        'pengumuman' => $pengumuman,
    ]);
}

function mahasiswa(): void
{
    requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        ok(['mahasiswa' => fetchAll('SELECT * FROM mahasiswa ORDER BY angkatan DESC, nama')]);
    }

    requireRole(['admin']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        $id = (int) ($data['id'] ?? 0);
        pdo()->prepare("DELETE FROM users WHERE role = 'mahasiswa' AND ref_id = ?")->execute([$id]);
        pdo()->prepare('DELETE FROM mahasiswa WHERE id = ?')->execute([$id]);
        ok(['message' => 'Data mahasiswa dihapus.']);
    }

    ensureRequired($data, ['nim', 'nama', 'prodi', 'angkatan']);

    $fields = [
        clean($data['nim']),
        clean($data['nama']),
        clean($data['prodi']),
        clean($data['angkatan']),
        clean($data['email'] ?? ''),
        clean($data['no_hp'] ?? ''),
        clean($data['alamat'] ?? ''),
        clean($data['status'] ?? 'aktif'),
    ];

    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('
            UPDATE mahasiswa
            SET nim = ?, nama = ?, prodi = ?, angkatan = ?, email = ?, no_hp = ?, alamat = ?, status = ?
            WHERE id = ?
        ')->execute($fields);
    } else {
        pdo()->prepare('
            INSERT INTO mahasiswa (nim, nama, prodi, angkatan, email, no_hp, alamat, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ')->execute($fields);
        $id = (int) pdo()->lastInsertId();
    }

    syncUser('mahasiswa', $id, clean($data['nim']), clean($data['nama']), clean($data['nim']));
    ok(['message' => 'Data mahasiswa disimpan.']);
}

function dosen(): void
{
    requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        ok(['dosen' => fetchAll('SELECT * FROM dosen ORDER BY nama')]);
    }

    requireRole(['admin']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        $id = (int) ($data['id'] ?? 0);
        pdo()->prepare("DELETE FROM users WHERE role = 'dosen' AND ref_id = ?")->execute([$id]);
        pdo()->prepare('DELETE FROM dosen WHERE id = ?')->execute([$id]);
        ok(['message' => 'Data dosen dihapus.']);
    }

    ensureRequired($data, ['nidn', 'nama', 'prodi', 'email']);

    $fields = [
        clean($data['nidn']),
        clean($data['nama']),
        clean($data['prodi']),
        clean($data['email']),
        clean($data['no_hp'] ?? ''),
        clean($data['keahlian'] ?? ''),
        clean($data['status'] ?? 'aktif'),
    ];

    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('
            UPDATE dosen
            SET nidn = ?, nama = ?, prodi = ?, email = ?, no_hp = ?, keahlian = ?, status = ?
            WHERE id = ?
        ')->execute($fields);
    } else {
        pdo()->prepare('
            INSERT INTO dosen (nidn, nama, prodi, email, no_hp, keahlian, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ')->execute($fields);
        $id = (int) pdo()->lastInsertId();
    }

    syncUser('dosen', $id, clean($data['nidn']), clean($data['nama']), clean($data['nidn']));
    ok(['message' => 'Data dosen disimpan.']);
}

function syncUser(string $role, int $refId, string $username, string $nama, string $defaultPassword): void
{
    $exists = fetchOne('SELECT id FROM users WHERE role = ? AND ref_id = ? LIMIT 1', [$role, $refId]);

    if ($exists) {
        pdo()->prepare('UPDATE users SET username = ?, nama = ? WHERE id = ?')
            ->execute([$username, $nama, $exists['id']]);
        return;
    }

    pdo()->prepare('
        INSERT INTO users (username, password, nama, role, ref_id, is_active)
        VALUES (?, ?, ?, ?, ?, 1)
    ')->execute([$username, password_hash($defaultPassword, PASSWORD_DEFAULT), $nama, $role, $refId]);
}

function kuliah(): void
{
    requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        ok(['kuliah' => fetchAll('SELECT * FROM mata_kuliah ORDER BY prodi, semester, nama')]);
    }

    requireRole(['admin']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        pdo()->prepare('DELETE FROM mata_kuliah WHERE id = ?')->execute([(int) ($data['id'] ?? 0)]);
        ok(['message' => 'Mata kuliah dihapus.']);
    }

    ensureRequired($data, ['kode', 'nama', 'sks', 'semester', 'prodi']);
    $fields = [
        clean($data['kode']),
        clean($data['nama']),
        (int) $data['sks'],
        (int) $data['semester'],
        clean($data['prodi']),
    ];
    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('UPDATE mata_kuliah SET kode = ?, nama = ?, sks = ?, semester = ?, prodi = ? WHERE id = ?')
            ->execute($fields);
    } else {
        pdo()->prepare('INSERT INTO mata_kuliah (kode, nama, sks, semester, prodi) VALUES (?, ?, ?, ?, ?)')
            ->execute($fields);
    }

    ok(['message' => 'Mata kuliah disimpan.']);
}

function kelas(): void
{
    $user = requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $where = '';
        $params = [];

        if ($user['role'] === 'dosen') {
            $where = 'WHERE k.dosen_id = ?';
            $params[] = (int) $user['ref_id'];
        } elseif ($user['role'] === 'mahasiswa') {
            $where = 'JOIN krs kr ON kr.kelas_id = k.id WHERE kr.mahasiswa_id = ?';
            $params[] = (int) $user['ref_id'];
        }

        $kelas = fetchAll("
            SELECT k.*, mk.kode, mk.nama AS mata_kuliah, mk.sks, d.nama AS dosen
            FROM kelas k
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            JOIN dosen d ON d.id = k.dosen_id
            {$where}
            ORDER BY k.tahun_akademik DESC, k.semester, mk.nama
        ", $params);

        ok([
            'kelas' => $kelas,
            'mata_kuliah' => fetchAll("SELECT id, CONCAT(kode, ' - ', nama) AS label FROM mata_kuliah ORDER BY nama"),
            'dosen' => fetchAll('SELECT id, nama FROM dosen WHERE status = ? ORDER BY nama', ['aktif']),
        ]);
    }

    requireRole(['admin']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        pdo()->prepare('DELETE FROM kelas WHERE id = ?')->execute([(int) ($data['id'] ?? 0)]);
        ok(['message' => 'Kelas dihapus.']);
    }

    ensureRequired($data, ['nama', 'mata_kuliah_id', 'dosen_id', 'tahun_akademik', 'semester']);
    $fields = [
        clean($data['nama']),
        (int) $data['mata_kuliah_id'],
        (int) $data['dosen_id'],
        clean($data['tahun_akademik']),
        clean($data['semester']),
        (int) ($data['kapasitas'] ?? 40),
    ];
    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('
            UPDATE kelas
            SET nama = ?, mata_kuliah_id = ?, dosen_id = ?, tahun_akademik = ?, semester = ?, kapasitas = ?
            WHERE id = ?
        ')->execute($fields);
    } else {
        pdo()->prepare('
            INSERT INTO kelas (nama, mata_kuliah_id, dosen_id, tahun_akademik, semester, kapasitas)
            VALUES (?, ?, ?, ?, ?, ?)
        ')->execute($fields);
    }

    ok(['message' => 'Kelas disimpan.']);
}

function jadwal(): void
{
    $user = requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $join = '';
        $where = '';
        $params = [];

        if ($user['role'] === 'dosen') {
            $where = 'WHERE k.dosen_id = ?';
            $params[] = (int) $user['ref_id'];
        } elseif ($user['role'] === 'mahasiswa') {
            $join = 'JOIN krs kr ON kr.kelas_id = k.id';
            $where = 'WHERE kr.mahasiswa_id = ?';
            $params[] = (int) $user['ref_id'];
        }

        $jadwal = fetchAll("
            SELECT j.*, k.nama AS kelas, mk.kode, mk.nama AS mata_kuliah, d.nama AS dosen
            FROM jadwal j
            JOIN kelas k ON k.id = j.kelas_id
            {$join}
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            JOIN dosen d ON d.id = k.dosen_id
            {$where}
            ORDER BY FIELD(j.hari, 'Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'), j.jam_mulai
        ", $params);

        ok([
            'jadwal' => $jadwal,
            'kelas' => fetchAll("
                SELECT k.id, CONCAT(mk.kode, ' - ', mk.nama, ' / ', k.nama) AS label
                FROM kelas k
                JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
                ORDER BY mk.nama
            "),
        ]);
    }

    requireRole(['admin']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        pdo()->prepare('DELETE FROM jadwal WHERE id = ?')->execute([(int) ($data['id'] ?? 0)]);
        ok(['message' => 'Jadwal dihapus.']);
    }

    ensureRequired($data, ['kelas_id', 'hari', 'jam_mulai', 'jam_selesai', 'ruang']);
    $fields = [
        (int) $data['kelas_id'],
        clean($data['hari']),
        clean($data['jam_mulai']),
        clean($data['jam_selesai']),
        clean($data['ruang']),
        clean($data['metode'] ?? 'Tatap Muka'),
    ];
    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('UPDATE jadwal SET kelas_id = ?, hari = ?, jam_mulai = ?, jam_selesai = ?, ruang = ?, metode = ? WHERE id = ?')
            ->execute($fields);
    } else {
        pdo()->prepare('INSERT INTO jadwal (kelas_id, hari, jam_mulai, jam_selesai, ruang, metode) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute($fields);
    }

    ok(['message' => 'Jadwal disimpan.']);
}

function pengumuman(): void
{
    $user = requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $target = $user['role'];
        ok(['pengumuman' => fetchAll("
            SELECT p.*, u.nama AS pembuat
            FROM pengumuman p
            LEFT JOIN users u ON u.id = p.created_by
            WHERE p.status = 'publish' AND p.target IN ('semua', ?)
            ORDER BY p.created_at DESC
        ", [$target])]);
    }

    requireRole(['admin', 'dosen']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        pdo()->prepare('DELETE FROM pengumuman WHERE id = ?')->execute([(int) ($data['id'] ?? 0)]);
        ok(['message' => 'Pengumuman dihapus.']);
    }

    ensureRequired($data, ['judul', 'isi', 'target']);
    $fields = [
        clean($data['judul']),
        clean($data['isi']),
        clean($data['target']),
        clean($data['status'] ?? 'publish'),
        $user['id'],
    ];
    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('UPDATE pengumuman SET judul = ?, isi = ?, target = ?, status = ?, created_by = ? WHERE id = ?')
            ->execute($fields);
    } else {
        pdo()->prepare('INSERT INTO pengumuman (judul, isi, target, status, created_by) VALUES (?, ?, ?, ?, ?)')
            ->execute($fields);
    }

    ok(['message' => 'Pengumuman disimpan.']);
}

function materi(): void
{
    $user = requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $join = '';
        $where = '';
        $params = [];

        if ($user['role'] === 'dosen') {
            $where = 'WHERE k.dosen_id = ?';
            $params[] = (int) $user['ref_id'];
        } elseif ($user['role'] === 'mahasiswa') {
            $join = 'JOIN krs kr ON kr.kelas_id = k.id';
            $where = 'WHERE kr.mahasiswa_id = ?';
            $params[] = (int) $user['ref_id'];
        }

        $materi = fetchAll("
            SELECT m.*, k.nama AS kelas, mk.kode, mk.nama AS mata_kuliah, u.nama AS uploader
            FROM materi m
            JOIN kelas k ON k.id = m.kelas_id
            {$join}
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            LEFT JOIN users u ON u.id = m.uploaded_by
            {$where}
            ORDER BY m.created_at DESC
        ", $params);

        ok([
            'materi' => $materi,
            'kelas' => classOptions($user),
        ]);
    }

    requireRole(['admin', 'dosen']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        pdo()->prepare('DELETE FROM materi WHERE id = ?')->execute([(int) ($data['id'] ?? 0)]);
        ok(['message' => 'Materi dihapus.']);
    }

    ensureRequired($data, ['kelas_id', 'judul']);
    guardClassOwner((int) $data['kelas_id'], $user);
    $file = saveUpload('materi_file', 'uploads/materi', ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'jpg', 'jpeg', 'png']);

    pdo()->prepare('
        INSERT INTO materi (kelas_id, judul, deskripsi, file_path, file_name, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?)
    ')->execute([
        (int) $data['kelas_id'],
        clean($data['judul']),
        clean($data['deskripsi'] ?? ''),
        $file['path'],
        $file['name'],
        $user['id'],
    ]);

    ok(['message' => 'Materi berhasil diunggah.']);
}

function tugas(): void
{
    $user = requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $join = '';
        $where = '';
        $params = [];

        if ($user['role'] === 'dosen') {
            $where = 'WHERE k.dosen_id = ?';
            $params[] = (int) $user['ref_id'];
        } elseif ($user['role'] === 'mahasiswa') {
            $join = 'JOIN krs kr ON kr.kelas_id = k.id';
            $where = 'WHERE kr.mahasiswa_id = ?';
            $params[] = (int) $user['ref_id'];
        }

        $tugas = fetchAll("
            SELECT t.*, k.nama AS kelas, mk.kode, mk.nama AS mata_kuliah, u.nama AS pembuat
            FROM tugas t
            JOIN kelas k ON k.id = t.kelas_id
            {$join}
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            LEFT JOIN users u ON u.id = t.created_by
            {$where}
            ORDER BY t.deadline ASC
        ", $params);

        ok(['tugas' => $tugas, 'kelas' => classOptions($user)]);
    }

    requireRole(['admin', 'dosen']);
    $data = requestData();

    if (($data['_method'] ?? '') === 'delete') {
        pdo()->prepare('DELETE FROM tugas WHERE id = ?')->execute([(int) ($data['id'] ?? 0)]);
        ok(['message' => 'Tugas dihapus.']);
    }

    ensureRequired($data, ['kelas_id', 'judul', 'deadline']);
    guardClassOwner((int) $data['kelas_id'], $user);
    $fields = [
        (int) $data['kelas_id'],
        clean($data['judul']),
        clean($data['deskripsi'] ?? ''),
        clean($data['deadline']),
        $user['id'],
    ];
    $id = (int) ($data['id'] ?? 0);

    if ($id > 0) {
        $fields[] = $id;
        pdo()->prepare('UPDATE tugas SET kelas_id = ?, judul = ?, deskripsi = ?, deadline = ?, created_by = ? WHERE id = ?')
            ->execute($fields);
    } else {
        pdo()->prepare('INSERT INTO tugas (kelas_id, judul, deskripsi, deadline, created_by) VALUES (?, ?, ?, ?, ?)')
            ->execute($fields);
    }

    ok(['message' => 'Tugas disimpan.']);
}

function uploadTugas(): void
{
    $user = requireRole(['mahasiswa']);
    $mahasiswaId = (int) $user['ref_id'];

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $items = fetchAll("
            SELECT t.*, k.nama AS kelas, mk.kode, mk.nama AS mata_kuliah,
                   pt.id AS pengumpulan_id, pt.file_name, pt.file_path, pt.catatan, pt.submitted_at, pt.nilai, pt.feedback
            FROM tugas t
            JOIN kelas k ON k.id = t.kelas_id
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            JOIN krs kr ON kr.kelas_id = k.id AND kr.mahasiswa_id = ?
            LEFT JOIN pengumpulan_tugas pt ON pt.tugas_id = t.id AND pt.mahasiswa_id = ?
            ORDER BY t.deadline ASC
        ", [$mahasiswaId, $mahasiswaId]);

        ok(['tugas' => $items]);
    }

    $data = requestData();
    ensureRequired($data, ['tugas_id']);
    $tugasId = (int) $data['tugas_id'];
    $allowed = fetchOne("
        SELECT t.id FROM tugas t
        JOIN krs kr ON kr.kelas_id = t.kelas_id
        WHERE t.id = ? AND kr.mahasiswa_id = ?
    ", [$tugasId, $mahasiswaId]);

    if (!$allowed) {
        fail('Tugas tidak tersedia untuk akun ini.', 403);
    }

    $file = saveUpload('tugas_file', 'uploads/tugas', ['pdf', 'doc', 'docx', 'zip', 'jpg', 'jpeg', 'png']);
    pdo()->prepare('
        INSERT INTO pengumpulan_tugas (tugas_id, mahasiswa_id, file_path, file_name, catatan, submitted_at)
        VALUES (?, ?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
            file_path = VALUES(file_path),
            file_name = VALUES(file_name),
            catatan = VALUES(catatan),
            submitted_at = NOW()
    ')->execute([
        $tugasId,
        $mahasiswaId,
        $file['path'],
        $file['name'],
        clean($data['catatan'] ?? ''),
    ]);

    ok(['message' => 'Tugas berhasil dikumpulkan.']);
}

function nilai(): void
{
    $user = requireAuth();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $where = '';
        $params = [];

        if ($user['role'] === 'mahasiswa') {
            $where = 'WHERE n.mahasiswa_id = ?';
            $params[] = (int) $user['ref_id'];
        } elseif ($user['role'] === 'dosen') {
            $where = 'WHERE k.dosen_id = ?';
            $params[] = (int) $user['ref_id'];
        }

        $nilai = fetchAll("
            SELECT n.*, m.nim, m.nama AS mahasiswa, k.nama AS kelas,
                   mk.kode, mk.nama AS mata_kuliah, mk.sks, d.nama AS dosen
            FROM nilai n
            JOIN mahasiswa m ON m.id = n.mahasiswa_id
            JOIN kelas k ON k.id = n.kelas_id
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            JOIN dosen d ON d.id = k.dosen_id
            {$where}
            ORDER BY m.nama, mk.nama
        ", $params);

        ok([
            'nilai' => $nilai,
            'mahasiswa' => studentOptions($user),
            'kelas' => classOptions($user),
        ]);
    }

    requireRole(['admin', 'dosen']);
    $data = requestData();
    ensureRequired($data, ['mahasiswa_id', 'kelas_id']);
    guardClassOwner((int) $data['kelas_id'], $user);

    $absen = numberOrZero($data['nilai_absen'] ?? 0);
    $tugas = numberOrZero($data['nilai_tugas'] ?? 0);
    $uts = numberOrZero($data['nilai_uts'] ?? 0);
    $uas = numberOrZero($data['nilai_uas'] ?? 0);
    $akhir = round(($absen * 0.1)  ($tugas * 0.25)  ($uts * 0.3)  ($uas * 0.35), 2);
    $grade = grade($akhir);

    pdo()->prepare('
        INSERT INTO nilai (mahasiswa_id, kelas_id, nilai_absen, nilai_tugas, nilai_uts, nilai_uas, nilai_akhir, huruf, bobot)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            nilai_absen = VALUES(nilai_absen),
            nilai_tugas = VALUES(nilai_tugas),
            nilai_uts = VALUES(nilai_uts),
            nilai_uas = VALUES(nilai_uas),
            nilai_akhir = VALUES(nilai_akhir),
            huruf = VALUES(huruf),
            bobot = VALUES(bobot)
    ')->execute([
        (int) $data['mahasiswa_id'],
        (int) $data['kelas_id'],
        $absen,
        $tugas,
        $uts,
        $uas,
        $akhir,
        $grade['huruf'],
        $grade['bobot'],
    ]);

    ok(['message' => 'Nilai disimpan.']);
}

function ipk(): void
{
    $user = requireAuth();

    if ($user['role'] === 'mahasiswa') {
        $detail = fetchAll("
            SELECT n.*, mk.kode, mk.nama AS mata_kuliah, mk.sks, k.semester, k.tahun_akademik
            FROM nilai n
            JOIN kelas k ON k.id = n.kelas_id
            JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
            WHERE n.mahasiswa_id = ?
            ORDER BY k.tahun_akademik, mk.semester, mk.nama
        ", [(int) $user['ref_id']]);

        ok(['summary' => calculateIpk($detail), 'detail' => $detail]);
    }

    $where = '';
    $params = [];
    if ($user['role'] === 'dosen') {
        $where = 'WHERE k.dosen_id = ?';
        $params[] = (int) $user['ref_id'];
    }

    $rows = fetchAll("
        SELECT m.id, m.nim, m.nama, m.prodi, n.bobot, mk.sks
        FROM mahasiswa m
        LEFT JOIN nilai n ON n.mahasiswa_id = m.id
        LEFT JOIN kelas k ON k.id = n.kelas_id
        LEFT JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
        {$where}
        ORDER BY m.nama
    ", $params);

    $grouped = [];
    foreach ($rows as $row) {
        $id = (int) $row['id'];
        if (!isset($grouped[$id])) {
            $grouped[$id] = [
                'nim' => $row['nim'],
                'nama' => $row['nama'],
                'prodi' => $row['prodi'],
                'total_sks' => 0,
                'total_bobot' => 0,
            ];
        }

        if ($row['bobot'] !== null && $row['sks'] !== null) {
            $grouped[$id]['total_sks'] = (int) $row['sks'];
            $grouped[$id]['total_bobot'] = ((float) $row['bobot'] * (int) $row['sks']);
        }
    }

    $summary = array_map(static function ($row) {
        $row['ipk'] = $row['total_sks'] > 0 ? round($row['total_bobot'] / $row['total_sks'], 2) : 0;
        return $row;
    }, array_values($grouped));

    ok(['rekap' => $summary]);
}

function profil(): void
{
    $user = requireAuth();
    $profile = profileData($user);

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        ok(['profil' => $profile]);
    }

    $data = requestData();
    $nama = clean($data['nama'] ?? $user['nama']);

    if ($user['role'] === 'mahasiswa') {
        pdo()->prepare('UPDATE mahasiswa SET nama = ?, email = ?, no_hp = ?, alamat = ? WHERE id = ?')
            ->execute([$nama, clean($data['email'] ?? ''), clean($data['no_hp'] ?? ''), clean($data['alamat'] ?? ''), (int) $user['ref_id']]);
    } elseif ($user['role'] === 'dosen') {
        pdo()->prepare('UPDATE dosen SET nama = ?, email = ?, no_hp = ?, keahlian = ? WHERE id = ?')
            ->execute([$nama, clean($data['email'] ?? ''), clean($data['no_hp'] ?? ''), clean($data['keahlian'] ?? ''), (int) $user['ref_id']]);
    }

    pdo()->prepare('UPDATE users SET nama = ? WHERE id = ?')->execute([$nama, (int) $user['id']]);
    $_SESSION['user']['nama'] = $nama;
    ok(['message' => 'Profil diperbarui.', 'profil' => profileData($_SESSION['user'])]);
}

function profileData(array $user): array
{
    if ($user['role'] === 'mahasiswa') {
        return fetchOne('SELECT * FROM mahasiswa WHERE id = ?', [(int) $user['ref_id']]) ?: [];
    }

    if ($user['role'] === 'dosen') {
        return fetchOne('SELECT * FROM dosen WHERE id = ?', [(int) $user['ref_id']]) ?: [];
    }

    return [
        'nama' => $user['nama'],
        'username' => $user['username'],
        'role' => $user['role'],
        'email' => 'admin@kampus.ac.id',
        'no_hp' => '-',
        'alamat' => 'Biro Administrasi Akademik',
    ];
}

function classOptions(array $user): array
{
    $where = '';
    $params = [];

    if ($user['role'] === 'dosen') {
        $where = 'WHERE k.dosen_id = ?';
        $params[] = (int) $user['ref_id'];
    } elseif ($user['role'] === 'mahasiswa') {
        $where = 'JOIN krs kr ON kr.kelas_id = k.id WHERE kr.mahasiswa_id = ?';
        $params[] = (int) $user['ref_id'];
    }

    return fetchAll("
        SELECT k.id, CONCAT(mk.kode, ' - ', mk.nama, ' / ', k.nama) AS label
        FROM kelas k
        JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
        {$where}
        ORDER BY mk.nama
    ", $params);
}

function studentOptions(array $user): array
{
    if ($user['role'] === 'dosen') {
        return fetchAll("
            SELECT DISTINCT m.id, CONCAT(m.nim, ' - ', m.nama) AS label
            FROM mahasiswa m
            JOIN krs kr ON kr.mahasiswa_id = m.id
            JOIN kelas k ON k.id = kr.kelas_id
            WHERE k.dosen_id = ?
            ORDER BY m.nama
        ", [(int) $user['ref_id']]);
    }

    return fetchAll("SELECT id, CONCAT(nim, ' - ', nama) AS label FROM mahasiswa ORDER BY nama");
}

function guardClassOwner(int $kelasId, array $user): void
{
    if ($user['role'] !== 'dosen') {
        return;
    }

    $class = fetchOne('SELECT id FROM kelas WHERE id = ? AND dosen_id = ?', [$kelasId, (int) $user['ref_id']]);
    if (!$class) {
        fail('Kelas ini bukan kelas yang Anda ampu.', 403);
    }
}

function saveUpload(string $field, string $directory, array $allowedExtensions): array
{
    if (empty($_FILES[$field]) || $_FILES[$field]['error'] !== UPLOAD_ERR_OK) {
        fail('File wajib diunggah.');
    }

    $file = $_FILES[$field];
    if ($file['size'] > 20 * 1024 * 1024) {
        fail('Ukuran file maksimal 20 MB.');
    }

    $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($extension, $allowedExtensions, true)) {
        fail('Tipe file tidak diizinkan.');
    }

    $targetDir = __DIR__ . '/' . $directory;
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0775, true);
    }

    $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', pathinfo($file['name'], PATHINFO_FILENAME));
    $storedName = date('YmdHis') . '_' . bin2hex(random_bytes(5)) . '_' . $safeName . '.' . $extension;
    $targetPath = $targetDir . '/' . $storedName;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        fail('Gagal menyimpan file.');
    }

    return [
        'path' => $directory . '/' . $storedName,
        'name' => $file['name'],
    ];
}

function grade(float $score): array
{
    if ($score >= 85) {
        return ['huruf' => 'A', 'bobot' => 4.00];
    }
    if ($score >= 80) {
        return ['huruf' => 'A-', 'bobot' => 3.70];
    }
    if ($score >= 75) {
        return ['huruf' => 'B', 'bobot' => 3.30];
    }
    if ($score >= 70) {
        return ['huruf' => 'B', 'bobot' => 3.00];
    }
    if ($score >= 65) {
        return ['huruf' => 'C', 'bobot' => 2.30];
    }
    if ($score >= 60) {
        return ['huruf' => 'C', 'bobot' => 2.00];
    }
    if ($score >= 50) {
        return ['huruf' => 'D', 'bobot' => 1.00];
    }
    return ['huruf' => 'E', 'bobot' => 0.00];
}

function calculateIpk(array $rows): array
{
    $sks = 0;
    $weighted = 0.0;

    foreach ($rows as $row) {
        $courseSks = (int) ($row['sks'] ?? 0);
        $sks = $courseSks;
        $weighted = ((float) ($row['bobot'] ?? 0) * $courseSks);
    }

    return [
        'total_sks' => $sks,
        'ipk' => $sks > 0 ? round($weighted / $sks, 2) : 0,
        'mata_kuliah' => count($rows),
    ];
}
                                                                                                                                                                                                                                                                                                                                