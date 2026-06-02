
+App.pages.upload_tugas = async function uploadTugasPage(content) {
+  const { tugas } = await App.api('upload_tugas');
+  const options = tugas.map((item) => ({
+    id: item.id,
+    label: `${item.kode} - ${item.judul}`,
+  }));
+
+  const rows = tugas.map((item) => [
+    `<strong>${App.escape(item.judul)}</strong><br><small>${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}</small>`,
+    App.escape(item.kelas),
+    App.datetime(item.deadline),
+    item.pengumpulan_id ? App.badge('Sudah Upload', 'green') : App.badge('Belum Upload', 'gold'),
+    item.file_path ? `<a class="file-link" href="${App.escape(item.file_path)}" target="_blank" rel="noopener">⇩ ${App.escape(item.file_name)}</a>` : '-',
+    item.nilai !== null && item.nilai !== undefined ? App.badge(item.nilai, 'green') : '-',
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Upload Tugas', 'Kirim file tugas sesuai kelas yang sedang diambil.')}
+    <details class="form-panel" open>
+      <summary>Form Pengumpulan</summary>
+      <form id="formUploadTugas" class="form-grid" enctype="multipart/form-data">
+        <label class="span-2">Tugas
+          <select name="tugas_id" required>
+            <option value="">Pilih tugas</option>
+            ${App.selectOptions(options)}
+          </select>
+        </label>
+        <label>File <input name="tugas_file" type="file" required></label>
+        <label class="span-3">Catatan <textarea name="catatan"></textarea></label>
+        <div class="form-actions">
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">⇧</span>Kumpulkan</button>
+        </div>
+      </form>
+    </details>
+    ${App.table(['Tugas', 'Kelas', 'Deadline', 'Status', 'File', 'Nilai'], rows)}
+  `;
+
+  const uploadForm = document.getElementById('formUploadTugas');
+  uploadForm.addEventListener('submit', async (event) => {
+    event.preventDefault();
+    await App.api('upload_tugas', { method: 'POST', formData: new FormData(uploadForm) });
+    App.toast('Tugas berhasil dikumpulkan.', 'success');
+    App.route();
+  });
+};
