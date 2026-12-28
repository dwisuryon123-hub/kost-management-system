/* ================================================================
   UI-11 — LAPORAN KEUANGAN DAN OKUPANSI (UC-09 / FR-1.12)
   ================================================================ */

initOwnerLayout('laporan-keuangan', 'Laporan', 'Laporan Keuangan');
populateBulanTahunSelect('lk-bulan', 'lk-tahun');

let lastKeuanganData = null;

function renderLaporanKeuangan() {
  const bulanIdx = Number(document.getElementById('lk-bulan').value);
  const tahun = Number(document.getElementById('lk-tahun').value);
  const periodeLabel = getPeriodeLabel(bulanIdx, tahun);

  const totalKamar = DB.kamar.length;
  const terisi = DB.kamar.filter(k => k.sts === 'Terisi').length;
  const okupansi = totalKamar ? Math.round((terisi / totalKamar) * 100) : 0;

  // Tagihan periode yang dipilih
  const billsInPeriod = DB.tagihan.filter(t => matchesPeriodeText(t.periode, bulanIdx, tahun));
  const totalTagihan = billsInPeriod.reduce((sum, t) => sum + Number(t.nominal || 0), 0);
  const totalTunggakan = billsInPeriod
    .filter(t => t.sts !== 'Lunas')
    .reduce((sum, t) => sum + getTagihanSisa(t), 0);

  // Pembayaran diterima pada bulan & tahun yang dipilih
  const paidInPeriod = DB.pembayaran.filter(
    pb => pb.sts === 'Diterima' && matchesBulanTahun(pb.tgl, bulanIdx, tahun)
  );
  const totalTransfer = paidInPeriod
    .filter(pb => pb.metode === 'Transfer')
    .reduce((sum, pb) => sum + Number(pb.jumlah || 0), 0);
  const totalTunai = paidInPeriod
    .filter(pb => pb.metode === 'Tunai')
    .reduce((sum, pb) => sum + Number(pb.jumlah || 0), 0);
  const totalMasuk = totalTransfer + totalTunai;

  lastKeuanganData = {
    periodeLabel, totalKamar, terisi, okupansi,
    totalTagihan, totalTransfer, totalTunai, totalMasuk, totalTunggakan,
    trxCount: paidInPeriod.length
  };

  document.getElementById('lk-print-period').textContent = `Periode: ${periodeLabel}`;
  document.getElementById('lk-rincian-header').textContent = `Rincian periode ${periodeLabel}`;

  document.getElementById('lk-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Kamar terisi</div>
      <div class="stat-value">${terisi} dari ${totalKamar}</div>
      <div class="stat-sub">okupansi ${okupansi}%</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Pembayaran masuk</div>
      <div class="stat-value">${formatRupiah(totalMasuk)}</div>
      <div class="stat-sub">${paidInPeriod.length ? `${paidInPeriod.length} transaksi diterima` : 'belum ada transaksi'}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Sisa tunggakan</div>
      <div class="stat-value">${formatRupiah(totalTunggakan)}</div>
      <div class="stat-sub">periode ${escapeHTML(periodeLabel)}</div>
    </div>
  `;

  document.getElementById('lk-tbody').innerHTML = `
    <tr>
      <td>Total tagihan diterbitkan</td>
      <td class="num">${formatRupiah(totalTagihan)}</td>
    </tr>
    <tr>
      <td>Pembayaran transfer diterima</td>
      <td class="num">${formatRupiah(totalTransfer)}</td>
    </tr>
    <tr>
      <td>Pembayaran tunai diterima</td>
      <td class="num">${formatRupiah(totalTunai)}</td>
    </tr>
    <tr>
      <td><strong>Total pembayaran diterima</strong></td>
      <td class="num"><strong>${formatRupiah(totalMasuk)}</strong></td>
    </tr>
    <tr>
      <td><strong>Sisa tunggakan</strong></td>
      <td class="num"><strong>${formatRupiah(totalTunggakan)}</strong></td>
    </tr>
    ${(!billsInPeriod.length && !paidInPeriod.length) ? '<tr><td colspan="2" class="empty-cell">Belum ada transaksi pada periode ini.</td></tr>' : ''}
  `;
}

function eksporKeuanganCSV() {
  if (!lastKeuanganData) return;
  const d = lastKeuanganData;
  exportCSV(
    `laporan-keuangan-${d.periodeLabel.toLowerCase().replace(/\s+/g, '-')}.csv`,
    ['Keterangan', 'Jumlah'],
    [
      ['Periode', d.periodeLabel],
      ['Kamar terisi', `${d.terisi} dari ${d.totalKamar} (${d.okupansi}%)`],
      ['Total tagihan diterbitkan', d.totalTagihan],
      ['Pembayaran transfer diterima', d.totalTransfer],
      ['Pembayaran tunai diterima', d.totalTunai],
      ['Total pembayaran diterima', d.totalMasuk],
      ['Sisa tunggakan', d.totalTunggakan]
    ]
  );
}

initAppData().then(renderLaporanKeuangan);
