/* ================================================================
   UI-07 — BUAT TAGIHAN SEWA (UC-05 / FR-1.7)
   ================================================================ */

initOwnerLayout('buat-tagihan', 'Keuangan', 'Buat Tagihan');

function initBuatTagihan() {
  const active = getPenghuniAktifList();
  const phSel = document.getElementById('bt-penghuni');

  if (!active.length) {
    phSel.innerHTML = '<option value="">-- Belum ada penghuni aktif --</option>';
  } else {
    phSel.innerHTML = '<option value="">-- Pilih penghuni --</option>' +
      active.map(p => `<option value="${p.id}">${escapeHTML(p.nama)} - Kamar ${escapeHTML(p.kamarNo)}</option>`).join('');
  }

  // Isi opsi periode (2 bulan lalu s.d. 3 bulan depan)
  const now = new Date();
  const periodeOptions = [];
  for (let offset = -2; offset <= 3; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const label = getPeriodeLabel(d.getMonth(), d.getFullYear());
    periodeOptions.push(`<option value="${escapeHTML(label)}" ${offset === 0 ? 'selected' : ''}>${escapeHTML(label)}</option>`);
  }
  document.getElementById('bt-periode').innerHTML = periodeOptions.join('');

  // Default jatuh tempo tanggal 25 bulan ini
  const defaultDue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-25`;
  document.getElementById('bt-jatuh-tempo').value = defaultDue;
  document.getElementById('bt-nominal').value = '';
  document.getElementById('bt-dup-warning').style.display = 'none';
  document.getElementById('bt-error').style.display = 'none';

  renderLatestTagihan();
}

function renderLatestTagihan() {
  const tbody = document.getElementById('bt-latest-tbody');
  if (!DB.tagihan.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada tagihan dibuat.</td></tr>';
    return;
  }

  tbody.innerHTML = DB.tagihan.slice(0, 8).map(t => {
    const p = getPenghuniById(t.phId);
    return `
      <tr>
        <td><strong>${escapeHTML(p ? p.nama : '—')}</strong></td>
        <td>${escapeHTML(t.periode)}</td>
        <td class="num">${formatRupiah(t.nominal)}</td>
        <td>${renderBadge(t.sts)}</td>
      </tr>
    `;
  }).join('');
}

function onBtSelectionChange() {
  const phId = Number(document.getElementById('bt-penghuni').value);
  const periode = document.getElementById('bt-periode').value;
  const nomEl = document.getElementById('bt-nominal');
  const warnEl = document.getElementById('bt-dup-warning');

  if (!phId) {
    nomEl.value = '';
    warnEl.style.display = 'none';
    return;
  }

  const hunian = getHunianAktifByPenghuni(phId);
  const kamar = hunian ? getKamarByNo(hunian.kamarNo) : null;
  nomEl.value = kamar ? formatRupiah(kamar.hrg) : '—';

  const exists = DB.tagihan.some(t => t.phId === phId && t.periode === periode);
  warnEl.style.display = exists ? 'block' : 'none';
}

async function saveTagihan() {
  const phId = Number(document.getElementById('bt-penghuni').value);
  const periode = document.getElementById('bt-periode').value;
  const jt = document.getElementById('bt-jatuh-tempo').value;
  const errEl = document.getElementById('bt-error');

  if (!phId || !periode || !jt) {
    errEl.textContent = 'Penghuni aktif, periode tagihan, dan tanggal jatuh tempo wajib diisi.';
    errEl.style.display = 'block';
    return;
  }

  const exists = DB.tagihan.some(t => t.phId === phId && t.periode === periode);
  if (exists) {
    document.getElementById('bt-dup-warning').style.display = 'block';
    errEl.textContent = 'Tagihan untuk penghuni dan periode tersebut sudah ada.';
    errEl.style.display = 'block';
    return;
  }

  if (DB_CONNECTED) {
    const res = await apiSend('tagihan.php', 'POST', { phId, periode, jt });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    errEl.style.display = 'none';
    renderLatestTagihan();
    resetBtForm();
    showToast(`Tagihan ${periode} berhasil dibuat.`);
    return;
  }

  const hunian = getHunianAktifByPenghuni(phId);
  const kamar = hunian ? getKamarByNo(hunian.kamarNo) : null;
  if (!kamar) {
    errEl.textContent = 'Kamar penghuni tidak ditemukan.';
    errEl.style.display = 'block';
    return;
  }

  errEl.style.display = 'none';
  DB.tagihan.unshift({
    id: nextId(),
    phId,
    hunianId: hunian.id,
    periode,
    nominal: Number(kamar.hrg),
    bayar: 0,
    jt,
    sts: 'Belum Lunas'
  });

  saveDB();
  renderLatestTagihan();
  resetBtForm();
  showToast(`Tagihan ${periode} berhasil dibuat.`);
}

function resetBtForm() {
  document.getElementById('bt-penghuni').value = '';
  document.getElementById('bt-nominal').value = '';
  document.getElementById('bt-dup-warning').style.display = 'none';
  document.getElementById('bt-error').style.display = 'none';
}

initAppData().then(initBuatTagihan);
