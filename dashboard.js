App.pages.dashboard = async function dashboardPage(content) {
  const data = await App.api('dashboard');

  const summaryCards = data.summary.map((item) => `
    <div class="stat-card">
      <span>${App.escape(item.label)}</span>
      <strong>${App.escape(item.value)}</strong>
    </div>
  `).join('');

  const schedule = data.jadwal.length
    ? data.jadwal.map((item) => `
      <div class="schedule-item">
        <strong>${App.escape(item.hari)}</strong>
        <div>
          <strong>${App.escape(item.kode)} - ${App.escape(item.mata_kuliah)}</strong>
          <div>${App.escape(item.kelas)} • ${App.escape(item.dosen)}</div>
        </div>
        <span>${App.time(item.jam_mulai)}-${App.time(item.jam_selesai)}</span>
      </div>
    `).join('')
    : '<div class="empty-state">Jadwal belum tersedia.</div>';

  const announcements = data.pengumuman.length
    ? data.pengumuman.map((item) => `
      <article class="card announcement">
        <h3>${App.escape(item.judul)}</h3>
        <p>${App.escape(item.isi)}</p>
        <p><small>${App.escape(item.pembuat || 'Akademik')} • ${App.datetime(item.created_at)}</small></p>
      </article>
    `).join('')
    : '<div class="empty-state">Belum ada pengumuman.</div>';

  content.innerHTML = `
    ${App.pageHead('Dashboard Akademik', `Selamat datang, ${App.user.nama}.`)}
    <section class="grid grid-4">${summaryCards}</section>
    <section class="grid grid-2" style="margin-top:16px">
      <div class="panel">
        <div class="toolbar"><h3>Jadwal Terdekat</h3></div>
        ${schedule}
      </div>
      <div>
        <div class="toolbar"><h3>Pengumuman Terbaru</h3></div>
        <div class="announcement-list">${announcements}</div>
      </div>
    </section>
  `;
};