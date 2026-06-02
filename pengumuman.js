+App.pages.pengumuman = async function pengumumanPage(content) {
+  const { pengumuman } = await App.api('pengumuman');
+  const canManage = App.can('admin,dosen');
+  const form = canManage ? `
+    <details class="form-panel">
+      <summary>Buat Pengumuman</summary>
+      <form id="formPengumuman" class="form-grid">
+        <input type="hidden" name="id">
+        <label class="span-2">Judul <input name="judul" required></label>
+        <label>Target
+          <select name="target">
+            <option value="semua">Semua</option>
+            <option value="mahasiswa">Mahasiswa</option>
+            <option value="dosen">Dosen</option>
+            <option value="admin">Admin</option>
+          </select>
+        </label>
+        <label>Status
+          <select name="status">
+            <option value="publish">Publish</option>
+            <option value="draft">Draft</option>
+          </select>
+        </label>
+        <label class="span-3">Isi <textarea name="isi" required></textarea></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  ` : '';
+
+  const list = pengumuman.length ? pengumuman.map((item) => `
+    <article class="card announcement">
+      <div class="toolbar">
+        <div>
+          <h3>${App.escape(item.judul)}</h3>
+          <small>${App.escape(item.pembuat || 'Akademik')} • ${App.datetime(item.created_at)} • ${App.escape(item.target)}</small>
+        </div>
+        ${canManage ? `
+          <div>
+            <button class="btn btn-ghost btn-sm" data-edit-pengumuman="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+            <button class="btn btn-danger btn-sm" data-delete-pengumuman="${item.id}">Hapus</button>
+          </div>
+        ` : ''}
+      </div>
+      <p>${App.escape(item.isi)}</p>
+    </article>
+  `).join('') : '<div class="empty-state">Belum ada pengumuman.</div>';
+
+  content.innerHTML = `
+    ${App.pageHead('Pengumuman', 'Publikasi informasi akademik untuk warga kampus.')}
+    ${form}
+    <div class="announcement-list">${list}</div>
+  `;
+
+  const pengumumanForm = document.getElementById('formPengumuman');
+  if (pengumumanForm) {
+    pengumumanForm.addEventListener('submit', async (event) => {
+      event.preventDefault();
+      await App.api('pengumuman', { method: 'POST', data: App.formData(pengumumanForm) });
+      App.toast('Pengumuman disimpan.', 'success');
+      App.route();
+    });
+  }
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-pengumuman]');
+    const remove = event.target.closest('[data-delete-pengumuman]');
+
+    if (edit && pengumumanForm) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editPengumuman));
+      Object.keys(item).forEach((key) => {
+        if (pengumumanForm.elements[key]) pengumumanForm.elements[key].value = item[key] ?? '';
+      });
+      document.querySelector('.form-panel').open = true;
+      pengumumanForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus pengumuman ini?')) {
+      await App.api('pengumuman', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deletePengumuman } });
+      App.toast('Pengumuman dihapus.', 'success');
+      App.route();
+    }
+  });
+};
