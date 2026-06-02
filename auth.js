(function () {
  const titles = {
    dashboard: ['Dashboard', 'Ringkasan akademik hari ini'],
    mahasiswa: ['Mahasiswa', 'Data induk mahasiswa'],
    dosen: ['Dosen', 'Data dosen dan pengampu'],
    kuliah: ['Mata Kuliah', 'Kurikulum dan beban SKS'],
    kelas: ['Kelas', 'Kelas perkuliahan aktif'],
    jadwal: ['Jadwal', 'Agenda perkuliahan mingguan'],
    pengumuman: ['Pengumuman', 'Informasi akademik kampus'],
    ipk: ['IPK', 'Rekap indeks prestasi'],
    profil: ['Profil', 'Identitas akun akademik'],
    materi: ['Materi', 'Bahan ajar per kelas'],
    tugas: ['Tugas', 'Penugasan perkuliahan'],
    upload_tugas: ['Upload Tugas', 'Pengumpulan tugas mahasiswa'],
    nilai: ['Nilai', 'Input dan rekap nilai'],
  };

  const App = {
    apiBase: 'api.php',
    pages: {},
    user: null,

    async init() {
      await this.loadIncludes();
      this.bindGlobalEvents();

      try {
        const session = await this.api('session', { silent: true });
        if (session.user) {
          this.showApp(session.user);
        } else {
          this.showLogin();
        }
      } catch (error) {
        this.showLogin();
      }
    },

    async loadIncludes() {
      const includes = [
        ['sidebar', 'includes/sidebar.html'],
        ['navbar', 'includes/navbar.html'],
        ['footer', 'includes/footer.html'],
      ];

      await Promise.all(includes.map(async ([id, path]) => {
        const target = document.getElementById(id);
        if (!target) return;
        const response = await fetch(path);
        target.innerHTML = await response.text();
      }));
    },

    bindGlobalEvents() {
      const loginForm = document.getElementById('loginForm');
      loginForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submit = loginForm.querySelector('button[type="submit"]');
        submit.disabled = true;
        submit.textContent = 'Memproses...';

        try {
          const payload = await this.api('login', {
            method: 'POST',
            data: this.formData(loginForm),
          });
          this.toast('Login berhasil.', 'success');
          this.showApp(payload.user);
        } catch (error) {
          this.toast(error.message, 'error');
        } finally {
          submit.disabled = false;
          submit.innerHTML = '<span class="btn-icon">↪</span>Masuk';
        }
      });

      document.getElementById('sidebar')?.addEventListener('click', (event) => {
        const button = event.target.closest('[data-page]');
        if (!button) return;
        location.hash = button.dataset.page;
        document.body.classList.remove('sidebar-open');
      });

      document.getElementById('logoutBtn')?.addEventListener('click', async () => {
        await this.api('logout', { method: 'POST', data: {} });
        sessionStorage.clear();
        this.user = null;
        location.hash = '';
        this.showLogin();
      });

      document.getElementById('sidebarToggle')?.addEventListener('click', () => {
        document.body.classList.toggle('sidebar-open');
      });

      window.addEventListener('hashchange', () => this.route());
    },

    async api(action, options = {}) {
      const method = options.method || 'GET';
      let url = `${this.apiBase}?action=${encodeURIComponent(action)}`;
      const init = { method };

      if (method === 'GET' && options.data) {
        url += `&${new URLSearchParams(options.data).toString()}`;
      } else if (options.formData) {
        init.body = options.formData;
      } else if (method !== 'GET') {
        init.headers = { 'Content-Type': 'application/json' };
        init.body = JSON.stringify(options.data || {});
      }

      const response = await fetch(url, init);
      const text = await response.text();
      let payload;

       try {
        payload = JSON.parse(text);
      } catch (error) {
        const contentType = response.headers.get('content-type') || '';
        const looksLikePhpOrHtml = text.includes('<?php') || text.trim().startsWith('<') || contentType.includes('text/html');
        if (looksLikePhpOrHtml) {
          throw new Error('API PHP belum berjalan. Buka lewat XAMPP/Laragon/PHP server, bukan Live Server port 5500.');
        }
        throw new Error('Respons server tidak valid.');
      }


      return payload;
    },

    showLogin() {
      document.getElementById('loginPage')?.classList.remove('hidden');
      document.getElementById('appShell')?.classList.add('hidden');
    },

    showApp(user) {
      this.user = user;
      document.getElementById('loginPage')?.classList.add('hidden');
      document.getElementById('appShell')?.classList.remove('hidden');
      this.applyUserChrome();
      this.route();
    },

    applyUserChrome() {
      const role = this.user?.role || '';
      document.getElementById('userName').textContent = this.user?.nama || 'User';
      document.getElementById('userRole').textContent = role;
      document.getElementById('userInitial').textContent = (this.user?.nama || 'U').charAt(0).toUpperCase();

      document.querySelectorAll('[data-roles]').forEach((item) => {
        const roles = item.dataset.roles.split(',');
        item.classList.toggle('hidden', !roles.includes(role));
      });
    },

    can(roles) {
      if (!this.user) return false;
      return Array.isArray(roles) ? roles.includes(this.user.role) : roles.split(',').includes(this.user.role);
    },

    async route() {
      if (!this.user) return;

      let page = (location.hash || '#dashboard').replace('#', '');
      const button = document.querySelector(`[data-page="${page}"]`);
      if (!button || button.classList.contains('hidden') || !this.pages[page]) {
        page = 'dashboard';
        location.hash = page;
      }

      const [title, eyebrow] = titles[page] || titles.dashboard;
      document.getElementById('pageTitle').textContent = title;
      document.getElementById('pageEyebrow').textContent = eyebrow;
      document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.page === page));

      const content = document.getElementById('pageContent');
      content.innerHTML = '<div class="empty-state">Memuat data...</div>';

      try {
        await this.pages[page](content);
      } catch (error) {
        content.innerHTML = `<div class="empty-state">${this.escape(error.message)}</div>`;
      }
    },

    pageHead(title, description, actionHtml = '') {
      return `
        <div class="page-head">
          <div>
            <h2>${this.escape(title)}</h2>
            <p>${this.escape(description)}</p>
          </div>
          <div>${actionHtml}</div>
        </div>
      `;
    },

    table(headers, rows) {
      if (!rows.length) {
        return '<div class="empty-state">Belum ada data.</div>';
      }

      return `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>${headers.map((header) => `<th>${this.escape(header)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    },

    formData(form) {
      return Object.fromEntries(new FormData(form).entries());
    },

    selectOptions(items, selected = '', valueKey = 'id', labelKey = 'label') {
      return items.map((item) => {
        const value = String(item[valueKey]);
        const isSelected = String(selected) === value ? 'selected' : '';
        return `<option value="${this.escape(value)}" ${isSelected}>${this.escape(item[labelKey])}</option>`;
      }).join('');
    },

    bindSearch(inputSelector, tableSelector) {
      const input = document.querySelector(inputSelector);
      const table = document.querySelector(tableSelector);
      if (!input || !table) return;

      input.addEventListener('input', () => {
        const keyword = input.value.toLowerCase();
        table.querySelectorAll('tbody tr').forEach((row) => {
          row.style.display = row.textContent.toLowerCase().includes(keyword) ? '' : 'none';
        });
      });
    },

    escape(value) {
      return String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      }[char]));
    },

    date(value) {
      if (!value) return '-';
      return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value));
    },

    datetime(value) {
      if (!value) return '-';
      return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
    },

    time(value) {
      return value ? String(value).slice(0, 5) : '-';
    },

    badge(label, color = '') {
      return `<span class="badge ${color}">${this.escape(label || '-')}</span>`;
    },

    toast(message, type = '') {
      const stack = document.getElementById('toastStack');
      const item = document.createElement('div');
      item.className = `toast ${type}`;
      item.textContent = message;
      stack.appendChild(item);
      setTimeout(() => item.remove(), 3200);
    },
  };

  window.App = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
})();