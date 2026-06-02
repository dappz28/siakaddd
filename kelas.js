
+App.pages.kelas = async function kelasPage(content) {
+  const data = await App.api('kelas');
+  const canManage = App.can('admin');
+  const form = canManage ? `
+    <details class="form-panel">
+      <summary>Tambah / Edit Kelas</summary>
+      <form id="formKelas" class="form-grid">
+        <input type="hidden" name="id">
+        <label>Nama Kelas <input name="nama" placeholder="TI-4A" required></label>
+        <label>Mata Kuliah
+          <select name="mata_kuliah_id" required>
+            <option value="">Pilih mata kuliah</option>
+            ${App.selectOptions(data.mata_kuliah)}
+          </select>
+        </label>
+        <label>Dosen Pengampu
+          <select name="dosen_id" required>
+            <option value="">Pilih dosen</option>
+            ${App.selectOptions(data.dosen, '', 'id', 'nama')}
+          </select>
+        </label>
+        <label>Tahun Akademik <input name="tahun_akademik" value="2025/2026" required></label>
+        <label>Semester
+          <select name="semester">
+            <option value="Ganjil">Ganjil</option>
+            <option value="Genap">Genap</option>
+            <option value="Pendek">Pendek</option>
+          </select>
+        </label>
+        <label>Kapasitas <input name="kapasitas" type="number" min="1" value="40"></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  ` : '';
+
+  const rows = data.kelas.map((item) => [
+    `<strong>${App.escape(item.nama)}</strong>`,
+    `${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}`,
+    App.escape(item.dosen),
+    App.escape(item.tahun_akademik),
+    App.badge(item.semester, 'gold'),
+    App.escape(item.kapasitas),
+    canManage ? `
+      <button class="btn btn-ghost btn-sm" data-edit-kelas="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+      <button class="btn btn-danger btn-sm" data-delete-kelas="${item.id}">Hapus</button>
+    ` : '-',
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Kelas Perkuliahan', 'Atur kelas aktif, dosen pengampu, dan kapasitas peserta.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchKelas" class="search-box" placeholder="Cari kelas...">
+    </div>
+    ${App.table(['Kelas', 'Mata Kuliah', 'Dosen', 'TA', 'Semester', 'Kapasitas', 'Aksi'], rows)}
+  `;
+
+  const kelasForm = document.getElementById('formKelas');
+  if (kelasForm) {
+    kelasForm.addEventListener('submit', async (event) => {
+      event.preventDefault();
+      await App.api('kelas', { method: 'POST', data: App.formData(kelasForm) });
+      App.toast('Kelas disimpan.', 'success');
+      App.route();
+    });
+  }
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-kelas]');
+    const remove = event.target.closest('[data-delete-kelas]');
+
+    if (edit && kelasForm) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editKelas));
+      Object.keys(item).forEach((key) => {
+        if (kelasForm.elements[key]) kelasForm.elements[key].value = item[key] ?? '';
+      });
+      document.querySelector('.form-panel').open = true;
+      kelasForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus kelas ini?')) {
+      await App.api('kelas', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteKelas } });
+      App.toast('Kelas dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchKelas', '.table-wrap table');
+};
