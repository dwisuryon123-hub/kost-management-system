/* ================================================================
   UI-13 — LAPORAN PEMBAYARAN (UC-11 / FR-1.15)
   ================================================================ */

initOwnerLayout('laporan-pembayaran', 'Laporan', 'Laporan Pembayaran');
populateBulanTahunSelect('lpb-bulan', 'lpb-tahun');

let lastPembayaranRows = [];

function renderLaporanPembayaran() {
  const bulanIdx = Number(document.getElementById('lpb-bulan').value);
  const tahun = Number(document.getElementById('lpb-tahun').value);
  const metode = document.getElementById('lpb-metode').value;
  const status = document.getElementById('lpb-status').value;
  const periodeLabel = getPeriodeLabel(bulanIdx, tahun);

  document.getElementById('lpb-print-period').textContent =
    `Periode: ${periodeLabel} | Metode: ${metode} | Status: ${status}`;

  const filtered = DB.pembayaran
    .filter(pb => {
      if (!matchesBulanTahun(pb.tgl, bulanIdx, tahun)) return false;
      if (metode !== 'Semua' && pb.metode !== metode) return false;
      if (status !== 'Semua' && pb.sts !== status) return false;
      return true;
    })
    .sort((a, b) => (a.tgl || '').localeCompare(b.tgl || ''));

  lastPembayaranRows = filtered.map(pb => {
    const p = getPenghuniById(pb.phId);
    const h = getHunianAktifByPenghuni(pb.phId);
    const t = DB.tagihan.find(x => x.id === pb.tgId);
    return {
      tgl: pb.tgl,
      nama: p ? p.nama : '—',
      kamar: h ? h.kamarNo : (p ? p.kamarNo : '—'),
      periode: t ? t.periode : '—',
      metode: pb.metode,
      jumlah: Number(pb.jumlah || 0),
      status: pb.sts
    };
  });

  const tbody = document.getElementById('lpb-tbody');
  if (!lastPembayaranRows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Belum ada transaksi pada periode ini.</td></tr>';
  } else {
    tbody.innerHTML = lastPembayaranRows.map(r => `
      <tr>
        <td>${escapeHTML(formatTanggal(r.tgl))}</td>
        <td><strong>${escapeHTML(r.nama)}</strong></td>
        <td>${escapeHTML(r.kamar)}</td>
        <td>${escapeHTML(r.periode)}</td>
        <td>${escapeHTML(r.metode)}</td>
        <td class="num">${formatRupiah(r.jumlah)}</td>
        <td>${renderBadge(r.status)}</td>
      </tr>
    `).join('');
  }

  const totalDiterima = lastPembayaranRows
    .filter(r => r.status === 'Diterima')
    .reduce((sum, r) => sum + r.jumlah, 0);

  document.getElementById('lpb-total').textContent = formatRupiah(totalDiterima);
}

function eksporPembayaranCSV() {
  const bulanIdx = Number(document.getElementById('lpb-bulan').value);
  const tahun = Number(document.getElementById('lpb-tahun').value);
  const label = getPeriodeLabel(bulanIdx, tahun).toLowerCase().replace(/\s+/g, '-');
  exportCSV(
    `laporan-pembayaran-${label}.csv`,
    ['Tgl Bayar', 'Penghuni', 'Kamar', 'Periode Tagihan', 'Metode', 'Jumlah', 'Status'],
    lastPembayaranRows.map(r => [
      formatTanggal(r.tgl), r.nama, r.kamar, r.periode, r.metode, r.jumlah, r.status
    ])
  );
}

initAppData().then(renderLaporanPembayaran);
