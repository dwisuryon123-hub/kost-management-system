/* ================================================================
   UI-12 — LAPORAN PENYEWA (UC-10 / FR-1.14)
   Data dihitung langsung dari Hunian + Penghuni + MasaSewa
   ================================================================ */

initOwnerLayout('laporan-penyewa', 'Laporan', 'Laporan Penyewa');

const nowYear = new Date().getFullYear();
document.getElementById('lp-dari').value = `${nowYear}-01-01`;
document.getElementById('lp-sampai').value = `${nowYear}-12-31`;

let lpPage = 1;
const LP_PER_PAGE = 10;
let lastPenyewaRows = [];

function getPenyewaReportRows() {
  return DB.hunian.map(h => {
    const p = getPenghuniById(h.phId);
    const latestLease = h.phId ? getLatestMasaSewa(h.phId) : null;
    return {
      nama: p ? p.nama : (h.nama || '—'),
      hp: p ? p.hp : '—',
      kamar: h.kamarNo,
      tglMasuk: h.tglMasuk,
      tglKeluar: h.tglKeluar || '',
      masaBerakhir: latestLease ? latestLease.berakhir : '',
      status: h.sts === 'Aktif' ? 'Aktif' : 'Sudah Keluar'
    };
  });
}

function onLpFilter() {
  lpPage = 1;
  renderLaporanPenyewa();
}

function goLpPage(p) {
  lpPage = p;
  renderLaporanPenyewa();
}

function renderLaporanPenyewa() {
  const statusFilter = document.getElementById('lp-status').value;
  const dari = document.getElementById('lp-dari').value;
  const sampai = document.getElementById('lp-sampai').value;

  const filtered = getPenyewaReportRows().filter(row => {
    if (statusFilter !== 'Semua' && row.status !== statusFilter) return false;
    if (dari && row.tglMasuk && row.tglMasuk < dari) return false;
    if (sampai && row.tglMasuk && row.tglMasuk > sampai) return false;
    return true;
  });

  lastPenyewaRows = filtered;

  document.getElementById('lp-print-period').textContent =
    `Status: ${statusFilter} | Rentang masuk: ${dari ? formatTanggal(dari) : 'Semua'} s.d. ${sampai ? formatTanggal(sampai) : 'Semua'}`;

  const total = filtered.length;
  const start = (lpPage - 1) * LP_PER_PAGE;
  const slice = filtered.slice(start, start + LP_PER_PAGE);

  const tbody = document.getElementById('lp-tbody');
  if (!slice.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Data tidak ditemukan.</td></tr>';
  } else {
    tbody.innerHTML = slice.map(r => `
      <tr>
        <td><strong>${escapeHTML(r.nama)}</strong></td>
        <td>${escapeHTML(r.hp)}</td>
        <td>${escapeHTML(r.kamar)}</td>
        <td>${escapeHTML(formatTanggal(r.tglMasuk))}</td>
        <td>${escapeHTML(r.tglKeluar ? formatTanggal(r.tglKeluar) : '-')}</td>
        <td>${escapeHTML(r.masaBerakhir ? formatTanggal(r.masaBerakhir) : '—')}</td>
        <td>${renderBadge(r.status)}</td>
      </tr>
    `).join('');
  }

  const aktifCount = filtered.filter(r => r.status === 'Aktif').length;
  const keluarCount = filtered.filter(r => r.status === 'Sudah Keluar').length;
  document.getElementById('lp-total').textContent =
    `Total penyewa: ${total} (${aktifCount} aktif, ${keluarCount} sudah keluar)`;

  renderPagination('lp-pagination', total, LP_PER_PAGE, lpPage, 'goLpPage');
}

function eksporPenyewaCSV() {
  exportCSV(
    'laporan-penyewa.csv',
    ['Nama', 'No. HP', 'Kamar', 'Tgl Masuk', 'Tgl Keluar', 'Masa Sewa Berakhir', 'Status'],
    lastPenyewaRows.map(r => [
      r.nama, r.hp, r.kamar,
      formatTanggal(r.tglMasuk),
      r.tglKeluar ? formatTanggal(r.tglKeluar) : '-',
      r.masaBerakhir ? formatTanggal(r.masaBerakhir) : '-',
      r.status
    ])
  );
}

initAppData().then(renderLaporanPenyewa);
