/* ================================================================
   UI-04 — DATA PENGHUNI (UC-02 / FR-1.4)
   Saat menambah penghuni baru, otomatis membuat catatan hunian Aktif
   dan mengubah status kamar menjadi Terisi.
   ================================================================ */

initOwnerLayout('data-penghuni', 'Data Induk', 'Data Penghuni');

let penghuniPage = 1;
const PENGHUNI_PER_PAGE = 5;
let editingPenghuniId = null;

const EYE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EDIT_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;

function populateKamarOptions(selectedKamar = '') {
  const select = document.getElementById('fp-kamar');
  const available = DB.kamar.filter(k => k.sts === 'Kosong' || k.no === selectedKamar);

  if (!available.length) {
    select.innerHTML = '<option value="">-- Tidak ada kamar kosong --</option>';
    return;
  }

  select.innerHTML = '<option value="">-- Pilih kamar --</option>' +
    available.map(k =>
      `<option value="${escapeHTML(k.no)}" ${k.no === selectedKamar ? 'selected' : ''}>${escapeHTML(k.no)} - ${formatRupiah(k.hrg)}/bln (${escapeHTML(k.sts)})</option>`
    ).join('');
}

function onPenghuniSearch() {
  penghuniPage = 1;
  renderPenghuniTable();
}

function goPenghuniPage(p) {
  penghuniPage = p;
  renderPenghuniTable();
}

function renderPenghuniTable() {
  const query = document.getElementById('penghuni-search').value.trim().toLowerCase();
  const filtered = DB.penghuni.filter(p => {
    const hunian = getHunianAktifByPenghuni(p.id);
    const kamarLabel = hunian ? hunian.kamarNo : (p.kamarNo || '');
    return !query || `${p.nama} ${p.hp} ${kamarLabel}`.toLowerCase().includes(query);
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / PENGHUNI_PER_PAGE));
  if (penghuniPage > totalPages) penghuniPage = totalPages;

  const start = (penghuniPage - 1) * PENGHUNI_PER_PAGE;
  const slice = filtered.slice(start, start + PENGHUNI_PER_PAGE);

  const tbody = document.getElementById('penghuni-tbody');
  if (!slice.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Belum ada data penghuni. Tambahkan penghuni melalui form di samping.</td></tr>';
  } else {
    tbody.innerHTML = slice.map(p => {
      const hunian = getHunianAktifByPenghuni(p.id);
      const status = hunian ? 'Aktif' : 'Sudah Keluar';
      const kamarNo = hunian ? hunian.kamarNo : (p.kamarNo || '—');
      return `
        <tr>
          <td><strong>${escapeHTML(p.nama)}</strong></td>
          <td>${escapeHTML(p.hp)}</td>
          <td>${escapeHTML(kamarNo)}</td>
          <td>${escapeHTML(formatTanggal(p.tglMasuk))}</td>
          <td>${renderBadge(status)}</td>
          <td>
            <div class="action-group">
              <button type="button" class="icon-btn" title="Lihat detail" onclick="lihatDetailPenghuni(${p.id})">${EYE_ICON}</button>
              <button type="button" class="icon-btn" title="Ubah" onclick="editPenghuni(${p.id})">${EDIT_ICON}</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  document.getElementById('penghuni-info').textContent = total
    ? `Menampilkan ${start + 1}-${Math.min(start + PENGHUNI_PER_PAGE, total)} dari ${total} data`
    : 'Menampilkan 0 data';

  renderPagination('penghuni-pagination', total, PENGHUNI_PER_PAGE, penghuniPage, 'goPenghuniPage');
}

function resetPenghuniForm() {
  editingPenghuniId = null;
  document.getElementById('penghuni-form-title').textContent = 'Tambah penghuni';
  document.getElementById('fp-nama').value = '';
  document.getElementById('fp-hp').value = '';
  document.getElementById('fp-tgl').value = todayISO();
  document.getElementById('penghuni-form-error').style.display = 'none';
  populateKamarOptions('');
  document.getElementById('fp-nama').focus();
}

function editPenghuni(id) {
  const p = getPenghuniById(id);
  if (!p) return;
  const hunian = getHunianAktifByPenghuni(id);
  const currentKamar = hunian ? hunian.kamarNo : p.kamarNo;

  editingPenghuniId = id;
  document.getElementById('penghuni-form-title').textContent = `Ubah data penghuni`;
  document.getElementById('fp-nama').value = p.nama;
  document.getElementById('fp-hp').value = p.hp;
  document.getElementById('fp-tgl').value = p.tglMasuk || todayISO();
  document.getElementById('penghuni-form-error').style.display = 'none';
  populateKamarOptions(currentKamar);
}

async function savePenghuni() {
  const nama = document.getElementById('fp-nama').value.trim();
  const hp = document.getElementById('fp-hp').value.trim();
  const kamarNo = document.getElementById('fp-kamar').value;
  const tglMasuk = document.getElementById('fp-tgl').value;
  const errEl = document.getElementById('penghuni-form-error');

  if (!nama || !hp || !kamarNo || !tglMasuk) {
    errEl.textContent = 'Data diri penghuni (nama, nomor HP, kamar, dan tanggal masuk) wajib lengkap.';
    errEl.style.display = 'block';
    return;
  }

  errEl.style.display = 'none';

  if (DB_CONNECTED) {
    const res = editingPenghuniId
      ? await apiSend('penghuni.php', 'PUT', { id: editingPenghuniId, nama, hp, kamarNo, tglMasuk })
      : await apiSend('penghuni.php', 'POST', { nama, hp, kamarNo, tglMasuk });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    showToast(editingPenghuniId ? `Data ${nama} berhasil diperbarui.` : `Penghuni ${nama} berhasil ditambahkan ke kamar ${kamarNo}.`);
    resetPenghuniForm();
    renderPenghuniTable();
    return;
  }

  if (editingPenghuniId) {
    const p = getPenghuniById(editingPenghuniId);
    const hunian = getHunianAktifByPenghuni(editingPenghuniId);

    p.nama = nama;
    p.hp = hp;
    p.tglMasuk = tglMasuk;

    if (hunian) {
      if (hunian.kamarNo !== kamarNo) {
        const oldRoom = getKamarByNo(hunian.kamarNo);
        const newRoom = getKamarByNo(kamarNo);
        if (oldRoom) oldRoom.sts = 'Kosong';
        if (newRoom) newRoom.sts = 'Terisi';
        hunian.kamarNo = kamarNo;
      }
      hunian.tglMasuk = tglMasuk;
    } else if (kamarNo) {
      const room = getKamarByNo(kamarNo);
      if (room && room.sts === 'Kosong') {
        room.sts = 'Terisi';
        DB.hunian.unshift({
          id: nextId(),
          phId: p.id,
          kamarNo,
          tglMasuk,
          tglKeluar: null,
          sts: 'Aktif'
        });
      }
    }
    p.kamarNo = kamarNo;
    showToast(`Data ${nama} berhasil diperbarui.`);
  } else {
    const kamar = getKamarByNo(kamarNo);
    if (!kamar || kamar.sts !== 'Kosong') {
      errEl.textContent = 'Kamar yang dipilih tidak tersedia atau sudah terisi.';
      errEl.style.display = 'block';
      return;
    }

    const phId = nextId();
    DB.penghuni.push({ id: phId, nama, hp, kamarNo, tglMasuk });
    DB.hunian.unshift({
      id: nextId(),
      phId,
      kamarNo,
      tglMasuk,
      tglKeluar: null,
      sts: 'Aktif'
    });
    kamar.sts = 'Terisi';
    showToast(`Penghuni ${nama} berhasil ditambahkan ke kamar ${kamarNo}.`);
  }

  saveDB();
  resetPenghuniForm();
  renderPenghuniTable();
}

function lihatDetailPenghuni(id) {
  const p = getPenghuniById(id);
  if (!p) return;
  const hunian = getHunianAktifByPenghuni(id);
  const latestLease = getLatestMasaSewa(id);
  const tagihanList = DB.tagihan.filter(t => t.phId === id);

  document.getElementById('detail-penghuni-body').innerHTML = `
    <div class="info-grid" style="margin-bottom: 18px;">
      <span class="lbl">Nama</span><span class="val">${escapeHTML(p.nama)}</span>
      <span class="lbl">No. HP</span><span class="val">${escapeHTML(p.hp)}</span>
      <span class="lbl">Kamar</span><span class="val">${escapeHTML(hunian ? hunian.kamarNo : p.kamarNo || '—')}</span>
      <span class="lbl">Tanggal masuk</span><span class="val">${escapeHTML(formatTanggal(p.tglMasuk))}</span>
      <span class="lbl">Status</span><span class="val">${renderBadge(hunian ? 'Aktif' : 'Sudah Keluar')}</span>
      <span class="lbl">Masa sewa</span><span class="val">${latestLease ? `${formatTanggal(latestLease.mulai)} - ${formatTanggal(latestLease.berakhir)}` : 'Belum diatur'}</span>
    </div>
    <h4 style="font-size: 0.88rem; margin-bottom: 8px;">Riwayat Tagihan (${tagihanList.length})</h4>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Periode</th><th class="num">Nominal</th><th class="num">Sisa</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${tagihanList.length ? tagihanList.map(t => `
            <tr>
              <td>${escapeHTML(t.periode)}</td>
              <td class="num">${formatRupiah(t.nominal)}</td>
              <td class="num">${formatRupiah(getTagihanSisa(t))}</td>
              <td>${renderBadge(t.sts)}</td>
            </tr>
          `).join('') : '<tr><td colspan="4" class="empty-cell">Belum ada tagihan.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
  openModal('modal-detail-penghuni');
}

initAppData().then(() => {
  resetPenghuniForm();
  renderPenghuniTable();
});
