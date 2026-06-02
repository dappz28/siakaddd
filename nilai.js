
+App.pages.nilai = async function nilaiPage(content) {
+  const data = await App.api('nilai');
+  const canManage = App.can('admin,dosen');
+  const form = canManage ? `
+    <details class="form-panel">
+      <summary>Input Nilai</summary>
+      <form id="formNilai" class="form-grid">
+        <label class="span-2">Mahasiswa
+          <select name="mahasiswa_id" required>
+            <option value="">Pilih mahasiswa</option>
+            ${App.selectOptions(data.mahasiswa)}
+          </select>
+        </label>
+        <label class="span-2">Kelas
+          <select name="kelas_id" required>
+            <option value="">Pilih kelas</option>
+            ${App.selectOptions(data.kelas)}
+          </select>
+        </label>
+        <label>Absensi <input name="nilai_absen" type="number" min="0" max="100" value="100"></label>
+        <label>Tugas <input name="nilai_tugas" type="number" min="0" max="100" value="0"></label>
+        <label>UTS <input name="nilai_uts" type="number" min="0" max="100" value="0"></label>
+        <label>UAS <input name="nilai_uas" type="number" min="0" max="100" value="0"></label>
+        <div class="form-actions">
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan Nilai</button>
+        </div>
+      </form>
+    </details>
+  ` : '';
+
+  const rows = data.nilai.map((item) => [
+    App.escape(item.nim || '-'),
+    App.escape(item.mahasiswa || App.user.nama),
+    `${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}<br><small>${App.escape(item.kelas)}</small>`,
+    App.escape(item.nilai_absen),
+    App.escape(item.nilai_tugas),
+    App.escape(item.nilai_uts),
+    App.escape(item.nilai_uas),
+    `<strong>${App.escape(item.nilai_akhir)}</strong>`,
+    App.badge(item.huruf, Number(item.bobot) >= 3 ? 'green' : 'gold'),
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Nilai Akademik', 'Rekap komponen nilai dan nilai akhir mata kuliah.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchNilai" class="search-box" placeholder="Cari nilai...">
+    </div>
+    ${App.table(['NIM', 'Mahasiswa', 'Mata Kuliah', 'Absen', 'Tugas', 'UTS', 'UAS', 'Akhir', 'Huruf'], rows)}
+  `;
+
+  const nilaiForm = document.getElementById('formNilai');
+  if (nilaiForm) {
+    nilaiForm.addEventListener('submit', async (event) => {
+      event.preventDefault();
+      await App.api('nilai', { method: 'POST', data: App.formData(nilaiForm) });
+      App.toast('Nilai disimpan.', 'success');
+      App.route();
+    });
+  }
+
+  App.bindSearch('#searchNilai', '.table-wrap table');
+};
