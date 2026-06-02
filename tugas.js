
+App.pages.tugas = async function tugasPage(content) {
+  const data = await App.api('tugas');
+  const canManage = App.can('admin,dosen');
+  const form = canManage ? `
+    <details class="form-panel">
+      <summary>Tambah / Edit Tugas</summary>
+      <form id="formTugas" class="form-grid">
+        <input type="hidden" name="id">
+        <label>Kelas
+          <select name="kelas_id" required>
+            <option value="">Pilih kelas</option>
+            ${App.selectOptions(data.kelas)}
+          </select>
+        </label>
+        <label class="span-2">Judul Tugas <input name="judul" required></label>
+        <label>Deadline <input name="deadline" type="datetime-local" required></label>
+        <label class="span-3">Deskripsi <textarea name="deskripsi"></textarea></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  ` : '';
+
+  const rows = data.tugas.map((item) => {
+    const overdue = new Date(item.deadline) < new Date();
+    return [
+      `<strong>${App.escape(item.judul)}</strong><br><small>${App.escape(item.deskripsi || '-')}</small>`,
+      `${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}<br><small>${App.escape(item.kelas)}</small>`,
+      App.datetime(item.deadline),
+      App.badge(overdue ? 'Lewat Deadline' : 'Aktif', overdue ? 'red' : 'green'),
+      App.escape(item.pembuat || '-'),
+      canManage ? `
+        <button class="btn btn-ghost btn-sm" data-edit-tugas="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+        <button class="btn btn-danger btn-sm" data-delete-tugas="${item.id}">Hapus</button>
+      ` : '-',
+    ];
+  });
+
+  content.innerHTML = `
+    ${App.pageHead('Tugas Kuliah', 'Kelola penugasan dan tenggat pengumpulan.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchTugas" class="search-box" placeholder="Cari tugas...">
+    </div>
+    ${App.table(['Tugas', 'Kelas', 'Deadline', 'Status', 'Pembuat', 'Aksi'], rows)}
+  `;
+
+  const tugasForm = document.getElementById('formTugas');
+  if (tugasForm) {
+    tugasForm.addEventListener('submit', async (event) => {
+      event.preventDefault();
+      await App.api('tugas', { method: 'POST', data: App.formData(tugasForm) });
+      App.toast('Tugas disimpan.', 'success');
+      App.route();
+    });
+  }
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-tugas]');
+    const remove = event.target.closest('[data-delete-tugas]');
+
+    if (edit && tugasForm) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editTugas));
+      Object.keys(item).forEach((key) => {
+        if (tugasForm.elements[key]) tugasForm.elements[key].value = item[key] ?? '';
+      });
+      if (item.deadline && tugasForm.elements.deadline) tugasForm.elements.deadline.value = item.deadline.replace(' ', 'T').slice(0, 16);
+      document.querySelector('.form-panel').open = true;
+      tugasForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus tugas ini?')) {
+      await App.api('tugas', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteTugas } });
+      App.toast('Tugas dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchTugas', '.table-wrap table');
+};
