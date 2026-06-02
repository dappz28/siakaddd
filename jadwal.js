
+App.pages.jadwal = async function jadwalPage(content) {
+  const data = await App.api('jadwal');
+  const canManage = App.can('admin');
+  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
+  const form = canManage ? `
+    <details class="form-panel">
+      <summary>Tambah / Edit Jadwal</summary>
+      <form id="formJadwal" class="form-grid">
+        <input type="hidden" name="id">
+        <label>Kelas
+          <select name="kelas_id" required>
+            <option value="">Pilih kelas</option>
+            ${App.selectOptions(data.kelas)}
+          </select>
+        </label>
+        <label>Hari
+          <select name="hari">${days.map((day) => `<option value="${day}">${day}</option>`).join('')}</select>
+        </label>
+        <label>Metode
+          <select name="metode">
+            <option value="Tatap Muka">Tatap Muka</option>
+            <option value="Daring">Daring</option>
+            <option value="Hybrid">Hybrid</option>
+          </select>
+        </label>
+        <label>Jam Mulai <input name="jam_mulai" type="time" required></label>
+        <label>Jam Selesai <input name="jam_selesai" type="time" required></label>
+        <label>Ruang <input name="ruang" placeholder="R.301 / Zoom" required></label>
+        <div class="form-actions">
+          <button class="btn btn-ghost" type="reset">Reset</button>
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan</button>
+        </div>
+      </form>
+    </details>
+  ` : '';
+
+  const rows = data.jadwal.map((item) => [
+    App.badge(item.hari, 'green'),
+    `${App.time(item.jam_mulai)} - ${App.time(item.jam_selesai)}`,
+    `${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}`,
+    App.escape(item.kelas),
+    App.escape(item.dosen),
+    App.escape(item.ruang),
+    App.badge(item.metode, item.metode === 'Daring' ? 'gold' : ''),
+    canManage ? `
+      <button class="btn btn-ghost btn-sm" data-edit-jadwal="${encodeURIComponent(JSON.stringify(item))}">Edit</button>
+      <button class="btn btn-danger btn-sm" data-delete-jadwal="${item.id}">Hapus</button>
+    ` : '-',
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Jadwal Kuliah', 'Pantau agenda kuliah mingguan berdasarkan kelas dan ruang.')}
+    ${form}
+    <div class="toolbar">
+      <input id="searchJadwal" class="search-box" placeholder="Cari jadwal...">
+    </div>
+    ${App.table(['Hari', 'Waktu', 'Mata Kuliah', 'Kelas', 'Dosen', 'Ruang', 'Metode', 'Aksi'], rows)}
+  `;
+
+  const jadwalForm = document.getElementById('formJadwal');
+  if (jadwalForm) {
+    jadwalForm.addEventListener('submit', async (event) => {
+      event.preventDefault();
+      await App.api('jadwal', { method: 'POST', data: App.formData(jadwalForm) });
+      App.toast('Jadwal disimpan.', 'success');
+      App.route();
+    });
+  }
+
+  content.addEventListener('click', async (event) => {
+    const edit = event.target.closest('[data-edit-jadwal]');
+    const remove = event.target.closest('[data-delete-jadwal]');
+
+    if (edit && jadwalForm) {
+      const item = JSON.parse(decodeURIComponent(edit.dataset.editJadwal));
+      Object.keys(item).forEach((key) => {
+        if (jadwalForm.elements[key]) jadwalForm.elements[key].value = item[key] ?? '';
+      });
+      document.querySelector('.form-panel').open = true;
+      jadwalForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    }
+
+    if (remove && confirm('Hapus jadwal ini?')) {
+      await App.api('jadwal', { method: 'POST', data: { _method: 'delete', id: remove.dataset.deleteJadwal } });
+      App.toast('Jadwal dihapus.', 'success');
+      App.route();
+    }
+  });
+
+  App.bindSearch('#searchJadwal', '.table-wrap table');
+};
