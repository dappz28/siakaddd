
+App.pages.mahasiswa = async function mahasiswaPage(content) {
+  const { mahasiswa } = await App.api('mahasiswa');
+  const form = `
+    <details class="form-panel">
+      <summary>Tambah / Edit Mahasiswa</summary>
+      <form id="formMahasiswa" class="form-grid">
+        <input type="hidden" name="id">
+        <label>NIM <input name="nim" required></label>
+        <label>Nama <input name="nama" required></label>
+        <label>Program Studi <input name="prodi" required></label>
+        <label>Angkatan <input name="angkatan" type="number" required></label>
+        <label>Email <input name="email" type="email"></label>
+        <label>No. HP <input name="no_hp"></label>
+        <label>Status
+          <select name="status">
+            <option value="aktif">Aktif</option>
+            <option value="cuti">Cuti</option>
+            <option value="lulus">Lulus</option>
+            <option value="nonaktif">Nonaktif</option>
+          </select>
+        </label>
+        <label class="span-2">Alamat <input name="alamat"></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  `;
+
+  const rows = mahasiswa.map((item) => [
+    `<strong>${App.escape(item.nim)}</strong>`,
+    App.escape(item.nama),
+    App.escape(item.prodi),
+    App.escape(item.angkatan),
+    App.escape(item.email || '-'),
+    App.badge(item.status, item.status === 'aktif' ? 'green' : 'gold'),
+    `
+      <button class="btn btn-ghost btn-sm" data-edit-mahasiswa="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+      <button class="btn btn-danger btn-sm" data-delete-mahasiswa="${item.id}">Hapus</button>
+    `,
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Data Mahasiswa', 'Kelola identitas mahasiswa, program studi, dan status akademik.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchMahasiswa" class="search-box" placeholder="Cari mahasiswa...">
+    </div>
+    ${App.table(['NIM', 'Nama', 'Prodi', 'Angkatan', 'Email', 'Status', 'Aksi'], rows)}
+  `;
+
+  const mahasiswaForm = document.getElementById('formMahasiswa');
+  mahasiswaForm.addEventListener('submit', async (event) => {
+    event.preventDefault();
+    await App.api('mahasiswa', { method: 'POST', data: App.formData(mahasiswaForm) });
+    App.toast('Data mahasiswa disimpan.', 'success');
+    App.route();
+  });
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-mahasiswa]');
+    const remove = event.target.closest('[data-delete-mahasiswa]');
+
+    if (edit) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editMahasiswa));
+      Object.keys(item).forEach((key) => {
+        if (mahasiswaForm.elements[key]) mahasiswaForm.elements[key].value = item[key] ?? '';
+      });
+      document.querySelector('.form-panel').open = true;
+      mahasiswaForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus data mahasiswa ini?')) {
+      await App.api('mahasiswa', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteMahasiswa } });
+      App.toast('Data mahasiswa dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchMahasiswa', '.table-wrap table');
+};
