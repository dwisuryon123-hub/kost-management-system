/* ================================================================
   UI-03 — DATA KAMAR (UC-01 / FR-1.2, FR-1.3)
   Dilengkapi pembatasan maksimal 10 kamar (MAX_KAMAR = 10)
   ================================================================ */

initOwnerLayout('data-kamar', 'Data Induk', 'Data Kamar');

let kamarPage = 1;
const KAMAR_PER_PAGE = 5;
let editingKamarId = null;

const EDIT_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
const TRASH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

function updateKamarLimitUI() {
  const count = DB.kamar.length;
  const isFull = count >= MAX_KAMAR;
  const badge = document.getElementById('kamar-limit-badge');
  const alertEl = document.getElementById('kamar-limit-alert');
  const btnTambah = document.getElementById('btn-tambah-kamar');
  const btnSimpan = document.getElementById('btn-simpan-kamar');

  badge.textContent = `${count} / ${MAX_KAMAR} kamar`;
  badge.className = `badge ${isFull ? 'badge-yellow' : 'badge-teal'}`;

  if (isFull && !editingKamarId) {
    alertEl.innerHTML = `<strong>Batas kamar tercapai:</strong> Jumlah kamar saat ini dibatasi maksimal <strong>${MAX_KAMAR} kamar</strong>. Hapus kamar berstatus Kosong terlebih dahulu jika ingin menambah kamar baru.`;
    alertEl.style.display = 'block';
    btnTambah.disabled = true;
    btnSimpan.disabled = true;
  } else {
    alertEl.style.display = 'none';
    btnTambah.disabled = false;
    btnSimpan.disabled = false;
  }
}

function onKamarSearch() {
  kamarPage = 1;
  renderKamarTable();
}

function goKamarPage(p) {
  kamarPage = p;
  renderKamarTable();
}

function renderKamarTable() {
  updateKamarLimitUI();

  const query = document.getElementById('kamar-search').value.trim().toLowerCase();
  const statusFilter = document.getElementById('kamar-filter-status').value;

  const filtered = DB.kamar.filter(k => {
    const matchQuery = !query || `${k.no} ${k.fas}`.toLowerCase().includes(query);
    const matchStatus = !statusFilter || k.sts === statusFilter;
    return matchQuery && matchStatus;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / KAMAR_PER_PAGE));
  if (kamarPage > totalPages) kamarPage = totalPages;

  const start = (kamarPage - 1) * KAMAR_PER_PAGE;
  const slice = filtered.slice(start, start + KAMAR_PER_PAGE);

  const tbody = document.getElementById('kamar-tbody');
  if (!slice.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">Data kamar tidak ditemukan.</td></tr>';
  } else {
    tbody.innerHTML = slice.map(k => `
      <tr>
        <td><strong>${escapeHTML(k.no)}</strong></td>
        <td>${escapeHTML(k.fas)}</td>
        <td class="num">${formatRupiah(k.hrg)}</td>
        <td>${renderBadge(k.sts)}</td>
        <td>
          <div class="action-group">
            <button type="button" class="icon-btn" title="Ubah" onclick="openKamarForm(${k.id})">${EDIT_ICON}</button>
            <button type="button" class="icon-btn danger" title="Hapus" onclick="confirmDeleteKamar(${k.id})">${TRASH_ICON}</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  document.getElementById('kamar-info').textContent = total
    ? `Menampilkan ${start + 1}-${Math.min(start + KAMAR_PER_PAGE, total)} dari ${total} data`
    : 'Menampilkan 0 data';

  renderPagination('kamar-pagination', total, KAMAR_PER_PAGE, kamarPage, 'goKamarPage');
}

function openKamarForm(id) {
  const errEl = document.getElementById('kamar-form-error');
  errEl.style.display = 'none';

  if (id === null) {
    if (DB.kamar.length >= MAX_KAMAR) {
      showToast(`Jumlah kamar dibatasi maksimal ${MAX_KAMAR} kamar.`, 'warning');
      return;
    }
    editingKamarId = null;
    document.getElementById('kamar-form-title').textContent = 'Tambah kamar baru';
    document.getElementById('fk-no').value = '';
    document.getElementById('fk-fas').value = '';
    document.getElementById('fk-hrg').value = '';
    document.getElementById('fk-sts').value = 'Kosong';
    document.getElementById('fk-sts').disabled = false;
  } else {
    const kamar = DB.kamar.find(k => k.id === id);
    if (!kamar) return;
    editingKamarId = id;
    document.getElementById('kamar-form-title').textContent = `Ubah kamar ${kamar.no}`;
    document.getElementById('fk-no').value = kamar.no;
    document.getElementById('fk-fas').value = kamar.fas;
    document.getElementById('fk-hrg').value = kamar.hrg;
    document.getElementById('fk-sts').value = kamar.sts;
    // Cegah perubahan status manual bila sedang dihuni aktif
    const dihuni = DB.hunian.some(h => h.kamarNo === kamar.no && h.sts === 'Aktif');
    document.getElementById('fk-sts').disabled = dihuni;
  }

  updateKamarLimitUI();
  document.getElementById('fk-no').focus();
}

function resetKamarForm() {
  editingKamarId = null;
  document.getElementById('kamar-form-title').textContent = 'Tambah kamar baru';
  document.getElementById('fk-no').value = '';
  document.getElementById('fk-fas').value = '';
  document.getElementById('fk-hrg').value = '';
  document.getElementById('fk-sts').value = 'Kosong';
  document.getElementById('fk-sts').disabled = false;
  document.getElementById('kamar-form-error').style.display = 'none';
  updateKamarLimitUI();
}

async function saveKamar() {
  const no = document.getElementById('fk-no').value.trim();
  const fas = document.getElementById('fk-fas').value.trim();
  const hrg = Number(document.getElementById('fk-hrg').value);
  const sts = document.getElementById('fk-sts').value;
  const errEl = document.getElementById('kamar-form-error');

  if (!editingKamarId && DB.kamar.length >= MAX_KAMAR) {
    errEl.textContent = `Maksimal ${MAX_KAMAR} kamar. Hapus kamar kosong terlebih dahulu untuk menambah kamar baru.`;
    errEl.style.display = 'block';
    return;
  }

  if (!no || !fas || !hrg) {
    errEl.textContent = 'Nomor kamar, fasilitas, dan harga sewa wajib diisi.';
    errEl.style.display = 'block';
    return;
  }

  if (hrg <= 0) {
    errEl.textContent = 'Harga sewa harus lebih besar dari Rp 0.';
    errEl.style.display = 'block';
    return;
  }

  const duplicate = DB.kamar.find(k => k.no.toLowerCase() === no.toLowerCase() && k.id !== editingKamarId);
  if (duplicate) {
    errEl.textContent = `Nomor kamar "${no}" sudah terdaftar.`;
    errEl.style.display = 'block';
    return;
  }

  errEl.style.display = 'none';

  if (DB_CONNECTED) {
    const res = editingKamarId
      ? await apiSend('kamar.php', 'PUT', { id: editingKamarId, no, fas, hrg, sts })
      : await apiSend('kamar.php', 'POST', { no, fas, hrg, sts });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    showToast(editingKamarId ? `Kamar ${no} berhasil diperbarui.` : `Kamar ${no} berhasil ditambahkan.`);
    resetKamarForm();
    renderKamarTable();
    return;
  }

  if (editingKamarId) {
    const kamar = DB.kamar.find(k => k.id === editingKamarId);
    const oldNo = kamar.no;
    kamar.no = no;
    kamar.fas = fas;
    kamar.hrg = hrg;
    const dihuni = DB.hunian.some(h => h.kamarNo === oldNo && h.sts === 'Aktif');
    if (!dihuni) {
      kamar.sts = sts;
    }
    if (oldNo !== no) {
      DB.hunian.forEach(h => { if (h.kamarNo === oldNo) h.kamarNo = no; });
      DB.penghuni.forEach(p => { if (p.kamarNo === oldNo) p.kamarNo = no; });
    }
    showToast(`Kamar ${no} berhasil diperbarui.`);
  } else {
    DB.kamar.push({ id: nextId(), no, fas, hrg, sts });
    showToast(`Kamar ${no} berhasil ditambahkan.`);
  }

  saveDB();
  resetKamarForm();
  renderKamarTable();
}

function confirmDeleteKamar(id) {
  const kamar = DB.kamar.find(k => k.id === id);
  if (!kamar) return;

  const isOccupied = kamar.sts === 'Terisi' || DB.hunian.some(h => h.kamarNo === kamar.no && h.sts === 'Aktif');
  if (isOccupied) {
    showToast(`Kamar ${kamar.no} masih terisi dan tidak dapat dihapus.`, 'error');
    return;
  }

  document.getElementById('hapus-kamar-msg').textContent =
    `Apakah Anda yakin ingin menghapus kamar ${kamar.no}? Data yang dihapus tidak dapat dikembalikan.`;
  document.getElementById('btn-confirm-hapus-kamar').onclick = async () => {
    if (DB_CONNECTED) {
      const res = await apiSend(`kamar.php?id=${encodeURIComponent(id)}`, 'DELETE');
      if (!res.ok) {
        showToast(res.error, 'error');
        closeModal('modal-hapus-kamar');
        return;
      }
    } else {
      DB.kamar = DB.kamar.filter(k => k.id !== id);
      saveDB();
    }
    closeModal('modal-hapus-kamar');
    if (editingKamarId === id) resetKamarForm();
    renderKamarTable();
    showToast(`Kamar ${kamar.no} berhasil dihapus.`, 'warning');
  };
  openModal('modal-hapus-kamar');
}

initAppData().then(renderKamarTable);
