/* ================================================================
   UI-14 — LAPORAN TUNGGAKAN (UC-12 / FR-1.16)
   ================================================================ */

initOwnerLayout('laporan-tunggakan', 'Laporan', 'Laporan Tunggakan');
populateBulanTahunSelect('lt-bulan', 'lt-tahun');

let lastTunggakanRows = [];

function renderLaporanTunggakan() {
  const bulanIdx = Number(document.getElementById('lt-bulan').value);
  const tahun = Number(document.getElementById('lt-tahun').value);
  const periodeLabel = getPeriodeLabel(bulanIdx, tahun);
  const today = todayISO();

  document.getElementById('lt-print-period').textContent = `Periode: ${periodeLabel}`;

  const unpaid = DB.tagihan
    .filter(t => t.sts !== 'Lunas' && matchesPeriodeText(t.periode, bulanIdx, tahun))
    .sort((a, b) => (a.jt || '').localeCompare(b.jt || ''));

  lastTunggakanRows = unpaid.map(t => {
    const p = getPenghuniById(t.phId);
    const h = getHunianAktifByPenghuni(t.phId);
    const sisa = getTagihanSisa(t);
    const lateDays = t.jt ? diffDays(today, t.jt) : 0;
    const terlambatText = lateDays > 0 ? `${lateDays} hari` : 'belum';
    const badgeClass = lateDays > 0 ? 'badge-red' : 'badge-gray';

    return {
      nama: p ? p.nama : '—',
      kamar: h ? h.kamarNo : (p ? p.kamarNo : '—'),
      periode: t.periode,
      nominal: Number(t.nominal || 0),
      bayar: Number(t.bayar || 0),
      sisa,
      jt: t.jt,
      terlambatText,
      badgeClass
    };
  });

  const tbody = document.getElementById('lt-tbody');
  if (!lastTunggakanRows.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">Tidak ada tunggakan pada periode ini.</td></tr>';
  } else {
    tbody.innerHTML = lastTunggakanRows.map(r => `
      <tr>
        <td><strong>${escapeHTML(r.nama)}</strong></td>
        <td>${escapeHTML(r.kamar)}</td>
        <td>${escapeHTML(r.periode)}</td>
        <td class="num">${formatRupiah(r.nominal)}</td>
        <td class="num">${formatRupiah(r.bayar)}</td>
        <td class="num">${formatRupiah(r.sisa)}</td>
        <td>${escapeHTML(formatTanggal(r.jt))}</td>
        <td><span class="badge ${r.badgeClass}">${escapeHTML(r.terlambatText)}</span></td>
      </tr>
    `).join('');
  }

  const totalTunggakan = lastTunggakanRows.reduce((sum, r) => sum + r.sisa, 0);
  document.getElementById('lt-total').textContent = formatRupiah(totalTunggakan);
}

function eksporTunggakanCSV() {
  const bulanIdx = Number(document.getElementById('lt-bulan').value);
  const tahun = Number(document.getElementById('lt-tahun').value);
  const label = getPeriodeLabel(bulanIdx, tahun).toLowerCase().replace(/\s+/g, '-');
  exportCSV(
    `laporan-tunggakan-${label}.csv`,
    ['Penghuni', 'Kamar', 'Periode', 'Nominal', 'Sudah Dibayar', 'Sisa', 'Jatuh Tempo', 'Terlambat'],
    lastTunggakanRows.map(r => [
      r.nama, r.kamar, r.periode, r.nominal, r.bayar, r.sisa, formatTanggal(r.jt), r.terlambatText
    ])
  );
}

initAppData().then(renderLaporanTunggakan);
