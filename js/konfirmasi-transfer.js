/* ================================================================
   UI-08 — KONFIRMASI PEMBAYARAN TRANSFER (UC-06 / FR-1.8)
   ================================================================ */

initOwnerLayout('konfirmasi-transfer', 'Keuangan', 'Konfirmasi Transfer');

let selectedPembayaranId = null;

function renderKonfirmasiPage() {
  const pendingList = DB.pembayaran.filter(pb => pb.sts === 'Menunggu');
  document.getElementById('kf-pending-header').textContent = `Menunggu konfirmasi (${pendingList.length})`;

  const tbody = document.getElementById('kf-pending-tbody');
  if (!pendingList.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Tidak ada pembayaran transfer yang menunggu konfirmasi.</td></tr>';
  } else {
    tbody.innerHTML = pendingList.map(pb => {
      const p = getPenghuniById(pb.phId);
      const hunian = getHunianAktifByPenghuni(pb.phId);
      const t = DB.tagihan.find(x => x.id === pb.tgId);
      const kamarNo = hunian ? hunian.kamarNo : (p ? p.kamarNo : '—');
      return `
        <tr>
          <td><strong>${escapeHTML(p ? p.nama : '—')}</strong></td>
          <td>${escapeHTML(kamarNo)}</td>
          <td>${escapeHTML(t ? t.periode : '—')}</td>
          <td class="num">${formatRupiah(t ? t.nominal : pb.jumlah)}</td>
          <td>${escapeHTML(formatTanggal(pb.tgl))}</td>
          <td><button type="button" class="btn btn-outline btn-sm" onclick="periksaPembayaran(${pb.id})">Periksa</button></td>
        </tr>
      `;
    }).join('');
  }

  updatePendingBadges();
}

function periksaPembayaran(pbId) {
  const pb = DB.pembayaran.find(x => x.id === pbId);
  if (!pb) return;
  const p = getPenghuniById(pb.phId);
  const hunian = getHunianAktifByPenghuni(pb.phId);
  const t = DB.tagihan.find(x => x.id === pb.tgId);
  const kamarNo = hunian ? hunian.kamarNo : (p ? p.kamarNo : '—');

  selectedPembayaranId = pbId;
  document.getElementById('kf-detail-header').textContent =
    `Detail pembayaran - ${p ? p.nama : '—'} (Kamar ${kamarNo})`;

  const proofBox = document.getElementById('kf-proof-box');
  if (pb.buktiUrl || pb.buktiData) {
    const imgSrc = pb.buktiUrl || pb.buktiData;
    const isPdf = (pb.bukti || '').toLowerCase().endsWith('.pdf');
    if (isPdf && pb.buktiUrl) {
      proofBox.innerHTML = `
        <a href="${escapeHTML(pb.buktiUrl)}" target="_blank" class="btn btn-outline btn-sm">Buka File PDF Bukti Transfer</a>
        <span class="proof-filename">${escapeHTML(pb.bukti || 'bukti_transfer.pdf')}</span>
      `;
    } else {
      proofBox.innerHTML = `
        <img src="${escapeHTML(imgSrc)}" alt="Bukti transfer ${escapeHTML(p ? p.nama : '')}" />
        <span class="proof-filename">${escapeHTML(pb.bukti || 'bukti_transfer.jpg')}</span>
      `;
    }
  } else {
    proofBox.innerHTML = `
      <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#9ca3af" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
      <span class="proof-filename">${escapeHTML(pb.bukti || 'Tidak ada file pratinjau')}</span>
      <span style="font-size: 0.78rem; color: var(--g500);">Nominal yang diajukan: <strong>${formatRupiah(pb.jumlah)}</strong></span>
    `;
  }

  document.querySelector('input[name="kf-status"][value="Diterima"]').checked = true;
  const sisa = t ? getTagihanSisa(t) : pb.jumlah;
  document.getElementById('kf-nominal').value = pb.jumlah || sisa;
  document.getElementById('kf-alasan').value = '';
  document.getElementById('kf-error').style.display = 'none';
  onKfStatusChange();

  const card = document.getElementById('kf-detail-card');
  card.style.display = 'block';
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function onKfStatusChange() {
  const status = document.querySelector('input[name="kf-status"]:checked').value;
  document.getElementById('kf-alasan-wrap').style.display = status === 'Ditolak' ? 'block' : 'none';
  document.getElementById('kf-nominal-wrap').style.display = status === 'Ditolak' ? 'none' : 'block';
}

function closeKfDetail() {
  selectedPembayaranId = null;
  document.getElementById('kf-detail-card').style.display = 'none';
}

async function saveKonfirmasi() {
  if (!selectedPembayaranId) return;
  const pb = DB.pembayaran.find(x => x.id === selectedPembayaranId);
  const t = pb ? DB.tagihan.find(x => x.id === pb.tgId) : null;
  const status = document.querySelector('input[name="kf-status"]:checked').value;
  const nominalInput = Number(document.getElementById('kf-nominal').value);
  const alasan = document.getElementById('kf-alasan').value.trim();
  const errEl = document.getElementById('kf-error');

  if (status === 'Ditolak' && !alasan) {
    errEl.textContent = 'Alasan penolakan wajib diisi bila pembayaran ditolak.';
    errEl.style.display = 'block';
    return;
  }

  if (status !== 'Ditolak') {
    const sisa = t ? getTagihanSisa(t) : nominalInput;
    if (!nominalInput || nominalInput <= 0 || nominalInput > sisa) {
      errEl.textContent = `Nominal diterima harus antara Rp 1 dan ${formatRupiah(sisa)}.`;
      errEl.style.display = 'block';
      return;
    }
  }

  if (DB_CONNECTED) {
    const res = await apiSend('pembayaran.php', 'PUT', {
      id: selectedPembayaranId,
      status,
      jumlah: nominalInput,
      alasan
    });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    errEl.style.display = 'none';
    closeKfDetail();
    renderKonfirmasiPage();
    showToast('Status konfirmasi pembayaran berhasil diperbarui.');
    return;
  }

  errEl.style.display = 'none';
  if (status === 'Ditolak') {
    pb.sts = 'Ditolak';
    pb.alasan = alasan;
    if (t) t.sts = 'Ditolak';
  } else {
    pb.sts = 'Diterima';
    pb.jumlah = nominalInput;
    if (t) {
      t.bayar = Number(t.bayar || 0) + nominalInput;
      t.sts = t.bayar >= t.nominal ? 'Lunas' : 'Kurang Bayar';
    }
  }

  saveDB();
  closeKfDetail();
  renderKonfirmasiPage();
  showToast('Status konfirmasi pembayaran berhasil diperbarui.');
}

initAppData().then(renderKonfirmasiPage);
