
+App.pages.materi = async function materiPage(content) {
+  const data = await App.api('materi');
+  const canManage = App.can('admin,dosen');
+  const form = canManage ? `
+    <details class="form-panel">
+      <summary>Upload Materi</summary>
+      <form id="formMateri" class="form-grid" enctype="multipart/form-data">
+        <label>Kelas
+          <select name="kelas_id" required>
+            <option value="">Pilih kelas</option>
+            ${App.selectOptions(data.kelas)}
+          </select>
+        </label>
+        <label class="span-2">Judul Materi <input name="judul" required></label>
+        <label class="span-3">Deskripsi <textarea name="deskripsi"></textarea></label>
+        <label class="span-2">File <input name="materi_file" type="file" required></label>
+        <div class="form-actions">
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">⇧</span>Upload</button>
+        </div>
+      </form>
+    </details>
+  ` : '';
+
+  const rows = data.materi.map((item) => [
+    `<strong>${App.escape(item.judul)}</strong><br><small>${App.escape(item.deskripsi || '-')}</small>`,
+    `${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}<br><small>${App.escape(item.kelas)}</small>`,
+    App.escape(item.uploader || '-'),
+    App.datetime(item.created_at),
+    `<a class="file-link" href="${App.escape(item.file_path)}" target="_blank" rel="noopener">⇩ ${App.escape(item.file_name)}</a>`,
+    canManage ? `<button class="btn btn-danger btn-sm" data-delete-materi="${item.id}">Hapus</button>` : '-',
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Materi Perkuliahan', 'Unggah dan akses bahan ajar berdasarkan kelas.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchMateri" class="search-box" placeholder="Cari materi...">
+    </div>
+    ${App.table(['Materi', 'Kelas', 'Uploader', 'Tanggal', 'File', 'Aksi'], rows)}
+  `;
+
+  const materiForm = document.getElementById('formMateri');
+  if (materiForm) {
+    materiForm.addEventListener('submit', async (event) => {
+      event.preventDefault();
+      await App.api('materi', { method: 'POST', formData: new FormData(materiForm) });
+      App.toast('Materi berhasil diunggah.', 'success');
+      App.route();
+    });
+  }
+
+  content.addEventListener('click', async (event) => {
+    const remove = event.target.closest('[data-delete-materi]');
+    if (remove && confirm('Hapus materi ini?')) {
+      await App.api('materi', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteMateri } });
+      App.toast('Materi dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchMateri', '.table-wrap table');
+};
