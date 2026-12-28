/* ================================================================
   UI-05 — PENGHUNI MASUK DAN KELUAR (UC-03 / FR-1.5)
   ================================================================ */

initOwnerLayout('masuk-keluar', 'Data Induk', 'Masuk dan Keluar');

function renderMasukKeluar() {
  // Hanya penghuni yang belum memiliki hunian aktif
  const activeIds = new Set(DB.hunian.filter(h => h.sts === 'Aktif').map(h => h.phId));
  const inactiveTenants = DB.penghuni.filter(p => !activeIds.has(p.id));

  const inPh = document.getElementById('mk-in-penghuni');
  if (!inactiveTenants.length) {
    inPh.innerHTML = '<option value="">-- Tidak ada penghuni tanpa kamar --</option>';
  } else {
    inPh.innerHTML = '<option value="">-- Pilih penghuni --</option>' +
      inactiveTenants.map(p => `<option value="${p.id}">${escapeHTML(p.nama)}</option>`).join('');
  }

  // Hanya kamar berstatus Kosong
  const emptyRooms = DB.kamar.filter(k => k.sts === 'Kosong');
  const inKamar = document.getElementById('mk-in-kamar');
  if (!emptyRooms.length) {
    inKamar.innerHTML = '<option value="">-- Semua kamar terisi --</option>';
  } else {
    inKamar.innerHTML = '<option value="">-- Pilih kamar kosong --</option>' +
      emptyRooms.map(k => `<option value="${escapeHTML(k.no)}">${escapeHTML(k.no)} - ${escapeHTML(k.fas)}</option>`).join('');
  }

  // Penghuni aktif untuk keluar
  const activeHunian = DB.hunian.filter(h => h.sts === 'Aktif');
  const outPh = document.getElementById('mk-out-penghuni');
  if (!activeHunian.length) {
    outPh.innerHTML = '<option value="">-- Belum ada penghuni aktif --</option>';
  } else {
    outPh.innerHTML = '<option value="">-- Pilih penghuni --</option>' +
      activeHunian.map(h => {
        const p = getPenghuniById(h.phId);
        return `<option value="${h.id}">${escapeHTML(p ? p.nama : '—')} - Kamar ${escapeHTML(h.kamarNo)}</option>`;
      }).join('');
  }

  document.getElementById('mk-in-tgl').value = todayISO();
  document.getElementById('mk-out-tgl').value = todayISO();

  const tbody = document.getElementById('hunian-tbody');
  if (!DB.hunian.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">Belum ada riwayat penghuni masuk atau keluar.</td></tr>';
  } else {
    tbody.innerHTML = DB.hunian.map(h => {
      const p = getPenghuniById(h.phId);
      return `
        <tr>
          <td><strong>${escapeHTML(p ? p.nama : h.nama || '—')}</strong></td>
          <td>${escapeHTML(h.kamarNo)}</td>
          <td>${escapeHTML(formatTanggal(h.tglMasuk))}</td>
          <td>${escapeHTML(h.tglKeluar ? formatTanggal(h.tglKeluar) : '-')}</td>
          <td>${renderBadge(h.sts)}</td>
        </tr>
      `;
    }).join('');
  }
}

async function saveMasuk() {
  const phId = Number(document.getElementById('mk-in-penghuni').value);
  const kamarNo = document.getElementById('mk-in-kamar').value;
  const tglMasuk = document.getElementById('mk-in-tgl').value;
  const errEl = document.getElementById('mk-in-error');

  if (!DB.kamar.some(k => k.sts === 'Kosong')) {
    errEl.textContent = 'Semua kamar saat ini terisi. Penempatan baru tidak dapat dilakukan.';
    errEl.style.display = 'block';
    return;
  }

  if (!phId || !kamarNo || !tglMasuk) {
    errEl.textContent = 'Penghuni, kamar kosong, dan tanggal masuk wajib dipilih.';
    errEl.style.display = 'block';
    return;
  }

  if (DB_CONNECTED) {
    const res = await apiSend('hunian.php', 'POST', { action: 'masuk', phId, kamarNo, tglMasuk });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    errEl.style.display = 'none';
    renderMasukKeluar();
    showToast(`Penghuni berhasil masuk ke kamar ${kamarNo}.`);
    return;
  }

  const kamar = getKamarByNo(kamarNo);
  const penghuni = getPenghuniById(phId);
  if (!kamar || kamar.sts !== 'Kosong' || !penghuni) {
    errEl.textContent = 'Data penghuni atau kamar tidak valid.';
    errEl.style.display = 'block';
    return;
  }

  errEl.style.display = 'none';
  kamar.sts = 'Terisi';
  penghuni.kamarNo = kamarNo;
  penghuni.tglMasuk = tglMasuk;
  DB.hunian.unshift({
    id: nextId(),
    phId,
    kamarNo,
    tglMasuk,
    tglKeluar: null,
    sts: 'Aktif'
  });

  saveDB();
  renderMasukKeluar();
  showToast(`${penghuni.nama} berhasil masuk ke kamar ${kamarNo}.`);
}

async function saveKeluar() {
  const hunianId = Number(document.getElementById('mk-out-penghuni').value);
  const tglKeluar = document.getElementById('mk-out-tgl').value;
  const errEl = document.getElementById('mk-out-error');

  if (!hunianId || !tglKeluar) {
    errEl.textContent = 'Pilih penghuni aktif dan tanggal keluar terlebih dahulu.';
    errEl.style.display = 'block';
    return;
  }

  const hunian = DB.hunian.find(h => h.id === hunianId && h.sts === 'Aktif');
  if (!hunian) {
    errEl.textContent = 'Data hunian aktif tidak ditemukan.';
    errEl.style.display = 'block';
    return;
  }

  if (tglKeluar < hunian.tglMasuk) {
    errEl.textContent = 'Tanggal keluar tidak boleh lebih awal dari tanggal masuk.';
    errEl.style.display = 'block';
    return;
  }

  if (DB_CONNECTED) {
    const res = await apiSend('hunian.php', 'POST', { action: 'keluar', hunianId, tglKeluar });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    errEl.style.display = 'none';
    renderMasukKeluar();
    showToast(`Penghuni dicatat keluar. Kamar ${hunian.kamarNo} sekarang Kosong.`);
    return;
  }

  errEl.style.display = 'none';
  hunian.tglKeluar = tglKeluar;
  hunian.sts = 'Selesai';

  const kamar = getKamarByNo(hunian.kamarNo);
  if (kamar) kamar.sts = 'Kosong';

  saveDB();
  renderMasukKeluar();
  showToast(`Penghuni dicatat keluar. Kamar ${hunian.kamarNo} sekarang Kosong.`);
}

initAppData().then(renderMasukKeluar);
