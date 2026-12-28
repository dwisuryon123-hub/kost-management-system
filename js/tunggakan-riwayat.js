/* ================================================================
   UI-10 — TUNGGAKAN DAN RIWAYAT PEMBAYARAN (UC-08 / FR-1.10, 1.11, 1.13)
   ================================================================ */

initOwnerLayout('tunggakan-riwayat', 'Keuangan', 'Tunggakan & Riwayat');

function switchTrTab(tab) {
  document.getElementById('tab-tunggakan').style.display = tab === 'tunggakan' ? 'block' : 'none';
  document.getElementById('tab-riwayat').style.display = tab === 'riwayat' ? 'block' : 'none';
  document.getElementById('btn-tab-tunggakan').classList.toggle('active', tab === 'tunggakan');
  document.getElementById('btn-tab-riwayat').classList.toggle('active', tab === 'riwayat');
}

function renderTunggakanRiwayat() {
  const query = document.getElementById('tr-search').value.trim().toLowerCase();

  // Tunggakan
  const tunggakan = DB.tagihan.filter(t => {
    if (t.sts === 'Lunas') return false;
    const p = getPenghuniById(t.phId);
    const h = getHunianAktifByPenghuni(t.phId);
    const kamarNo = h ? h.kamarNo : (p ? p.kamarNo : '');
    return !query || `${p ? p.nama : ''} ${kamarNo}`.toLowerCase().includes(query);
  });

  const tngBody = document.getElementById('tr-tunggakan-tbody');
  if (!tunggakan.length) {
    tngBody.innerHTML = `<tr><td colspan="8" class="empty-cell">${query ? 'Data tidak ditemukan.' : 'Tidak ada tunggakan saat ini.'}</td></tr>`;
  } else {
    tngBody.innerHTML = tunggakan.map(t => {
      const p = getPenghuniById(t.phId);
      const h = getHunianAktifByPenghuni(t.phId);
      const kamarNo = h ? h.kamarNo : (p ? p.kamarNo : '—');
      return `
        <tr>
          <td><strong>${escapeHTML(p ? p.nama : '—')}</strong></td>
          <td>${escapeHTML(kamarNo)}</td>
          <td>${escapeHTML(t.periode)}</td>
          <td class="num">${formatRupiah(t.nominal)}</td>
          <td class="num">${formatRupiah(t.bayar)}</td>
          <td class="num">${formatRupiah(getTagihanSisa(t))}</td>
          <td>${escapeHTML(formatTanggal(t.jt))}</td>
          <td>${renderBadge(t.sts)}</td>
        </tr>
      `;
    }).join('');
  }

  // Riwayat pembayaran
  const riwayat = DB.pembayaran
    .filter(pb => {
      const p = getPenghuniById(pb.phId);
      const h = getHunianAktifByPenghuni(pb.phId);
      const kamarNo = h ? h.kamarNo : (p ? p.kamarNo : '');
      return !query || `${p ? p.nama : ''} ${kamarNo}`.toLowerCase().includes(query);
    })
    .sort((a, b) => (b.tgl || '').localeCompare(a.tgl || '') || b.id - a.id);

  const riwBody = document.getElementById('tr-riwayat-tbody');
  if (!riwayat.length) {
    riwBody.innerHTML = `<tr><td colspan="7" class="empty-cell">${query ? 'Data tidak ditemukan.' : 'Belum ada riwayat pembayaran.'}</td></tr>`;
  } else {
    riwBody.innerHTML = riwayat.map(pb => {
      const p = getPenghuniById(pb.phId);
      const h = getHunianAktifByPenghuni(pb.phId);
      const t = DB.tagihan.find(x => x.id === pb.tgId);
      const kamarNo = h ? h.kamarNo : (p ? p.kamarNo : '—');
      return `
        <tr>
          <td>${escapeHTML(formatTanggal(pb.tgl))}</td>
          <td><strong>${escapeHTML(p ? p.nama : '—')}</strong></td>
          <td>${escapeHTML(kamarNo)}</td>
          <td>${escapeHTML(t ? t.periode : '—')}</td>
          <td>${escapeHTML(pb.metode)}</td>
          <td class="num">${formatRupiah(pb.jumlah)}</td>
          <td>${renderBadge(pb.sts)}</td>
        </tr>
      `;
    }).join('');
  }
}

initAppData().then(renderTunggakanRiwayat);
