
+App.pages.ipk = async function ipkPage(content) {
+  const data = await App.api('ipk');
+
+  if (App.can('mahasiswa')) {
+    const summary = data.summary;
+    const rows = data.detail.map((item) => [
+      `${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}`,
+      App.escape(item.sks),
+      App.escape(item.tahun_akademik),
+      App.escape(item.nilai_akhir),
+      App.badge(item.huruf, Number(item.bobot) >= 3 ? 'green' : 'gold'),
+      App.escape(item.bobot),
+    ]);
+
+    content.innerHTML = `
+      ${App.pageHead('IPK Mahasiswa', 'Rekap prestasi akademik berdasarkan nilai yang sudah masuk.')}
+      <section class="grid grid-3">
+        <div class="stat-card"><span>Total SKS</span><strong>${summary.total_sks}</strong></div>
+        <div class="stat-card"><span>IPK</span><strong>${summary.ipk}</strong></div>
+        <div class="stat-card"><span>Mata Kuliah</span><strong>${summary.mata_kuliah}</strong></div>
+      </section>
+      <div style="margin-top:16px">
+        ${App.table(['Mata Kuliah', 'SKS', 'TA', 'Nilai', 'Huruf', 'Bobot'], rows)}
+      </div>
+    `;
+    return;
+  }
+
+  const rows = data.rekap.map((item) => [
+    App.escape(item.nim),
+    App.escape(item.nama),
+    App.escape(item.prodi),
+    App.escape(item.total_sks),
+    `<strong>${App.escape(item.ipk)}</strong>`,
+  ]);
+
+  content.innerHTML = `
+    ${App.pageHead('Rekap IPK', 'Pantau IPK mahasiswa berdasarkan nilai mata kuliah.')}
+    <div class="toolbar">
+      <input id="searchIpk" class="search-box" placeholder="Cari mahasiswa...">
+    </div>
+    ${App.table(['NIM', 'Mahasiswa', 'Prodi', 'Total SKS', 'IPK'], rows)}
+  `;
+  App.bindSearch('#searchIpk', '.table-wrap table');
+};
