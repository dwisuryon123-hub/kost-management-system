/* ================================================================
   SIM KOST-KOSTAN — SHARED OWNER LAYOUT (Sidebar & Topbar)
   Otomatis merender navigasi sidebar & topbar di semua halaman pemilik
   ================================================================ */

const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>`,
  bed: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>`,
  swap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3l4 4-4 4"/><path d="M20 7H4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h16"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  fileText: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>`,
  checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  banknote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>`,
  barChart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  creditCard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>`,
  alertTriangle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>`
};

const NAV_GROUPS = [
  {
    title: 'Utama',
    items: [
      { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'home' }
    ]
  },
  {
    title: 'Data Induk',
    items: [
      { id: 'data-kamar', label: 'Data Kamar', href: 'data-kamar.html', icon: 'bed' },
      { id: 'data-penghuni', label: 'Data Penghuni', href: 'data-penghuni.html', icon: 'user' },
      { id: 'masuk-keluar', label: 'Masuk dan Keluar', href: 'masuk-keluar.html', icon: 'swap' },
      { id: 'masa-sewa', label: 'Masa Sewa', href: 'masa-sewa.html', icon: 'calendar' }
    ]
  },
  {
    title: 'Keuangan',
    items: [
      { id: 'buat-tagihan', label: 'Buat Tagihan', href: 'buat-tagihan.html', icon: 'fileText' },
      { id: 'konfirmasi-transfer', label: 'Konfirmasi Transfer', href: 'konfirmasi-transfer.html', icon: 'checkCircle', hasBadge: true },
      { id: 'pembayaran-tunai', label: 'Pembayaran Tunai', href: 'pembayaran-tunai.html', icon: 'banknote' },
      { id: 'tunggakan-riwayat', label: 'Tunggakan & Riwayat', href: 'tunggakan-riwayat.html', icon: 'clock' }
    ]
  },
  {
    title: 'Laporan',
    items: [
      { id: 'laporan-keuangan', label: 'Laporan Keuangan', href: 'laporan-keuangan.html', icon: 'barChart' },
      { id: 'laporan-penyewa', label: 'Laporan Penyewa', href: 'laporan-penyewa.html', icon: 'users' },
      { id: 'laporan-pembayaran', label: 'Laporan Pembayaran', href: 'laporan-pembayaran.html', icon: 'creditCard' },
      { id: 'laporan-tunggakan', label: 'Laporan Tunggakan', href: 'laporan-tunggakan.html', icon: 'alertTriangle' }
    ]
  }
];

function initOwnerLayout(activeId, sectionLabel, pageLabel) {
  const sidebarEl = document.getElementById('sidebar-container');
  const topbarEl = document.getElementById('topbar-container');
  const pending = getPendingKonfirmasiCount();

  if (sidebarEl) {
    const groupsHTML = NAV_GROUPS.map(g => {
      const itemsHTML = g.items.map(item => `
        <a href="${item.href}" class="nav-item ${item.id === activeId ? 'active' : ''}">
          <span class="nav-icon">${ICONS[item.icon]}</span>
          <span>${item.label}</span>
          ${item.hasBadge ? `<span class="nav-badge" id="sidebar-pending-badge" style="display:${pending ? 'inline-flex' : 'none'}">${pending}</span>` : ''}
        </a>
      `).join('');
      return `<div class="sidebar-section">${g.title}</div>${itemsHTML}`;
    }).join('');

    sidebarEl.innerHTML = `
      <div class="sidebar-overlay" id="sidebar-overlay" onclick="toggleSidebar(false)"></div>
      <aside class="sidebar" id="app-sidebar">
        <div class="sidebar-brand">
          <div class="brand-logo brand-logo-sm">K</div>
          <span>SIM Kost-Kostan</span>
        </div>
        <nav class="sidebar-nav">${groupsHTML}</nav>
        <div class="sidebar-user">
          <div class="user-avatar">PK</div>
          <div class="user-info">
            <span class="user-name">Pemilik Kost</span>
            <a href="../index.html" class="user-role">Ganti peran</a>
          </div>
        </div>
      </aside>
    `;
  }

  if (topbarEl) {
    topbarEl.innerHTML = `
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="menu-toggle" aria-label="Buka menu" onclick="toggleSidebar(true)">
            ${ICONS.menu}
          </button>
          <div class="breadcrumb">${escapeHTML(sectionLabel)} / <strong>${escapeHTML(pageLabel)}</strong></div>
        </div>
        <div class="topbar-right">
          <span class="db-status" id="db-status-pill" title="Status koneksi database">Memuat...</span>
          <a href="konfirmasi-transfer.html" class="notif-link" title="Konfirmasi pembayaran transfer">
            ${ICONS.bell}
            <span class="notif-dot" id="topbar-pending-badge" style="display:${pending ? 'inline-flex' : 'none'}">${pending}</span>
          </a>
          <span>${escapeHTML(formatTanggalLengkap())}</span>
        </div>
      </header>
    `;
  }

  updateDbStatusUI();
}

function updateDbStatusUI() {
  const pill = document.getElementById('db-status-pill');
  if (!pill) return;
  if (DB_CONNECTED) {
    pill.textContent = 'MySQL Terhubung';
    pill.className = 'db-status connected';
    pill.title = 'Data tersimpan langsung di database MySQL (sim_kost).';
  } else {
    pill.textContent = 'Mode Offline';
    pill.className = 'db-status offline';
    pill.title = DB_ERROR || 'Memakai penyimpanan browser (localStorage).';
  }
}

function updatePendingBadges() {
  const pending = getPendingKonfirmasiCount();
  ['sidebar-pending-badge', 'topbar-pending-badge'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = pending;
      el.style.display = pending ? 'inline-flex' : 'none';
    }
  });
}

function toggleSidebar(open) {
  const sb = document.getElementById('app-sidebar');
  const ov = document.getElementById('sidebar-overlay');
  if (sb) sb.classList.toggle('open', open);
  if (ov) ov.classList.toggle('open', open);
}
