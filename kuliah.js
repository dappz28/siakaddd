
+App.pages.kuliah = async function kuliahPage(content) {
+  const { kuliah } = await App.api('kuliah');
+  const form = `
+    <details class="form-panel">
+      <summary>Tambah / Edit Mata Kuliah</summary>
+      <form id="formKuliah" class="form-grid">
+        <input type="hidden" name="id">
+        <label>Kode <input name="kode" required></label>
+        <label>Nama Mata Kuliah <input name="nama" required></label>
+        <label>Program Studi <input name="prodi" required></label>
+        <label>SKS <input name="sks" type="number" min="1" max="6" required></label>
+        <label>Semester <input name="semester" type="number" min="1" max="14" required></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  `;
+
+  const rows = kuliah.map((item) => [
+    `<strong>${App.escape(item.kode)}</strong>`,
+    App.escape(item.nama),
+    App.escape(item.prodi),
+    App.escape(item.sks),
+    App.escape(item.semester),
+    `
+      <button class="btn btn-ghost btn-sm" data-edit-kuliah="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+      <button class="btn btn-danger btn-sm" data-delete-kuliah="${item.id}">Hapus</button>
+    `,
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Mata Kuliah', 'Kelola kurikulum, kode mata kuliah, semester, dan SKS.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchKuliah" class="search-box" placeholder="Cari mata kuliah...">
+    </div>
+    ${App.table(['Kode', 'Mata Kuliah', 'Prodi', 'SKS', 'Semester', 'Aksi'], rows)}
+  `;
+
+  const kuliahForm = document.getElementById('formKuliah');
+  kuliahForm.addEventListener('submit', async (event) => {
+    event.preventDefault();
+    await App.api('kuliah', { method: 'POST', data: App.formData(kuliahForm) });
+    App.toast('Mata kuliah disimpan.', 'success');
+    App.route();
+  });
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-kuliah]');
+    const remove = event.target.closest('[data-delete-kuliah]');
+
+    if (edit) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editKuliah));
+      Object.keys(item).forEach((key) => {
+        if (kuliahForm.elements[key]) kuliahForm.elements[key].value = item[key] ?? '';
+      });
+      document.querySelector('.form-panel').open = true;
+      kuliahForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus mata kuliah ini?')) {
+      await App.api('kuliah', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteKuliah } });
+      App.toast('Mata kuliah dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchKuliah', '.table-wrap table');
+};
