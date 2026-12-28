/* ================================================================
   SIM KOST-KOSTAN — DATA STORE, API CLIENT & SHARED HELPERS
   - Terhubung ke MySQL via PHP PDO API (api/*.php)
   - Jika dibuka lewat file:// atau MySQL belum aktif, otomatis
     memakai mode offline (localStorage) agar web tetap bisa dicoba.
   - Limit maksimal kamar: 10 (MAX_KAMAR = 10)
   - Data awal: 10 kamar status Kosong, 0 penghuni
   ================================================================ */

const STORAGE_KEY = 'sim_kost_db_v1';
const MAX_KAMAR = 10;

let DB_CONNECTED = false;
let DB_ERROR = '';
let dataReadyPromise = null;

const BULAN_LIST = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const BULAN_SINGKAT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

function getApiBase() {
  return window.location.pathname.includes('/pages/') ? '../api' : 'api';
}

function createDefaultDB() {
  return {
    nextId: 11,
    kamar: [
      { id: 1,  no: '101', fas: 'Kasur, lemari, KM dalam, AC', hrg: 1200000, sts: 'Kosong' },
      { id: 2,  no: '102', fas: 'Kasur, lemari, KM dalam, AC', hrg: 1200000, sts: 'Kosong' },
      { id: 3,  no: '103', fas: 'Kasur, lemari, kipas',        hrg: 1000000, sts: 'Kosong' },
      { id: 4,  no: '104', fas: 'Kasur, lemari, kipas',        hrg: 1000000, sts: 'Kosong' },
      { id: 5,  no: '105', fas: 'Kasur, lemari, kipas',        hrg: 1000000, sts: 'Kosong' },
      { id: 6,  no: '201', fas: 'Kasur, lemari, kipas',        hrg: 900000,  sts: 'Kosong' },
      { id: 7,  no: '202', fas: 'Kasur, lemari, kipas',        hrg: 1000000, sts: 'Kosong' },
      { id: 8,  no: '203', fas: 'Kasur, lemari, kipas',        hrg: 900000,  sts: 'Kosong' },
      { id: 9,  no: '204', fas: 'Kasur, lemari, kipas',        hrg: 900000,  sts: 'Kosong' },
      { id: 10, no: '205', fas: 'Kasur, lemari, kipas',        hrg: 900000,  sts: 'Kosong' }
    ],
    penghuni: [],
    hunian: [],
    masaSewa: [],
    tagihan: [],
    pembayaran: []
  };
}

function loadLocalDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.kamar)) {
        if (parsed.kamar.length > MAX_KAMAR) {
          parsed.kamar = parsed.kamar.slice(0, MAX_KAMAR);
        }
        return {
          nextId: Number(parsed.nextId) || 100,
          kamar: parsed.kamar,
          penghuni: Array.isArray(parsed.penghuni) ? parsed.penghuni : [],
          hunian: Array.isArray(parsed.hunian) ? parsed.hunian : [],
          masaSewa: Array.isArray(parsed.masaSewa) ? parsed.masaSewa : [],
          tagihan: Array.isArray(parsed.tagihan) ? parsed.tagihan : [],
          pembayaran: Array.isArray(parsed.pembayaran) ? parsed.pembayaran : []
        };
      }
    }
  } catch (err) {
    console.warn('Gagal membaca localStorage:', err);
  }
  const initial = createDefaultDB();
  saveDB(initial);
  return initial;
}

function saveDB(data = DB) {
  if (DB_CONNECTED) return; // saat terhubung MySQL, sumber data ada di server
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
    showToast('Penyimpanan browser penuh. Coba unggah file lebih kecil.', 'warning');
  }
}

let DB = loadLocalDB();

function applyServerState(state) {
  DB = {
    nextId: DB.nextId || 100,
    kamar: Array.isArray(state.kamar) ? state.kamar : [],
    penghuni: Array.isArray(state.penghuni) ? state.penghuni : [],
    hunian: Array.isArray(state.hunian) ? state.hunian : [],
    masaSewa: Array.isArray(state.masaSewa) ? state.masaSewa : [],
    tagihan: Array.isArray(state.tagihan) ? state.tagihan : [],
    pembayaran: Array.isArray(state.pembayaran) ? state.pembayaran : []
  };
}

function initAppData() {
  if (dataReadyPromise) return dataReadyPromise;

  dataReadyPromise = (async () => {
    if (window.location.protocol === 'file:') {
      DB_CONNECTED = false;
      DB_ERROR = 'Dibuka lewat file://. Jalankan lewat http://localhost untuk terhubung ke MySQL.';
      if (typeof updateDbStatusUI === 'function') updateDbStatusUI();
      return false;
    }

    try {
      const res = await fetch(`${getApiBase()}/state.php`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.ok && json.data) {
        applyServerState(json.data);
        DB_CONNECTED = true;
        DB_ERROR = '';
      } else {
        DB_CONNECTED = false;
        DB_ERROR = (json && json.error) ? json.error : 'Gagal terhubung ke MySQL.';
      }
    } catch (err) {
      DB_CONNECTED = false;
      DB_ERROR = 'API PHP tidak dapat diakses. Pastikan server PHP & MySQL (Laragon/XAMPP) aktif.';
    }

    if (typeof updateDbStatusUI === 'function') updateDbStatusUI();
    if (typeof updatePendingBadges === 'function') updatePendingBadges();
    return DB_CONNECTED;
  })();

  return dataReadyPromise;
}

async function apiSend(endpoint, method, payload = {}) {
  try {
    const res = await fetch(`${getApiBase()}/${endpoint}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'DELETE' ? undefined : JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      return { ok: false, error: (json && json.error) ? json.error : 'Terjadi kesalahan server.' };
    }
    if (json.data) applyServerState(json.data);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Gagal menghubungi server API PHP.' };
  }
}

async function apiUpload(endpoint, formData) {
  try {
    const res = await fetch(`${getApiBase()}/${endpoint}`, {
      method: 'POST',
      body: formData
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      return { ok: false, error: (json && json.error) ? json.error : 'Gagal mengunggah file.' };
    }
    if (json.data) applyServerState(json.data);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Gagal mengunggah file ke server API PHP.' };
  }
}

function nextId() {
  const id = DB.nextId || 100;
  DB.nextId = id + 1;
  return id;
}

/* ==================== QUERY HELPERS ==================== */
function getPenghuniById(id) {
  return DB.penghuni.find(p => p.id === Number(id)) || null;
}

function getKamarByNo(no) {
  return DB.kamar.find(k => k.no === String(no)) || null;
}

function getHunianAktifByPenghuni(phId) {
  return DB.hunian.find(h => h.phId === Number(phId) && h.sts === 'Aktif') || null;
}

function getPenghuniAktifList() {
  return DB.hunian
    .filter(h => h.sts === 'Aktif')
    .map(h => {
      const p = getPenghuniById(h.phId);
      if (!p) return null;
      return { ...p, hunianId: h.id, kamarNo: h.kamarNo, tglMasukHunian: h.tglMasuk };
    })
    .filter(Boolean);
}

function getPendingKonfirmasiCount() {
  return DB.pembayaran.filter(pb => pb.sts === 'Menunggu').length;
}

function getTagihanSisa(tagihan) {
  if (!tagihan) return 0;
  return Math.max(0, Number(tagihan.nominal) - Number(tagihan.bayar || 0));
}

function getLatestMasaSewa(phId) {
  const list = DB.masaSewa.filter(m => m.phId === Number(phId));
  if (!list.length) return null;
  return list.slice().sort((a, b) => (a.berakhir || '').localeCompare(b.berakhir || '')).pop();
}

/* ==================== FORMAT & DATE HELPERS ==================== */
function formatRupiah(n) {
  return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTanggal(iso) {
  if (!iso) return '—';
  const parts = String(iso).split('-');
  if (parts.length !== 3) return iso;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTanggalLengkap(date = new Date()) {
  return date.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric'
  });
}

function diffDays(dateStrA, dateStrB) {
  const [ay, am, ad] = String(dateStrA).split('-').map(Number);
  const [by, bm, bd] = String(dateStrB).split('-').map(Number);
  const a = Date.UTC(ay, am - 1, ad);
  const b = Date.UTC(by, bm - 1, bd);
  return Math.round((a - b) / 86400000);
}

function getPeriodeLabel(bulanIndex, tahun) {
  return `${BULAN_LIST[bulanIndex]} ${tahun}`;
}

function matchesBulanTahun(isoDate, bulanIndex, tahun) {
  if (!isoDate) return false;
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return false;
  return Number(parts[0]) === Number(tahun) && (Number(parts[1]) - 1) === Number(bulanIndex);
}

function matchesPeriodeText(periodeText, bulanIndex, tahun) {
  if (!periodeText) return false;
  const txt = String(periodeText).toLowerCase();
  const full = BULAN_LIST[bulanIndex].toLowerCase();
  const short = BULAN_SINGKAT[bulanIndex].toLowerCase();
  return txt.includes(String(tahun)) && (txt.includes(full) || txt.includes(short));
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ==================== UI HELPERS ==================== */
function renderBadge(status) {
  const map = {
    'Lunas': 'badge-green',
    'Diterima': 'badge-green',
    'Aktif': 'badge-green',
    'Terisi': 'badge-blue',
    'Menunggu Konfirmasi': 'badge-blue',
    'Menunggu': 'badge-blue',
    'Kurang Bayar': 'badge-yellow',
    'Belum Lunas': 'badge-red',
    'Ditolak': 'badge-red',
    'Kosong': 'badge-gray',
    'Selesai': 'badge-gray',
    'Sudah Keluar': 'badge-gray'
  };
  return `<span class="badge ${map[status] || 'badge-gray'}">${escapeHTML(status)}</span>`;
}

let toastTimer = null;
function showToast(message, type = 'success') {
  let el = document.getElementById('app-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = `toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

document.addEventListener('click', e => {
  if (e.target.classList && e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

function renderPagination(containerId, total, perPage, current, onPageFnName) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const pages = Math.ceil(total / perPage);
  if (pages <= 1) {
    el.innerHTML = '';
    return;
  }
  let html = `<button class="pag-btn" ${current <= 1 ? 'disabled' : ''} onclick="${onPageFnName}(${current - 1})">&lsaquo;</button>`;
  for (let i = 1; i <= pages; i++) {
    html += `<button class="pag-btn ${i === current ? 'active' : ''}" onclick="${onPageFnName}(${i})">${i}</button>`;
  }
  html += `<button class="pag-btn" ${current >= pages ? 'disabled' : ''} onclick="${onPageFnName}(${current + 1})">&rsaquo;</button>`;
  el.innerHTML = html;
}

function populateBulanTahunSelect(bulanId, tahunId) {
  const now = new Date();
  const bSel = document.getElementById(bulanId);
  const tSel = document.getElementById(tahunId);
  if (bSel) {
    bSel.innerHTML = BULAN_LIST.map((b, i) =>
      `<option value="${i}" ${i === now.getMonth() ? 'selected' : ''}>${b}</option>`
    ).join('');
  }
  if (tSel) {
    const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];
    tSel.innerHTML = years.map(y =>
      `<option value="${y}" ${y === now.getFullYear() ? 'selected' : ''}>${y}</option>`
    ).join('');
  }
}

function exportCSV(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(',')];
  rows.forEach(r => lines.push(r.map(esc).join(',')));
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`File ${filename} berhasil diunduh`);
}
