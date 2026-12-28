/* ================================================================
   UI-09 — INPUT PEMBAYARAN TUNAI (UC-07 / FR-1.9)
   ================================================================ */

initOwnerLayout('pembayaran-tunai', 'Keuangan', 'Pembayaran Tunai');

function initPembayaranTunai() {
  const phSel = document.getElementById('pt-penghuni');
  if (!DB.penghuni.length) {
    phSel.innerHTML = '<option value="">-- Belum ada penghuni --</option>';
  } else {
    phSel.innerHTML = '<option value="">-- Pilih penghuni --</option>' +
      DB.penghuni.map(p => `<option value="${p.id}">${escapeHTML(p.nama)} - Kamar ${escapeHTML(p.kamarNo || '—')}</option>`).join('');
  }

  document.getElementById('pt-tgl').value = todayISO();
  resetPtForm();
}

function onPtPenghuniChange() {
  const phId = Number(document.getElementById('pt-penghuni').value);
  const tgSel = document.getElementById('pt-tagihan');

  if (!phId) {
    tgSel.innerHTML = '<option value="">-- Pilih tagihan --</option>';
    updatePtSummary();
    return;
  }

  const unpaid = DB.tagihan.filter(t => t.phId === phId && t.sts !== 'Lunas');
  if (!unpaid.length) {
    tgSel.innerHTML = '<option value="">-- Tidak ada tagihan belum lunas --</option>';
  } else {
    tgSel.innerHTML = '<option value="">-- Pilih tagihan --</option>' +
      unpaid.map(t => `<option value="${t.id}">${escapeHTML(t.periode)} - sisa ${formatRupiah(getTagihanSisa(t))}</option>`).join('');
  }
  updatePtSummary();
}

function updatePtSummary() {
  const tgId = Number(document.getElementById('pt-tagihan').value);
  const rawJml = document.getElementById('pt-jumlah').value;
  const warnEl = document.getElementById('pt-warning');

  if (!tgId) {
    ['pt-s-total', 'pt-s-bayar', 'pt-s-terima', 'pt-s-sisa'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    document.getElementById('pt-s-status').innerHTML = '—';
    warnEl.style.display = 'none';
    return;
  }

  const t = DB.tagihan.find(x => x.id === tgId);
  if (!t) return;

  const sisaAwal = getTagihanSisa(t);
  const jml = Number(rawJml) || 0;
  const sisaAkhir = Math.max(0, sisaAwal - jml);

  document.getElementById('pt-s-total').textContent = formatRupiah(t.nominal);
  document.getElementById('pt-s-bayar').textContent = formatRupiah(t.bayar);
  document.getElementById('pt-s-terima').textContent = formatRupiah(jml);
  document.getElementById('pt-s-sisa').textContent = formatRupiah(sisaAkhir);
  document.getElementById('pt-s-status').innerHTML = renderBadge(sisaAkhir === 0 && jml > 0 ? 'Lunas' : 'Kurang Bayar');

  if (rawJml !== '' && (jml <= 0 || jml > sisaAwal)) {
    warnEl.textContent = 'Jumlah tidak boleh nol, negatif, atau melebihi sisa tagihan.';
    warnEl.style.display = 'block';
  } else {
    warnEl.style.display = 'none';
  }
}

async function savePembayaranTunai() {
  const phId = Number(document.getElementById('pt-penghuni').value);
  const tgId = Number(document.getElementById('pt-tagihan').value);
  const tgl = document.getElementById('pt-tgl').value;
  const jumlah = Number(document.getElementById('pt-jumlah').value);
  const errEl = document.getElementById('pt-error');

  if (!phId || !tgId || !tgl) {
    errEl.textContent = 'Penghuni, tagihan, dan tanggal bayar wajib diisi.';
    errEl.style.display = 'block';
    return;
  }

  const t = DB.tagihan.find(x => x.id === tgId);
  const sisa = getTagihanSisa(t);

  if (!jumlah || jumlah <= 0 || jumlah > sisa) {
    errEl.textContent = `Jumlah tidak boleh nol, negatif, atau melebihi sisa tagihan (${formatRupiah(sisa)}).`;
    errEl.style.display = 'block';
    return;
  }

  errEl.style.display = 'none';

  if (DB_CONNECTED) {
    const res = await apiSend('pembayaran.php', 'POST', { tgId, tgl, jumlah });
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }
    showToast('Pembayaran tunai berhasil disimpan.');
    resetPtForm();
    onPtPenghuniChange();
    return;
  }

  t.bayar = Number(t.bayar || 0) + jumlah;
  t.sts = t.bayar >= t.nominal ? 'Lunas' : 'Kurang Bayar';

  DB.pembayaran.push({
    id: nextId(),
    tgId: t.id,
    phId,
    tgl,
    metode: 'Tunai',
    jumlah,
    sts: 'Diterima',
    bukti: null,
    alasan: ''
  });

  saveDB();
  showToast('Pembayaran tunai berhasil disimpan.');
  resetPtForm();
  onPtPenghuniChange();
}

function resetPtForm() {
  document.getElementById('pt-penghuni').value = '';
  document.getElementById('pt-tagihan').innerHTML = '<option value="">-- Pilih tagihan --</option>';
  document.getElementById('pt-jumlah').value = '';
  document.getElementById('pt-error').style.display = 'none';
  updatePtSummary();
}

initAppData().then(initPembayaranTunai);
