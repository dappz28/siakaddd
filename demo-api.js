      saveDb(db);
      return ok({ message: 'Data dihapus.' });
    }

    const payload = {};
    fields.forEach((field) => {
      payload[field] = data[field] ?? '';
    });

    if (id) {
      const target = byId(db[table], id);
      Object.assign(target, payload);
    } else {
      db[table].push(Object.assign({ id: nextId(db[table]) }, payload));
    }

    saveDb(db);
    return ok({ message: 'Data disimpan.' });
  }

  function calculateIpk(rows) {
    const totalSks = rows.reduce((sum, row) => sum + Number(row.sks || 0), 0);
    const totalBobot = rows.reduce((sum, row) => sum + (Number(row.bobot || 0) * Number(row.sks || 0)), 0);
    return {
      total_sks: totalSks,
      ipk: totalSks ? Number((totalBobot / totalSks).toFixed(2)) : 0,
      mata_kuliah: rows.length,
    };
  }

  async function handle(action, options) {
    const method = options.method || 'GET';
    const data = normalizeData(options);
    const db = loadDb();
    const user = currentUser();

    if (action === 'session') return ok({ user });
    if (action === 'logout') {
      localStorage.removeItem(SESSION_KEY);
      return ok();
    }
    if (action === 'login') {
      const found = db.users.find((item) => item.username === data.username && item.password === data.password && item.is_active);
      if (!found) fail('Username atau password salah.');
      const safeUser = { id: found.id, username: found.username, nama: found.nama, role: found.role, ref_id: found.ref_id };
      localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
      return ok({ user: safeUser });
    }

    const activeUser = requireUser();

    if (action === 'dashboard') {
      const schedules = scheduleRows(db, activeUser).slice(0, 7);
      const announcements = db.pengumuman
        .filter((item) => item.status === 'publish' && (item.target === 'semua' || item.target === activeUser.role))
        .map((item) => Object.assign({}, item, { pembuat: (byId(db.users, item.created_by) || {}).nama }))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
        .slice(0, 5);

      let summary;
      if (activeUser.role === 'admin') {
        summary = [
          { label: 'Mahasiswa Aktif', value: db.mahasiswa.filter((item) => item.status === 'aktif').length },
          { label: 'Dosen Aktif', value: db.dosen.filter((item) => item.status === 'aktif').length },
          { label: 'Mata Kuliah', value: db.mata_kuliah.length },
          { label: 'Kelas Berjalan', value: db.kelas.length },
        ];
      } else if (activeUser.role === 'dosen') {
        const kelasDosen = db.kelas.filter((kelas) => Number(kelas.dosen_id) === Number(activeUser.ref_id));
        summary = [
          { label: 'Kelas Diampu', value: kelasDosen.length },
          { label: 'Materi Terunggah', value: db.materi.filter((item) => Number(item.uploaded_by) === Number(activeUser.id)).length },
          { label: 'Tugas Dibuat', value: db.tugas.filter((item) => Number(item.created_by) === Number(activeUser.id)).length },
          { label: 'Pengumpulan', value: db.pengumpulan_tugas.length },
        ];
      } else {
        summary = [
          { label: 'KRS Aktif', value: db.krs.filter((item) => Number(item.mahasiswa_id) === Number(activeUser.ref_id)).length },
          { label: 'Materi Kelas', value: materialRows(db, activeUser).length },
          { label: 'Tugas Aktif', value: taskRows(db, activeUser).length },
          { label: 'Nilai Masuk', value: db.nilai.filter((item) => Number(item.mahasiswa_id) === Number(activeUser.ref_id)).length },
        ];
      }
      return ok({ summary, jadwal: schedules, pengumuman: announcements });
    }

    if (action === 'mahasiswa') return method === 'GET'
      ? ok({ mahasiswa: db.mahasiswa })
      : saveMaster(db, 'mahasiswa', data, ['nim', 'nama', 'prodi', 'angkatan', 'email', 'no_hp', 'alamat', 'status']);

    if (action === 'dosen') return method === 'GET'
      ? ok({ dosen: db.dosen })
      : saveMaster(db, 'dosen', data, ['nidn', 'nama', 'prodi', 'email', 'no_hp', 'keahlian', 'status']);

    if (action === 'kuliah') return method === 'GET'
      ? ok({ kuliah: db.mata_kuliah })
      : saveMaster(db, 'mata_kuliah', data, ['kode', 'nama', 'sks', 'semester', 'prodi']);

    if (action === 'kelas') return method === 'GET'
      ? ok({
          kelas: classRows(db, activeUser),
          mata_kuliah: db.mata_kuliah.map((item) => ({ id: item.id, label: `${item.kode} - ${item.nama}` })),
          dosen: db.dosen.filter((item) => item.status === 'aktif').map((item) => ({ id: item.id, nama: item.nama })),
        })
      : saveMaster(db, 'kelas', data, ['nama', 'mata_kuliah_id', 'dosen_id', 'tahun_akademik', 'semester', 'kapasitas']);

    if (action === 'jadwal') return method === 'GET'
      ? ok({ jadwal: scheduleRows(db, activeUser), kelas: classOptions(db, { role: 'admin' }) })
      : saveMaster(db, 'jadwal', data, ['kelas_id', 'hari', 'jam_mulai', 'jam_selesai', 'ruang', 'metode']);

    if (action === 'pengumuman') {
      if (method === 'GET') {
        return ok({
          pengumuman: db.pengumuman
            .filter((item) => item.status === 'publish' && (item.target === 'semua' || item.target === activeUser.role))
            .map((item) => Object.assign({}, item, { pembuat: (byId(db.users, item.created_by) || {}).nama })),
        });
      }
      if (data._method === 'delete') {
        db.pengumuman = db.pengumuman.filter((item) => Number(item.id) !== Number(data.id));
      } else if (Number(data.id || 0)) {
        Object.assign(byId(db.pengumuman, data.id), data, { created_by: activeUser.id });
      } else {
        db.pengumuman.push({ id: nextId(db.pengumuman), judul: data.judul, isi: data.isi, target: data.target, status: data.status || 'publish', created_by: activeUser.id, created_at: now() });
      }
      saveDb(db);
      return ok({ message: 'Pengumuman disimpan.' });
    }

    if (action === 'materi') {
      if (method === 'GET') return ok({ materi: materialRows(db, activeUser), kelas: classOptions(db, activeUser) });
      if (data._method === 'delete') {
        db.materi = db.materi.filter((item) => Number(item.id) !== Number(data.id));
      } else {
        const file = data.materi_file;
        db.materi.push({ id: nextId(db.materi), kelas_id: Number(data.kelas_id), judul: data.judul, deskripsi: data.deskripsi || '', file_path: '#', file_name: file?.name || 'materi-demo.pdf', uploaded_by: activeUser.id, created_at: now() });
      }
      saveDb(db);
      return ok({ message: 'Materi disimpan.' });
    }

    if (action === 'tugas') {
      if (method === 'GET') return ok({ tugas: taskRows(db, activeUser), kelas: classOptions(db, activeUser) });
      if (data._method === 'delete') {
        db.tugas = db.tugas.filter((item) => Number(item.id) !== Number(data.id));
      } else if (Number(data.id || 0)) {
        Object.assign(byId(db.tugas, data.id), data, { created_by: activeUser.id });
      } else {
        db.tugas.push({ id: nextId(db.tugas), kelas_id: Number(data.kelas_id), judul: data.judul, deskripsi: data.deskripsi || '', deadline: data.deadline, created_by: activeUser.id });
      }
      saveDb(db);
      return ok({ message: 'Tugas disimpan.' });
    }

    if (action === 'upload_tugas') {
      const mahasiswaId = Number(activeUser.ref_id);
      if (method === 'GET') {
        const allowedClassIds = db.krs.filter((item) => Number(item.mahasiswa_id) === mahasiswaId).map((item) => Number(item.kelas_id));
        const tugas = db.tugas
          .filter((item) => allowedClassIds.includes(Number(item.kelas_id)))
          .map((item) => {
            const row = taskRows(db, activeUser).find((task) => Number(task.id) === Number(item.id)) || {};
            const submitted = db.pengumpulan_tugas.find((pt) => Number(pt.tugas_id) === Number(item.id) && Number(pt.mahasiswa_id) === mahasiswaId) || {};
            return Object.assign({}, row, {
              pengumpulan_id: submitted.id,
              file_name: submitted.file_name,
              file_path: submitted.file_path,
              catatan: submitted.catatan,
              submitted_at: submitted.submitted_at,
              nilai: submitted.nilai,
              feedback: submitted.feedback,
            });
          });
        return ok({ tugas });
      }
      const file = data.tugas_file;
      const existing = db.pengumpulan_tugas.find((item) => Number(item.tugas_id) === Number(data.tugas_id) && Number(item.mahasiswa_id) === mahasiswaId);
      const payload = { tugas_id: Number(data.tugas_id), mahasiswa_id: mahasiswaId, file_path: '#', file_name: file?.name || 'tugas-demo.pdf', catatan: data.catatan || '', submitted_at: now(), nilai: null, feedback: null };
      if (existing) Object.assign(existing, payload);
      else db.pengumpulan_tugas.push(Object.assign({ id: nextId(db.pengumpulan_tugas) }, payload));
      saveDb(db);
      return ok({ message: 'Tugas berhasil dikumpulkan.' });
    }

    if (action === 'nilai') {
      if (method === 'GET') return ok({ nilai: nilaiRows(db, activeUser), mahasiswa: studentOptions(db, activeUser), kelas: classOptions(db, activeUser) });
      const akhir = Number(((Number(data.nilai_absen || 0) * 0.1) + (Number(data.nilai_tugas || 0) * 0.25) + (Number(data.nilai_uts || 0) * 0.3) + (Number(data.nilai_uas || 0) * 0.35)).toFixed(2));
      const huruf = grade(akhir);
      const existing = db.nilai.find((item) => Number(item.mahasiswa_id) === Number(data.mahasiswa_id) && Number(item.kelas_id) === Number(data.kelas_id));
      const payload = { mahasiswa_id: Number(data.mahasiswa_id), kelas_id: Number(data.kelas_id), nilai_absen: Number(data.nilai_absen || 0), nilai_tugas: Number(data.nilai_tugas || 0), nilai_uts: Number(data.nilai_uts || 0), nilai_uas: Number(data.nilai_uas || 0), nilai_akhir: akhir, huruf: huruf.huruf, bobot: huruf.bobot };
      if (existing) Object.assign(existing, payload);
      else db.nilai.push(Object.assign({ id: nextId(db.nilai) }, payload));
      saveDb(db);
      return ok({ message: 'Nilai disimpan.' });
    }

    if (action === 'ipk') {
      if (activeUser.role === 'mahasiswa') {
        const detail = nilaiRows(db, activeUser);
        return ok({ summary: calculateIpk(detail), detail });