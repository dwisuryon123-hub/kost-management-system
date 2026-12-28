/* ================================================================
   UI-06 — KELOLA MASA SEWA (UC-04 / FR-1.6)
   ================================================================ */

initOwnerLayout('masa-sewa', 'Data Induk', 'Masa Sewa');

function initMasaSewaPage() {
  const active = getPenghuniAktifList();
  const sel = document.getElementById('ms-penghuni');

  if (!active.length) {
    sel.innerHTML = '<option value="">-- Belum ada penghuni aktif --</option>';
  } else {
    sel.innerHTML = '<option value="">-- Pilih penghuni --</option>' +
      active.map(p => `<option value="${p.id}">${escapeHTML(p.nama)} - Kamar ${escapeHTML(p.kamarNo)}</option>`).join('');
  }

  document.getElementById('ms-mulai').value = todayISO();
  document.getElementById('ms-berakhir').value = '';
  document.getElementById('ms-error').style.display = 'none';
  onSelectMasaSewaPenghuni();
}

function onSelectMasaSewaPenghuni() {
  const phId = Number(document.getElementById('ms-penghuni').value);
  const infoEl = document.getElementById('ms-current-info');
  const histBody = document.getElementById('ms-history-tbody');

  if (!phId) {
    infoEl.innerHTML = `
      <span class="lbl">Penghuni</span><span class="val">—</span>
      <span class="lbl">Periode</span><span class="val">—</span>
      <span class="lbl">Sisa waktu</span><span class="val">—</span>
    `;
    histBody.innerHTML = '<tr><td colspan="3" class="empty-cell">Pilih penghuni untuk melihat riwayat.</td></tr>';
    return;
  }

  const p = getPenghuniById(phId);
  const list = DB.masaSewa
    .filter(m => m.phId === phId)
    .sort((a, b) => (a.mulai || '').localeCompare(b.mulai || ''));

  const latest = getLatestMasaSewa(phId);
  if (latest) {
    const sisaHari = diffDays(latest.berakhir, todayISO());
    const sisaText = sisaHari > 0 ? `${sisaHari} hari` : (sisaHari === 0 ? 'Berakhir hari ini' : 'Sudah berakhir');
    infoEl.innerHTML = `
      <span class="lbl">Penghuni</span><span class="val">${escapeHTML(p ? p.nama : '—')}</span>
      <span class="lbl">Periode</span><span class="val">${escapeHTML(formatTanggal(latest.mulai))} - ${escapeHTML(formatTanggal(latest.berakhir))}</span>
      <span class="lbl">Sisa waktu</span><span class="val">${escapeHTML(sisaText)}</span>
    `;
  } else {
    infoEl.innerHTML = `
      <span class="lbl">Penghuni</span><span class="val">${escapeHTML(p ? p.nama : '—')}</span>
      <span class="lbl">Periode</span><span class="val">Belum diatur</span>
      <span class="lbl">Sisa waktu</span><span class="val">—</span>
    `;
  }

  if (!list.length) {
    histBody.innerHTML = '<tr><td colspan="3" class="empty-cell">Belum ada riwayat masa sewa.</td></tr>';
  } else {
    histBody.innerHTML = list.map(m => `
      <tr>
        <td>${escapeHTML(m.jenis)}</td>
        <td>${escapeHTML(formatTanggal(m.mulai))}</td>
        <td>${escapeHTML(formatTanggal(m.berakhir))}</td>
      </tr>
    `).join('');
  }
}

async function saveMasaSewa() {
  const phId = Number(document.getElementById('ms-penghuni').value);
  const mulai = document.getElementById('ms-mulai').value;
  const berakhir = document.getElementById('ms-berakhir').value;
  const jenis = document.querySelector('input[name="ms-jenis"]:checked').value;
  const errEl = document.getElementById('ms-error');

  if (!phId || !mulai || !berakhir) {
    errEl.textContent = 'Penghuni, tanggal mulai, dan tanggal berakhir wajib diisi.';
    errEl.style.display = 'block';
    return;
  }

  if (berakhir <= mulai) {
    errEl.textContent = 'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.';
    errEl.style.display = 'block';
    return;
  }

  errEl.style.display = 'none';

  if (DB_CONNECTED) {
    const res = await apiSend('masa_sewa.php', 'POST', { phId, mulai, berakhir, jenis });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    onSelectMasaSewaPenghuni();
    showToast('Masa sewa berhasil disimpan.');
    return;
  }

  const hunian = getHunianAktifByPenghuni(phId);
  DB.masaSewa.push({
    id: nextId(),
    phId,
    hunianId: hunian ? hunian.id : null,
    jenis,
    mulai,
    berakhir
  });

  saveDB();
  onSelectMasaSewaPenghuni();
  showToast('Masa sewa berhasil disimpan.');
}

initAppData().then(initMasaSewaPage);
