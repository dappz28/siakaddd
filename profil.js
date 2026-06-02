
+App.pages.profil = async function profilPage(content) {
+  const { profil } = await App.api('profil');
+  const keahlian = App.user.role === 'dosen' ? `
+    <label class="span-3">Keahlian <input name="keahlian" value="${App.escape(profil.keahlian || '')}"></label>
+  ` : '';
+  const alamat = App.user.role === 'mahasiswa' ? `
+    <label class="span-3">Alamat <input name="alamat" value="${App.escape(profil.alamat || '')}"></label>
+  ` : '';
+
+  content.innerHTML = `
+    ${App.pageHead('Profil Akun', 'Perbarui identitas dasar yang tampil pada portal akademik.')}
+    <div class="panel">
+      <form id="formProfil" class="form-grid">
+        <label>Nama <input name="nama" value="${App.escape(profil.nama || App.user.nama)}" required></label>
+        <label>Email <input name="email" type="email" value="${App.escape(profil.email || '')}"></label>
+        <label>No. HP <input name="no_hp" value="${App.escape(profil.no_hp || '')}"></label>
+        ${keahlian}
+        ${alamat}
+        <div class="form-actions">
+          <button class="btn btn-primary" type="submit"><span class="btn-icon">✓</span>Simpan Profil</button>
+        </div>
+      </form>
+    </div>
+  `;
+
+  document.getElementById('formProfil').addEventListener('submit', async (event) => {
+    event.preventDefault();
+    const payload = await App.api('profil', { method: 'POST', data: App.formData(event.target) });
+    App.user.nama = payload.profil.nama || App.user.nama;
+    App.applyUserChrome();
+    App.toast('Profil diperbarui.', 'success');
+  });
+};
