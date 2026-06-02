
+App.pages.dosen = async function dosenPage(content) {
+  const { dosen } = await App.api('dosen');
+  const form = `
+    <details class="form-panel">
+      <summary>Tambah / Edit Dosen</summary>
+      <form id="formDosen" class="form-grid">
+        <input type="hidden" name="id">
+        <label>NIDN <input name="nidn" required></label>
+        <label>Nama <input name="nama" required></label>
+        <label>Program Studi <input name="prodi" required></label>
+        <label>Email <input name="email" type="email" required></label>
+        <label>No. HP <input name="no_hp"></label>
+        <label>Status
+          <select name="status">
+            <option value="aktif">Aktif</option>
+            <option value="nonaktif">Nonaktif</option>
+          </select>
+        </label>
+        <label class="span-3">Keahlian <input name="keahlian"></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  `;
+
+  const rows = dosen.map((item) => [
+    `<strong>${App.escape(item.nidn)}</strong>`,
+    App.escape(item.nama),
+    App.escape(item.prodi),
+    App.escape(item.email),
+    App.escape(item.keahlian || '-'),
+    App.badge(item.status, item.status === 'aktif' ? 'green' : 'gold'),
+    `
+      <button class="btn btn-ghost btn-sm" data-edit-dosen="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+      <button class="btn btn-danger btn-sm" data-delete-dosen="${item.id}">Hapus</button>
+    `,
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Data Dosen', 'Kelola dosen pengampu, homebase, dan bidang keahlian.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchDosen" class="search-box" placeholder="Cari dosen...">
+    </div>
+    ${App.table(['NIDN', 'Nama', 'Prodi', 'Email', 'Keahlian', 'Status', 'Aksi'], rows)}
+  `;
+
+  const dosenForm = document.getElementById('formDosen');
+  dosenForm.addEventListener('submit', async (event) => {
+    event.preventDefault();
+    await App.api('dosen', { method: 'POST', data: App.formData(dosenForm) });
+    App.toast('Data dosen disimpan.', 'success');
+    App.route();
+  });
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-dosen]');
+    const remove = event.target.closest('[data-delete-dosen]');
+
+    if (edit) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editDosen));
+      Object.keys(item).forEach((key) => {
+        if (dosenForm.elements[key]) dosenForm.elements[key].value = item[key] ?? '';
+      });
+      document.querySelector('.form-panel').open = true;
+      dosenForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus data dosen ini?')) {
+      await App.api('dosen', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteDosen } });
+      App.toast('Data dosen dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchDosen', '.table-wrap table');
+};
