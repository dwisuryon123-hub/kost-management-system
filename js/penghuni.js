/* ================================================================
   UI-15 & UI-16 — HALAMAN PENGHUNI KOST
   (View Kamar & Tagihan + Unggah Bukti Pembayaran)
   ================================================================ */

let activePenghuniId = null;
let selectedFileData = null;
let selectedFileObj = null;

function resolvePenghuniId() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get('id');
  if (fromUrl) return Number(fromUrl);
  const fromSession = sessionStorage.getItem('sim_kost_active_ph');
  return fromSession ? Number(fromSession) : null;
}

function initPenghuniPage() {
  activePenghuniId = resolvePenghuniId();
  const penghuni = activePenghuniId ? getPenghuniById(activePenghuniId) : null;
  const hunian = activePenghuniId ? getHunianAktifByPenghuni(activePenghuniId) : null;

  if (!penghuni || !hunian) {
    document.getElementById('tab-info').style.display = 'none';
    document.getElementById('tab-upload').style.display = 'none';
    document.getElementById('ph-empty-state').style.display = 'block';
    document.getElementById('ph-nama').textContent = 'Tidak Ditemukan';
    document.getElementById('ph-kamar-label').textContent = 'Kamar —';
    return;
  }

  document.getElementById('ph-empty-state').style.display = 'none';
  document.getElementById('ph-nama').textContent = penghuni.nama;
  document.getElementById('ph-kamar-label').textContent = `Kamar ${hunian.kamarNo}`;

  const kamar = getKamarByNo(hunian.kamarNo);
  document.getElementById('ph-room-no').textContent = hunian.kamarNo;
  document.getElementById('ph-room-fas').textContent = kamar ? kamar.fas : '—';
  document.getElementById('ph-room-price').textContent = kamar ? `${formatRupiah(kamar.hrg)} / bulan` : '—';

  const latestLease = getLatestMasaSewa(penghuni.id);
  document.getElementById('ph-lease-period').textContent = latestLease
    ? `${formatTanggal(latestLease.mulai)} - ${formatTanggal(latestLease.berakhir)}`
    : 'Belum diatur';

  // Tagihan aktif milik penghuni ini saja (NFR-05)
  const unpaidBills = DB.tagihan
    .filter(t => t.phId === penghuni.id && t.sts !== 'Lunas')
    .sort((a, b) => (a.jt || '').localeCompare(b.jt || ''));

  const rejectNote = document.getElementById('ph-reject-note');
  const uploadBtn = document.getElementById('ph-btn-upload');

  if (unpaidBills.length) {
    const activeBill = unpaidBills[0];
    const sisa = getTagihanSisa(activeBill);

    document.getElementById('ph-bill-period').textContent = `Tagihan ${activeBill.periode}`;
    document.getElementById('ph-bill-amount').textContent = formatRupiah(sisa);
    document.getElementById('ph-bill-sub').textContent = activeBill.bayar > 0
      ? `sisa kekurangan dari ${formatRupiah(activeBill.nominal)}`
      : `total tagihan ${formatRupiah(activeBill.nominal)}`;
    document.getElementById('ph-bill-due').textContent = formatTanggal(activeBill.jt);
    document.getElementById('ph-bill-status').innerHTML = renderBadge(activeBill.sts);

    const lastRejected = DB.pembayaran
      .filter(pb => pb.tgId === activeBill.id && pb.sts === 'Ditolak')
      .sort((a, b) => (b.id || 0) - (a.id || 0))[0];

    if (activeBill.sts === 'Ditolak' && lastRejected && lastRejected.alasan) {
      rejectNote.innerHTML = `<strong>Bukti sebelumnya ditolak:</strong> ${escapeHTML(lastRejected.alasan)}. Silakan unggah ulang bukti yang valid.`;
      rejectNote.style.display = 'block';
    } else {
      rejectNote.style.display = 'none';
    }

    uploadBtn.style.display = activeBill.sts === 'Menunggu Konfirmasi' ? 'none' : 'inline-flex';
  } else {
    document.getElementById('ph-bill-period').textContent = 'Tagihan';
    document.getElementById('ph-bill-amount').textContent = 'Rp 0';
    document.getElementById('ph-bill-sub').textContent = 'Semua tagihan sudah lunas atau belum ada tagihan baru.';
    document.getElementById('ph-bill-due').textContent = '—';
    document.getElementById('ph-bill-status').innerHTML = renderBadge('Lunas');
    rejectNote.style.display = 'none';
    uploadBtn.style.display = 'none';
  }

  // Riwayat pembayaran milik sendiri (FR-2.4)
  const history = DB.pembayaran
    .filter(pb => pb.phId === penghuni.id)
    .sort((a, b) => (b.tgl || '').localeCompare(a.tgl || '') || b.id - a.id);

  const histEl = document.getElementById('ph-history-list');
  if (!history.length) {
    histEl.innerHTML = '<p style="font-size: 0.84rem; color: var(--g500); text-align: center; padding: 12px 0;">Belum ada riwayat pembayaran.</p>';
  } else {
    histEl.innerHTML = history.map(pb => `
      <div class="history-row">
        <div>
          <strong>${escapeHTML(formatTanggal(pb.tgl))}</strong>
          <span style="color: var(--g500);"> · ${escapeHTML(pb.metode)}</span>
          <div style="margin-top: 3px;">${renderBadge(pb.sts)}</div>
        </div>
        <strong style="font-variant-numeric: tabular-nums;">${formatRupiah(pb.jumlah)}</strong>
      </div>
    `).join('');
  }

  // Dropdown tagihan untuk form unggah bukti (UC-14)
  const uploadable = unpaidBills.filter(t => t.sts !== 'Menunggu Konfirmasi');
  const billSel = document.getElementById('ph-upload-bill');
  const submitBtn = document.getElementById('ph-btn-submit-proof');
  const amountInput = document.getElementById('ph-upload-amount');

  if (!uploadable.length) {
    billSel.innerHTML = '<option value="">Tidak ada tagihan yang perlu dibayar</option>';
    amountInput.value = '';
    amountInput.disabled = true;
    submitBtn.disabled = true;
  } else {
    billSel.innerHTML = uploadable.map(t => {
      const sisa = getTagihanSisa(t);
      return `<option value="${t.id}" data-sisa="${sisa}">${escapeHTML(t.periode)} - sisa ${formatRupiah(sisa)}</option>`;
    }).join('');
    amountInput.disabled = false;
    submitBtn.disabled = false;
    onUploadBillChange();
  }
}

function onUploadBillChange() {
  const billSel = document.getElementById('ph-upload-bill');
  const opt = billSel.options[billSel.selectedIndex];
  const sisa = opt ? opt.getAttribute('data-sisa') : '';
  document.getElementById('ph-upload-amount').value = sisa || '';
}

function switchTenantTab(tab) {
  if (!activePenghuniId || !getHunianAktifByPenghuni(activePenghuniId)) return;
  document.getElementById('tab-info').style.display = tab === 'info' ? 'block' : 'none';
  document.getElementById('tab-upload').style.display = tab === 'upload' ? 'block' : 'none';
  document.getElementById('nav-info').classList.toggle('active', tab === 'info');
  document.getElementById('nav-upload').classList.toggle('active', tab === 'upload');
}

function onFileSelected(input) {
  const file = input.files[0];
  selectedFileObj = null;
  selectedFileData = null;

  if (!file) {
    document.getElementById('ph-file-name').textContent = 'Belum ada file dipilih (JPG, PNG, atau PDF maks. 5 MB)';
    return;
  }

  selectedFileObj = file;
  document.getElementById('ph-file-name').textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB) dipilih`;

  if (file.type.startsWith('image/') && file.size <= 1.5 * 1024 * 1024) {
    const reader = new FileReader();
    reader.onload = e => { selectedFileData = e.target.result; };
    reader.readAsDataURL(file);
  }
}

async function submitBuktiTransfer() {
  const billId = Number(document.getElementById('ph-upload-bill').value);
  const amount = Number(document.getElementById('ph-upload-amount').value);

  if (!billId) {
    showToast('Tidak ada tagihan aktif yang bisa dibayar.', 'warning');
    return;
  }

  const tagihan = DB.tagihan.find(t => t.id === billId && t.phId === activePenghuniId);
  if (!tagihan) {
    showToast('Tagihan tidak ditemukan.', 'error');
    return;
  }

  const sisa = getTagihanSisa(tagihan);
  if (!amount || amount <= 0 || amount > sisa) {
    showToast(`Nominal transfer harus antara Rp 1 dan ${formatRupiah(sisa)}.`, 'error');
    return;
  }

  if (!selectedFileObj) {
    showToast('Pilih file bukti transfer terlebih dahulu.', 'error');
    return;
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
  const allowedExt = /\.(jpg|jpeg|png|pdf)$/i;
  if (!allowedTypes.includes(selectedFileObj.type) && !allowedExt.test(selectedFileObj.name)) {
    showToast('Format file tidak didukung. Gunakan JPG, PNG, atau PDF.', 'error');
    return;
  }

  if (selectedFileObj.size > 5 * 1024 * 1024) {
    showToast('Ukuran file terlalu besar. Maksimal 5 MB.', 'error');
    return;
  }

  if (DB_CONNECTED) {
    const fd = new FormData();
    fd.append('tgId', String(tagihan.id));
    fd.append('jumlah', String(amount));
    fd.append('bukti', selectedFileObj);

    const res = await apiUpload('pembayaran.php', fd);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }

    document.getElementById('ph-file-input').value = '';
    document.getElementById('ph-file-name').textContent = 'Belum ada file dipilih (JPG, PNG, atau PDF maks. 5 MB)';
    selectedFileObj = null;
    selectedFileData = null;

    showToast('Bukti transfer berhasil dikirim! Menunggu konfirmasi pemilik.');
    initPenghuniPage();
    switchTenantTab('info');
    return;
  }

  DB.pembayaran.push({
    id: nextId(),
    tgId: tagihan.id,
    phId: activePenghuniId,
    tgl: todayISO(),
    metode: 'Transfer',
    jumlah: amount,
    sts: 'Menunggu',
    bukti: selectedFileObj.name,
    buktiData: selectedFileData || null,
    alasan: ''
  });

  tagihan.sts = 'Menunggu Konfirmasi';
  saveDB();

  document.getElementById('ph-file-input').value = '';
  document.getElementById('ph-file-name').textContent = 'Belum ada file dipilih (JPG, PNG, atau PDF maks. 5 MB)';
  selectedFileObj = null;
  selectedFileData = null;

  showToast('Bukti transfer berhasil dikirim! Menunggu konfirmasi pemilik.');
  initPenghuniPage();
  switchTenantTab('info');
}

initAppData().then(initPenghuniPage);
