/* ================================================================
   UI-02 — DASHBOARD PEMILIK (UC-08)
   ================================================================ */

initOwnerLayout('dashboard', 'Beranda', 'Dashboard');

function renderDashboard() {
  const now = new Date();
  const bulanIdx = now.getMonth();
  const tahun = now.getFullYear();
  const today = todayISO();

  document.getElementById('dashboard-subtitle').textContent =
    `Ringkasan kost per ${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`;

  const totalKamar = DB.kamar.length;
  const kamarTerisi = DB.kamar.filter(k => k.sts === 'Terisi').length;
  const kamarKosong = totalKamar - kamarTerisi;
  const pendingCount = getPendingKonfirmasiCount();

  const pemasukanBulanIni = DB.pembayaran
    .filter(pb => pb.sts === 'Diterima' && matchesBulanTahun(pb.tgl, bulanIdx, tahun))
    .reduce((sum, pb) => sum + Number(pb.jumlah || 0), 0);

  const unpaid = DB.tagihan.filter(t => t.sts !== 'Lunas');
  const totalTunggakan = unpaid.reduce((sum, t) => sum + getTagihanSisa(t), 0);

  document.getElementById('dashboard-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Kamar terisi</div>
      <div class="stat-value">${kamarTerisi} / ${totalKamar}</div>
      <div class="stat-sub">${kamarKosong} kamar kosong (maks. ${MAX_KAMAR})</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Menunggu konfirmasi</div>
      <div class="stat-value">${pendingCount}</div>
      <div class="stat-sub">pembayaran transfer</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Pemasukan ${escapeHTML(BULAN_SINGKAT[bulanIdx])} ${tahun}</div>
      <div class="stat-value">${formatRupiah(pemasukanBulanIni)}</div>
      <div class="stat-sub">sudah diterima</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total tunggakan</div>
      <div class="stat-value">${formatRupiah(totalTunggakan)}</div>
      <div class="stat-sub">${unpaid.length} tagihan</div>
    </div>
  `;

  // Filter hanya tagihan belum lunas, kurang bayar, ditolak, atau mendekati jatuh tempo
  const reminders = unpaid
    .slice()
    .sort((a, b) => (a.jt || '').localeCompare(b.jt || ''));

  const tbody = document.getElementById('dashboard-reminders');
  if (!reminders.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Belum ada tunggakan atau tagihan yang mendekati jatuh tempo.</td></tr>';
    return;
  }

  tbody.innerHTML = reminders.map(t => {
    const ph = getPenghuniById(t.phId);
    const hunian = getHunianAktifByPenghuni(t.phId);
    const kamarNo = hunian ? hunian.kamarNo : (ph ? ph.kamarNo : '—');
    const sisa = getTagihanSisa(t);
    const lateDays = t.jt ? diffDays(today, t.jt) : 0;

    let statusText = t.sts;
    let statusClass = 'badge-gray';
    if (t.sts === 'Menunggu Konfirmasi') {
      statusText = 'Menunggu Konfirmasi';
      statusClass = 'badge-blue';
    } else if (lateDays > 0) {
      statusText = `Terlambat ${lateDays} hari`;
      statusClass = 'badge-red';
    } else if (lateDays >= -7) {
      statusText = lateDays === 0 ? 'Jatuh tempo hari ini' : `Jatuh tempo ${Math.abs(lateDays)} hari lagi`;
      statusClass = 'badge-yellow';
    } else if (t.sts === 'Kurang Bayar') {
      statusText = 'Kurang Bayar';
      statusClass = 'badge-yellow';
    } else if (t.sts === 'Belum Lunas' || t.sts === 'Ditolak') {
      statusClass = 'badge-red';
    }

    return `
      <tr>
        <td><strong>${escapeHTML(ph ? ph.nama : '—')}</strong></td>
        <td>${escapeHTML(kamarNo)}</td>
        <td>${escapeHTML(t.periode)}</td>
        <td class="num">${formatRupiah(sisa)}</td>
        <td>${escapeHTML(formatTanggal(t.jt))}</td>
        <td><span class="badge ${statusClass}">${escapeHTML(statusText)}</span></td>
      </tr>
    `;
  }).join('');
}

initAppData().then(renderDashboard);
