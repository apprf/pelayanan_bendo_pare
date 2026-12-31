/*************************************************************************
 * 15. MODUL ASET DESA (SIMDESA - Permendagri No. 3 Tahun 2024)
 * Bersih tanpa fungsi duplikat.
 * Fitur:
 *   1. Pencarian anti-flicker (updateAsetTableOnly_) + Scan Live Camera AF
 *   2. Peminjaman & Serah Terima multi-item (keranjang) + No. HP + Alamat
 *   3. Tambah Aset otomatis (Kode Barang, NUP, Batch Jumlah, Ribuan, Lokasi)
 *   4. Detail Peminjaman lengkap (petugas pinjam/kembali + timestamp)
 *   5. Pagination (25/50/100), Cetak Label (QR/Barcode), Export/Cetak Arsip
 *************************************************************************/

window.asetState = window.asetState || {
  subTab: 'pinjam',
  search: '',
  filterKategori: 'ALL',
  filterStatus: 'ALL',
  page: 1,
  perPage: 25,
  selectedIds: [],
  loaded: false,
  pendingFiles: [],
  pinjamCart: [],
  serahCart: []
};

const ASET_AUTO_KODE_RULES_ = [
  { keywords: ['laptop', 'notebook'], kategori: 'Peralatan & Mesin', kode: '3.10.01.02.002' },
  { keywords: ['pc', 'komputer', 'desktop'], kategori: 'Peralatan & Mesin', kode: '3.10.01.02.001' },
  { keywords: ['printer', 'scanner', 'epson', 'canon'], kategori: 'Peralatan & Mesin', kode: '3.10.02.03.003' },
  { keywords: ['proyektor', 'infocus'], kategori: 'Peralatan & Mesin', kode: '3.06.01.01.011' },
  { keywords: ['sound', 'speaker', 'mic', 'amplifier', 'toa'], kategori: 'Peralatan & Mesin', kode: '3.06.01.02.001' },
  { keywords: ['motor', 'sepeda motor', 'honda', 'yamaha'], kategori: 'Peralatan & Mesin', kode: '3.02.01.04.001' },
  { keywords: ['mobil', 'ambulan', 'pick up', 'truk'], kategori: 'Peralatan & Mesin', kode: '3.02.01.01.001' },
  { keywords: ['kursi', 'meja', 'lemari', 'rak', 'loker', 'papan'], kategori: 'Peralatan & Mesin', kode: '3.05.02.01.001' },
  { keywords: ['ac', 'kipas', 'tv', 'kulkas', 'dispenser'], kategori: 'Peralatan & Mesin', kode: '3.05.02.04.001' },
  { keywords: ['timbangan', 'tensi', 'stetoskop', 'posyandu'], kategori: 'Peralatan & Mesin', kode: '3.07.01.01.001' },
  { keywords: ['tenda', 'terop', 'genset', 'pompa'], kategori: 'Peralatan & Mesin', kode: '3.05.01.05.001' },
  { keywords: ['tanah', 'lahan', 'lapangan', 'makam', 'tpu'], kategori: 'Tanah', kode: '2.01.01.01.001' },
  { keywords: ['gedung', 'kantor', 'balai', 'pendopo', 'polindes', 'pustu', 'gudang', 'kios', 'poskamling'], kategori: 'Gedung & Bangunan', kode: '4.01.01.01.001' },
  { keywords: ['jalan', 'paving', 'aspal', 'cor'], kategori: 'Jalan/Irigasi/Jaringan', kode: '5.01.01.01.001' },
  { keywords: ['jembatan'], kategori: 'Jalan/Irigasi/Jaringan', kode: '5.01.02.01.001' },
  { keywords: ['irigasi', 'saluran', 'drainase', 'talud', 'sumur', 'pipa'], kategori: 'Jalan/Irigasi/Jaringan', kode: '5.02.01.01.001' },
  { keywords: ['buku', 'perpustakaan', 'hadrah', 'gamelan', 'kesenian'], kategori: 'Aset Tetap Lainnya', kode: '6.01.01.01.001' },
  { keywords: ['konstruksi', 'pembangunan', 'renovasi', 'kdp'], kategori: 'Konstruksi dalam Pengerjaan', kode: '7.01.01.01.001' }
];

const ASET_KATEGORI_PREFIX_ = {
  'Tanah': '2.01.01.01.001',
  'Peralatan & Mesin': '3.05.01.01.001',
  'Gedung & Bangunan': '4.01.01.01.001',
  'Jalan/Irigasi/Jaringan': '5.01.01.01.001',
  'Aset Tetap Lainnya': '6.01.01.01.001',
  'Konstruksi dalam Pengerjaan': '7.01.01.01.001'
};

function getAsetData_() {
  if (!appData.aset) appData.aset = { master: [], pinjam: [], serah: [] };
  if (!Array.isArray(appData.aset.master)) appData.aset.master = [];
  if (!Array.isArray(appData.aset.pinjam)) appData.aset.pinjam = [];
  if (!Array.isArray(appData.aset.serah)) appData.aset.serah = [];
  return appData.aset;
}

function canManageAset_() {
  return currentUser?.role === 'admin_lengkap' || currentUser?.canManageAset !== false;
}
function canDeleteAset_() {
  return currentUser?.role === 'admin_lengkap' || Boolean(currentUser?.canDeleteAset);
}
function asetParseUrls_(raw) {
  return String(raw || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
}
function asetFormatRupiah_(num) {
  const n = Number(String(num || '0').replace(/[^\d.-]/g, '')) || 0;
  return 'Rp ' + n.toLocaleString('id-ID');
}

function asetNextNup_(kodeBarang) {
  const cleanKode = String(kodeBarang || '').trim();
  let maxNup = 0;
  getAsetData_().master.forEach(r => {
    if (String(r.kodeBarang || '').trim() === cleanKode) {
      const n = parseInt(String(r.nup || '0').replace(/\D/g, ''), 10) || 0;
      if (n > maxNup) maxNup = n;
    }
  });
  return String(maxNup + 1).padStart(3, '0');
}

function asetAutoFillKodeDariNama_(namaRaw) {
  const s = String(namaRaw || '').toLowerCase().trim();
  if (!s) return;
  const hit = ASET_AUTO_KODE_RULES_.find(r => r.keywords.some(k => s.includes(k)));
  const katEl = document.getElementById('asetInpKategori');
  const kodeEl = document.getElementById('asetInpKodeBarang');
  const nupEl = document.getElementById('asetInpNup');
  if (hit) {
    if (katEl) katEl.value = hit.kategori;
    if (kodeEl && !kodeEl.dataset.manual) kodeEl.value = hit.kode;
    if (nupEl && kodeEl) nupEl.value = asetNextNup_(kodeEl.value);
  }
}

function asetOnKategoriChange_(kat) {
  const kodeEl = document.getElementById('asetInpKodeBarang');
  const nupEl = document.getElementById('asetInpNup');
  if (kodeEl && !kodeEl.dataset.manual && ASET_KATEGORI_PREFIX_[kat]) {
    kodeEl.value = ASET_KATEGORI_PREFIX_[kat];
    if (nupEl) nupEl.value = asetNextNup_(kodeEl.value);
  }
}

function asetFormatRibuanInput_(el) {
  const digits = String(el.value || '').replace(/\D/g, '');
  el.value = digits ? Number(digits).toLocaleString('id-ID') : '';
  asetHitungHargaSatuan_();
}

function asetHitungHargaSatuan_() {
  const jml = Math.max(1, parseInt(document.getElementById('asetInpJumlah')?.value || '1', 10) || 1);
  const totalRaw = String(document.getElementById('asetInpNilaiTotal')?.value || '').replace(/\D/g, '');
  const total = Number(totalRaw) || 0;
  const infoEl = document.getElementById('asetInfoHargaSatuan');
  if (infoEl) {
    const satuan = jml > 0 ? Math.round(total / jml) : total;
    infoEl.textContent = jml > 1
      ? `Harga Satuan Otomatis: ${asetFormatRupiah_(satuan)} / unit (${jml} unit, NUP berurutan)`
      : `Total Nilai Perolehan: ${asetFormatRupiah_(total)}`;
  }
}

function asetPaginateRows_(rows) {
  const st = window.asetState;
  const total = rows.length;
  const perPage = Number(st.perPage) || 25;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  if (st.page > totalPages) st.page = totalPages;
  if (st.page < 1) st.page = 1;
  const start = (st.page - 1) * perPage;
  return { pageRows: rows.slice(start, start + perPage), total, start, perPage, totalPages };
}

function renderAsetPaginationBar_(pg) {
  return `
    <div class="p-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
      <div>Menampilkan <strong>${pg.total === 0 ? 0 : pg.start + 1}</strong>–<strong>${Math.min(pg.start + pg.perPage, pg.total)}</strong> dari <strong>${pg.total}</strong> data</div>
      <div class="flex items-center gap-1.5">
        <button type="button" ${window.asetState.page <= 1 ? 'disabled' : ''} onclick="window.asetState.page--; updateAsetTableOnly_();"
          class="px-2.5 py-1 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Prev</button>
        <span class="px-2 font-bold">Hal ${window.asetState.page} / ${pg.totalPages}</span>
        <button type="button" ${window.asetState.page >= pg.totalPages ? 'disabled' : ''} onclick="window.asetState.page++; updateAsetTableOnly_();"
          class="px-2.5 py-1 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Next</button>
      </div>
    </div>
  `;
}

// === LIVE CAMERA SCAN BARCODE / QR ===
function openAsetScannerModal_(onResultCallback) {
  window.__asetScanCallback = onResultCallback;
  openGlobalModal(`
    <div class="p-4 space-y-3 text-xs">
      <div class="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
          <i class="fa-solid fa-qrcode text-indigo-600"></i> Scan Barcode / QR (Live Camera)
        </h3>
        <button type="button" onclick="asetStopScanner_(); closeGlobalModal();" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      <div id="asetQrReader" class="w-full min-h-[240px] rounded-xl overflow-hidden bg-slate-900"></div>
      <div class="text-[11px] text-slate-500 text-center">Arahkan kamera ke stiker Barcode / QR Code pada fisik aset.</div>
    </div>
  `);

  setTimeout(() => {
    if (typeof Html5Qrcode === 'undefined') {
      if (typeof showToast === 'function') showToast('Library kamera belum termuat. Gunakan pencarian manual.', 'warning');
      return;
    }
    try {
      const qr = new Html5Qrcode('asetQrReader');
      window.__asetHtml5Qr = qr;
      qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 140 } },
        (decodedText) => {
          asetStopScanner_();
          closeGlobalModal();
          if (typeof window.__asetScanCallback === 'function') {
            window.__asetScanCallback(String(decodedText || '').trim());
          }
        },
        () => {}
      ).catch(err => {
        console.warn('Kamera scanner gagal dibuka:', err);
        if (typeof showToast === 'function') showToast('Tidak bisa mengakses kamera. Pastikan izin kamera aktif.', 'warning');
      });
    } catch (e) { console.warn(e); }
  }, 150);
}

function asetStopScanner_() {
  if (window.__asetHtml5Qr) {
    try { window.__asetHtml5Qr.stop().catch(() => {}); } catch (e) {}
    window.__asetHtml5Qr = null;
  }
}

function asetScanToSearch_() {
  openAsetScannerModal_((code) => {
    window.asetState.search = code;
    window.asetState.page = 1;
    const inp = document.getElementById('asetSearchInput');
    if (inp) inp.value = code;
    updateAsetTableOnly_();
    if (typeof showToast === 'function') showToast('Hasil scan: ' + code, 'success');
  });
}

// === RENDER UTAMA ===
function renderAsetDesaView() {
  const data = getAsetData_();
  const st = window.asetState;

  if (!st.loaded && typeof loadAsetData === 'function') {
    st.loaded = true;
    setTimeout(() => loadAsetData(false), 150);
  }

  const totalNilai = data.master.reduce((sum, r) => sum + (Number(String(r.nilaiPerolehan || '0').replace(/[^\d.-]/g, '')) || 0), 0);
  const cntTersedia = data.master.filter(r => (r.statusKetersediaan || 'Tersedia') === 'Tersedia').length;
  const cntDipinjam = data.master.filter(r => r.statusKetersediaan === 'Dipinjam').length;
  const cntDitempatkan = data.master.filter(r => r.statusKetersediaan === 'Ditempatkan').length;

  let contentHtml = '';
  if (st.subTab === 'master') contentHtml = renderAsetMasterTab_(data);
  else if (st.subTab === 'serah') contentHtml = renderAsetSerahTab_(data);
  else contentHtml = renderAsetPinjamTab_(data);

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <i class="fa-solid fa-boxes-stacked text-indigo-600"></i> Inventaris & Aset Desa
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">Sesuai Permendagri No. 3 Tahun 2024 • Mendukung Multi-Lampiran & Label Barcode/QR</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="if(typeof loadAsetData==='function') loadAsetData(true);"
            class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i class="fa-solid fa-rotate"></i> Tarik Data
          </button>
          <button type="button" onclick="openAsetCetakExportArsipModal_()"
            class="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i class="fa-solid fa-print"></i> Cetak / Export Arsip
          </button>
          <button type="button" onclick="openAsetCetakLabelModal()"
            class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i class="fa-solid fa-barcode"></i> Cetak Label${st.selectedIds.length > 0 ? ` (${st.selectedIds.length})` : ''}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5"><div class="text-slate-500 font-bold">Total Aset</div><div class="text-xl font-extrabold text-slate-900 mt-1">${data.master.length}</div></div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5"><div class="text-slate-500 font-bold">Total Nilai</div><div class="text-base font-extrabold text-indigo-700 mt-1">${asetFormatRupiah_(totalNilai)}</div></div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5"><div class="text-slate-500 font-bold">Tersedia</div><div class="text-xl font-extrabold text-emerald-700 mt-1">${cntTersedia}</div></div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5"><div class="text-slate-500 font-bold">Dipinjam</div><div class="text-xl font-extrabold text-amber-600 mt-1">${cntDipinjam}</div></div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5"><div class="text-slate-500 font-bold">Ditempatkan</div><div class="text-xl font-extrabold text-sky-700 mt-1">${cntDitempatkan}</div></div>
      </div>

      <div class="flex flex-wrap gap-1.5">
        ${[
          { id: 'pinjam', label: 'Peminjaman Barang', icon: 'fa-hand-holding' },
          { id: 'master', label: 'Daftar Aset (Master)', icon: 'fa-list-check' },
          { id: 'serah', label: 'Aset Diserahkan / Ditempatkan', icon: 'fa-building-user' }
        ].map(t => `
          <button type="button" onclick="window.asetState.subTab='${t.id}'; window.asetState.page=1; renderApp();"
            class="px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition ${
              st.subTab === t.id ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }">
            <i class="fa-solid ${t.icon}"></i> ${t.label}
          </button>
        `).join('')}
      </div>

      ${contentHtml}
    </div>
  `;
}

function getFilteredAsetMaster_() {
  const st = window.asetState;
  const q = String(st.search || '').toLowerCase().trim();
  return getAsetData_().master.filter(r => {
    if (st.filterStatus !== 'ALL' && (r.statusKetersediaan || 'Tersedia') !== st.filterStatus) return false;
    if (st.filterKategori !== 'ALL' && r.kategori !== st.filterKategori) return false;
    if (q && !`${r.namaBarang || ''} ${r.kodeLabel || ''} ${r.lokasiSaatIni || ''} ${r.kategori || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

// === RENDER TABEL SAJA (ANTI-FLICKER) ===
function updateAsetTableOnly_() {
  const st = window.asetState;
  const tbody = document.getElementById('asetTableBody');
  const footer = document.getElementById('asetTableFooter');
  if (!tbody || !footer) return;

  const data = getAsetData_();
  const canEdit = canManageAset_();
  const canDel = canDeleteAset_();
  const q = String(st.search || '').toLowerCase().trim();

  if (st.subTab === 'master') {
    const rows = getFilteredAsetMaster_();
    const pg = asetPaginateRows_(rows);
    tbody.innerHTML = pg.pageRows.length === 0 ? `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Belum ada data aset.</td></tr>` : pg.pageRows.map(r => {
      const checked = st.selectedIds.includes(r.id);
      const urls = asetParseUrls_(r.fotoPath);
      const status = r.statusKetersediaan || 'Tersedia';
      return `
        <tr class="hover:bg-slate-50">
          <td class="px-3 py-2.5"><input type="checkbox" ${checked ? 'checked' : ''} onchange="asetToggleSelectId_('${escapeHtml(r.id)}', this.checked)" /></td>
          <td class="px-3 py-2.5">
            <div class="font-bold text-slate-900">${escapeHtml(r.namaBarang || '-')}</div>
            <div class="text-[10px] font-mono text-indigo-700">${escapeHtml(r.kodeLabel || r.kodeBarang || '-')} ${urls.length > 0 ? `• <span class="text-emerald-700">${urls.length} lampiran</span>` : ''}</div>
          </td>
          <td class="px-3 py-2.5"><div>${escapeHtml(r.kategori || '-')}</div><div class="text-[10px] text-slate-500">${escapeHtml(r.asalPerolehan || '-')} (${escapeHtml(r.tahunPerolehan || '-')})</div></td>
          <td class="px-3 py-2.5"><div class="font-bold">${asetFormatRupiah_(r.nilaiPerolehan)}</div><div class="text-[10px] text-slate-500">${escapeHtml(r.kondisi || 'Baik')}</div></td>
          <td class="px-3 py-2.5">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${status === 'Tersedia' ? 'bg-emerald-100 text-emerald-800' : (status === 'Dipinjam' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800')}">${escapeHtml(status)}</span>
            <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(r.lokasiSaatIni || 'Kantor Desa')}</div>
          </td>
          <td class="px-3 py-2.5">
            <div class="flex flex-wrap justify-center gap-1">
              <button type="button" onclick="openAsetDetailModal('${escapeHtml(r.id)}')" class="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 text-[10px] font-bold">Detail</button>
              <button type="button" onclick="openAsetCetakLabelModal(['${escapeHtml(r.id)}'])" class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-bold">Label</button>
              ${canEdit ? `<button type="button" onclick="openAsetMasterModal('${escapeHtml(r.id)}')" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-bold">Edit</button>` : ''}
              ${canDel ? `<button type="button" onclick="asetHapusRow_('master','${escapeHtml(r.id)}','${escapeHtml(r.namaBarang)}')" class="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[10px] font-bold">Hapus</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
    footer.innerHTML = renderAsetPaginationBar_(pg);
    return;
  }

  if (st.subTab === 'pinjam') {
    const rows = data.pinjam.filter(p => !q || `${p.namaBarang || ''} ${p.kodeLabel || ''} ${p.peminjamNama || ''} ${p.peminjamNoHp || ''}`.toLowerCase().includes(q));
    const pg = asetPaginateRows_(rows);
    tbody.innerHTML = pg.pageRows.length === 0 ? `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Belum ada data peminjaman.</td></tr>` : pg.pageRows.map(p => {
      const urls = asetParseUrls_(p.lampiranPath);
      return `
        <tr class="hover:bg-slate-50">
          <td class="px-3 py-2.5"><div class="font-bold">${escapeHtml(p.namaBarang || '-')}</div><div class="text-[10px] font-mono text-slate-500">${escapeHtml(p.kodeLabel || '-')}</div></td>
          <td class="px-3 py-2.5"><div class="font-bold">${escapeHtml(p.peminjamNama || '-')}</div><div class="text-[10px] text-slate-500">${p.peminjamNoHp ? escapeHtml(p.peminjamNoHp) + ' • ' : ''}${escapeHtml(p.keperluan || '-')}</div></td>
          <td class="px-3 py-2.5"><div>${escapeHtml(p.tglPinjam || '-')}</div><div class="text-[10px] text-slate-500">Rencana: ${escapeHtml(p.tglRencanaKembali || '-')}</div></td>
          <td class="px-3 py-2.5">
            ${urls.length > 0 ? `<button type="button" onclick="openAsetLampiranModal_('Bukti Peminjaman - ${escapeHtml(p.namaBarang)}', '${escapeHtml(p.lampiranPath)}')" class="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 text-[10px] font-bold">${urls.length} berkas</button>` : `<span class="text-[10px] text-slate-400">-</span>`}
          </td>
          <td class="px-3 py-2.5 space-y-1">
            <div><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'Dikembalikan' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${escapeHtml(p.status || 'Dipinjam')}</span></div>
            <button type="button" onclick="openAsetPinjamDetailModal_('${escapeHtml(p.id)}')" class="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold">Detail</button>
          </td>
          <td class="px-3 py-2.5 text-center">
            ${canEdit && p.status !== 'Dikembalikan' ? `<button type="button" onclick="asetKembalikanBarang_('${escapeHtml(p.id)}')" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">Kembalikan</button>` : `<span class="text-[10px] text-slate-400">${escapeHtml(p.tglKembaliAktual || '-')}</span>`}
          </td>
        </tr>
      `;
    }).join('');
    footer.innerHTML = renderAsetPaginationBar_(pg);
    return;
  }

  const rows = data.serah.filter(s => !q || `${s.namaBarang || ''} ${s.kodeLabel || ''} ${s.penerimaUnit || ''} ${s.penanggungJawab || ''} ${s.alamatUnit || ''}`.toLowerCase().includes(q));
  const pg = asetPaginateRows_(rows);
  tbody.innerHTML = pg.pageRows.length === 0 ? `<tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">Belum ada aset diserahkan.</td></tr>` : pg.pageRows.map(s => {
    const urls = asetParseUrls_(s.lampiranPath);
    return `
      <tr class="hover:bg-slate-50">
        <td class="px-3 py-2.5"><div class="font-bold">${escapeHtml(s.namaBarang || '-')}</div><div class="text-[10px] font-mono text-slate-500">${escapeHtml(s.kodeLabel || '-')}</div></td>
        <td class="px-3 py-2.5"><div class="font-bold">${escapeHtml(s.penerimaUnit || '-')}</div><div class="text-[10px] text-slate-500">PJ: ${escapeHtml(s.penanggungJawab || '-')}${s.alamatUnit ? ' • ' + escapeHtml(s.alamatUnit) : ''}</div></td>
        <td class="px-3 py-2.5"><div>${escapeHtml(s.nomorBap || '-')}</div>${urls.length > 0 ? `<button type="button" onclick="openAsetLampiranModal_('BAST - ${escapeHtml(s.namaBarang)}', '${escapeHtml(s.lampiranPath)}')" class="text-[10px] text-emerald-700 font-bold underline">${urls.length} berkas BAST</button>` : `<div class="text-[10px] text-slate-400">0 berkas</div>`}</td>
        <td class="px-3 py-2.5"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'Ditarik Kembali' ? 'bg-slate-200 text-slate-700' : 'bg-sky-100 text-sky-800'}">${escapeHtml(s.status || 'Aktif Ditempatkan')}</span></td>
        <td class="px-3 py-2.5 text-center">
          ${canEdit && s.status !== 'Ditarik Kembali' ? `<button type="button" onclick="asetTarikKembali_('${escapeHtml(s.id)}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[10px] font-bold">Tarik Kembali</button>` : `<span class="text-[10px] text-slate-400">${escapeHtml(s.tglTarik || '-')}</span>`}
        </td>
      </tr>
    `;
  }).join('');
  footer.innerHTML = renderAsetPaginationBar_(pg);
}
window.updateAsetTableOnly_ = updateAsetTableOnly_;

function openAsetPinjamDetailModal_(pinjamId) {
  const p = getAsetData_().pinjam.find(x => x.id === pinjamId);
  if (!p) return;
  const urls = asetParseUrls_(p.lampiranPath);
  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <div class="flex justify-between items-start border-b border-slate-100 pb-2">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">Detail Peminjaman</h3>
          <div class="font-mono text-indigo-700">${escapeHtml(p.kodeLabel || '-')} • ${escapeHtml(p.namaBarang || '-')}</div>
        </div>
        <button type="button" onclick="closeGlobalModal()" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      <div class="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl">
        <div>Peminjam: <strong>${escapeHtml(p.peminjamNama || '-')}</strong></div>
        <div>No. HP: <strong>${escapeHtml(p.peminjamNoHp || '-')}</strong></div>
        <div>Keperluan: <strong>${escapeHtml(p.keperluan || '-')}</strong></div>
        <div>Status: <strong>${escapeHtml(p.status || 'Dipinjam')}</strong></div>
        <div>Tgl Pinjam: <strong>${escapeHtml(p.tglPinjam || '-')}</strong></div>
        <div>Rencana Kembali: <strong>${escapeHtml(p.tglRencanaKembali || '-')}</strong></div>
        <div>Kembali Aktual: <strong>${escapeHtml(p.tglKembaliAktual || '-')}</strong></div>
        <div>Kondisi Kembali: <strong>${escapeHtml(p.kondisiKembali || '-')}</strong></div>
      </div>
      <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-1">
        <div>Dipinjamkan oleh: <strong>${escapeHtml(p.petugas || '-')}</strong> • <span class="text-slate-600">${escapeHtml(p.waktuPinjam || p.tglPinjam || '-')}</span></div>
        <div>Diterima kembali oleh: <strong>${escapeHtml(p.petugasKembali || '-')}</strong> • <span class="text-slate-600">${escapeHtml(p.waktuKembali || p.tglKembaliAktual || '-')}</span></div>
      </div>
      <div>
        <div class="font-bold mb-1">Lampiran / Bukti (${urls.length})</div>
        ${urls.length === 0 ? `<div class="text-slate-400">Belum ada lampiran.</div>` : `<div class="space-y-1">${urls.map((u, i) => `<a href="${escapeHtml(u)}" target="_blank" class="block px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-semibold hover:underline">Lampiran ${i + 1}</a>`).join('')}</div>`}
      </div>
    </div>
  `);
}

function renderAsetMasterTab_(data) {
  const st = window.asetState;
  const canEdit = canManageAset_();
  setTimeout(() => updateAsetTableOnly_(), 0);
  return `
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1">
            <input id="asetSearchInput" type="text" value="${escapeHtml(st.search)}"
              oninput="window.asetState.search=this.value; window.asetState.page=1; updateAsetTableOnly_();"
              placeholder="Cari kode label / nama barang..." class="px-3 py-2 rounded-xl border border-slate-300 w-52" />
            <button type="button" onclick="asetScanToSearch_()" title="Scan Barcode / QR"
              class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 border border-slate-300">
              <i class="fa-solid fa-qrcode"></i>
            </button>
          </div>
          <select onchange="window.asetState.filterKategori=this.value; window.asetState.page=1; updateAsetTableOnly_();" class="px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-bold">
            <option value="ALL">Semua Kategori</option>
            ${['Tanah', 'Peralatan & Mesin', 'Gedung & Bangunan', 'Jalan/Irigasi/Jaringan', 'Aset Tetap Lainnya', 'Konstruksi dalam Pengerjaan']
              .map(k => `<option value="${k}" ${st.filterKategori === k ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
          <select onchange="window.asetState.filterStatus=this.value; window.asetState.page=1; updateAsetTableOnly_();" class="px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-bold">
            <option value="ALL">Semua Status</option>
            <option value="Tersedia" ${st.filterStatus === 'Tersedia' ? 'selected' : ''}>Tersedia</option>
            <option value="Dipinjam" ${st.filterStatus === 'Dipinjam' ? 'selected' : ''}>Dipinjam</option>
            <option value="Ditempatkan" ${st.filterStatus === 'Ditempatkan' ? 'selected' : ''}>Ditempatkan</option>
            <option value="Dihapuskan" ${st.filterStatus === 'Dihapuskan' ? 'selected' : ''}>Dihapuskan</option>
          </select>
          <select onchange="window.asetState.perPage=Number(this.value)||25; window.asetState.page=1; updateAsetTableOnly_();" class="px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-bold">
            <option value="25" ${st.perPage === 25 ? 'selected' : ''}>25 / hal</option>
            <option value="50" ${st.perPage === 50 ? 'selected' : ''}>50 / hal</option>
            <option value="100" ${st.perPage === 100 ? 'selected' : ''}>100 / hal</option>
          </select>
        </div>
        ${canEdit ? `
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="asetMuatContohData_()" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold inline-flex items-center gap-1.5">
              <i class="fa-solid fa-flask"></i> Muat Contoh Data (30)
            </button>
            <button type="button" onclick="openAsetMasterModal()" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5">
              <i class="fa-solid fa-plus"></i> Tambah Aset
            </button>
          </div>
        ` : ''}
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
            <tr>
              <th class="px-3 py-2.5 w-8"><input type="checkbox" onclick="window.asetState.selectedIds=this.checked?getFilteredAsetMaster_().map(r=>r.id):[]; updateAsetTableOnly_();" /></th>
              <th class="px-3 py-2.5">Kode Label / Nama</th>
              <th class="px-3 py-2.5">Kategori / Asal</th>
              <th class="px-3 py-2.5">Nilai / Kondisi</th>
              <th class="px-3 py-2.5">Status / Lokasi</th>
              <th class="px-3 py-2.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody id="asetTableBody" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
      <div id="asetTableFooter"></div>
    </div>
  `;
}

function renderAsetPinjamTab_(data) {
  const st = window.asetState;
  const canEdit = canManageAset_();
  setTimeout(() => updateAsetTableOnly_(), 0);
  return `
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <div class="font-extrabold text-slate-900 mr-2">Riwayat Peminjaman Sementara</div>
          <div class="flex items-center gap-1">
            <input id="asetSearchInput" type="text" value="${escapeHtml(st.search)}"
              oninput="window.asetState.search=this.value; window.asetState.page=1; updateAsetTableOnly_();"
              placeholder="Cari barang / peminjam..." class="px-3 py-2 rounded-xl border border-slate-300 w-48" />
            <button type="button" onclick="asetScanToSearch_()" title="Scan Barcode / QR"
              class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 border border-slate-300">
              <i class="fa-solid fa-qrcode"></i>
            </button>
          </div>
          <select onchange="window.asetState.perPage=Number(this.value)||25; window.asetState.page=1; updateAsetTableOnly_();" class="px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-bold">
            <option value="25" ${st.perPage === 25 ? 'selected' : ''}>25 / hal</option>
            <option value="50" ${st.perPage === 50 ? 'selected' : ''}>50 / hal</option>
            <option value="100" ${st.perPage === 100 ? 'selected' : ''}>100 / hal</option>
          </select>
        </div>
        ${canEdit ? `<button type="button" onclick="openAsetPinjamModal()" class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold">+ Catat Peminjaman</button>` : ''}
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
            <tr><th class="px-3 py-2.5">Barang / Label</th><th class="px-3 py-2.5">Peminjam / No. HP</th><th class="px-3 py-2.5">Tgl Pinjam / Rencana</th><th class="px-3 py-2.5">Bukti</th><th class="px-3 py-2.5">Status</th><th class="px-3 py-2.5 text-center">Aksi</th></tr>
          </thead>
          <tbody id="asetTableBody" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
      <div id="asetTableFooter"></div>
    </div>
  `;
}

function renderAsetSerahTab_(data) {
  const st = window.asetState;
  const canEdit = canManageAset_();
  setTimeout(() => updateAsetTableOnly_(), 0);
  return `
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <div class="font-extrabold text-slate-900 mr-2">Aset Diserahkan / Ditempatkan</div>
          <div class="flex items-center gap-1">
            <input id="asetSearchInput" type="text" value="${escapeHtml(st.search)}"
              oninput="window.asetState.search=this.value; window.asetState.page=1; updateAsetTableOnly_();"
              placeholder="Cari unit / PJ / barang..." class="px-3 py-2 rounded-xl border border-slate-300 w-48" />
            <button type="button" onclick="asetScanToSearch_()" title="Scan Barcode / QR"
              class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 border border-slate-300">
              <i class="fa-solid fa-qrcode"></i>
            </button>
          </div>
          <select onchange="window.asetState.perPage=Number(this.value)||25; window.asetState.page=1; updateAsetTableOnly_();" class="px-2.5 py-2 rounded-xl border border-slate-300 bg-slate-50 font-bold">
            <option value="25" ${st.perPage === 25 ? 'selected' : ''}>25 / hal</option>
            <option value="50" ${st.perPage === 50 ? 'selected' : ''}>50 / hal</option>
            <option value="100" ${st.perPage === 100 ? 'selected' : ''}>100 / hal</option>
          </select>
        </div>
        ${canEdit ? `<button type="button" onclick="openAsetSerahModal()" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold">+ Serahkan Aset</button>` : ''}
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
            <tr><th class="px-3 py-2.5">Barang / Label</th><th class="px-3 py-2.5">Unit Penerima / PJ / Alamat</th><th class="px-3 py-2.5">No. BAST / Lampiran</th><th class="px-3 py-2.5">Status</th><th class="px-3 py-2.5 text-center">Aksi</th></tr>
          </thead>
          <tbody id="asetTableBody" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
      <div id="asetTableFooter"></div>
    </div>
  `;
}

// === MULTI-FOTO / MULTI-LAMPIRAN ===
function renderAsetMultiUploadWidget_() {
  return `
    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
      <div class="text-[11px] font-bold text-slate-700">Foto / Lampiran (Bisa lebih dari 1 berkas)</div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="document.getElementById('asetInputLive').click()" class="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold"><i class="fa-solid fa-camera"></i> Foto Live / Kamera</button>
        <button type="button" onclick="document.getElementById('asetInputHp').click()" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold"><i class="fa-solid fa-mobile-screen"></i> Aplikasi HP</button>
        <button type="button" onclick="document.getElementById('asetInputFile').click()" class="px-2.5 py-1.5 rounded-lg bg-white text-slate-700 border border-slate-300 text-[11px] font-bold"><i class="fa-solid fa-paperclip"></i> Pilih File (Multiple)</button>
        <input id="asetInputLive" type="file" accept="image/*" capture="environment" class="hidden" onchange="asetHandleFileSelect_(event)" />
        <input id="asetInputHp" type="file" accept="image/*" capture="environment" class="hidden" onchange="asetHandleFileSelect_(event)" />
        <input id="asetInputFile" type="file" accept="image/*,.pdf" multiple class="hidden" onchange="asetHandleFileSelect_(event)" />
      </div>
      <div id="asetPendingPreview" class="flex flex-wrap gap-2 pt-1"></div>
    </div>
  `;
}

function asetHandleFileSelect_(e) {
  const files = Array.from(e.target.files || []);
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      window.asetState.pendingFiles.push({ name: file.name, mimeType: file.type || 'image/jpeg', dataUrl: reader.result });
      asetRenderPendingPreview_();
    };
    reader.readAsDataURL(file);
  });
  e.target.value = '';
}

function asetRenderPendingPreview_() {
  const box = document.getElementById('asetPendingPreview');
  if (!box) return;
  box.innerHTML = window.asetState.pendingFiles.map((f, idx) => `
    <div class="relative px-2 py-1 rounded-lg bg-white border border-slate-300 text-[10px] font-semibold flex items-center gap-1.5">
      <span class="truncate max-w-[120px]">${escapeHtml(f.name)}</span>
      <button type="button" onclick="window.asetState.pendingFiles.splice(${idx},1); asetRenderPendingPreview_();" class="text-rose-600 font-bold">&times;</button>
    </div>
  `).join('');
}

async function asetUploadPendingFilesBackground_(tabKey, idVal, existingUrls = []) {
  const files = [...window.asetState.pendingFiles];
  window.asetState.pendingFiles = [];
  if (files.length === 0) return;

  const uploadedUrls = [...existingUrls];
  for (const f of files) {
    try {
      const res = await postToGasDirect({
        action: 'aset_upload_file',
        fileName: `${tabKey}_${idVal}_${f.name}`,
        mimeType: f.mimeType,
        base64Data: f.dataUrl
      });
      if (res && res.status === 'success' && res.url) uploadedUrls.push(res.url);
    } catch (err) {
      console.error('Upload lampiran aset gagal:', err);
    }
  }
  await postToGasDirect({ action: 'aset_update_lampiran', tabKey, id: idVal, urls: uploadedUrls });
  const targetArr = getAsetData_()[tabKey] || [];
  const row = targetArr.find(x => x.id === idVal);
  if (row) {
    if (tabKey === 'serah' || tabKey === 'pinjam') row.lampiranPath = uploadedUrls.join('\n');
    else row.fotoPath = uploadedUrls.join('\n');
  }
  if (typeof saveLocalCache === 'function') saveLocalCache();
  if (typeof renderApp === 'function') renderApp();
}

function openAsetLampiranModal_(title, rawUrls) {
  const urls = asetParseUrls_(rawUrls);
  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs max-h-[80vh] overflow-y-auto">
      <div class="flex justify-between items-center border-b border-slate-100 pb-2">
        <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(title)}</h3>
        <button type="button" onclick="closeGlobalModal()" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      ${urls.length === 0 ? `<div class="text-slate-400">Belum ada lampiran.</div>` : `<div class="space-y-1.5">${urls.map((u, i) => `<a href="${escapeHtml(u)}" target="_blank" class="block px-3 py-2 rounded-xl bg-sky-50 text-sky-700 font-bold hover:underline"><i class="fa-solid fa-up-right-from-square mr-1.5"></i> Buka Lampiran ${i + 1}</a>`).join('')}</div>`}
    </div>
  `);
}

// === MODAL FORM MASTER ASET (AUTO-KODE, NUP, BATCH JUMLAH, FORMAT RIBUAN, LOKASI) ===
function openAsetMasterModal(id = '') {
  window.asetState.pendingFiles = [];
  const ex = id ? (getAsetData_().master.find(x => x.id === id) || {}) : {};
  const initNilai = ex.nilaiPerolehan ? Number(String(ex.nilaiPerolehan).replace(/\D/g, '')).toLocaleString('id-ID') : '';
  openGlobalModal(`
    <form onsubmit="submitAsetMaster_(event, '${escapeHtml(id)}')" class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <h3 class="text-sm font-extrabold text-slate-900">${id ? 'Edit Aset Desa' : 'Tambah Aset Desa'}</h3>
      <div>
        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Nama Barang (Otomatis mengisi Kategori & Kode Barang)</label>
        <input name="namaBarang" required value="${escapeHtml(ex.namaBarang || '')}"
          oninput="if(!'${id}') asetAutoFillKodeDariNama_(this.value)"
          placeholder="Contoh: Laptop Asus Vivobook / Printer Epson / Kursi Rapat" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Kategori</label>
          <select id="asetInpKategori" name="kategori" onchange="asetOnKategoriChange_(this.value)" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
            ${['Peralatan & Mesin', 'Tanah', 'Gedung & Bangunan', 'Jalan/Irigasi/Jaringan', 'Aset Tetap Lainnya', 'Konstruksi dalam Pengerjaan'].map(k => `<option ${ex.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Tahun Perolehan</label>
          <input name="tahunPerolehan" value="${escapeHtml(ex.tahunPerolehan || new Date().getFullYear())}" placeholder="Contoh: 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div class="col-span-2">
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Kode Barang (Otomatis / Edit manual)</label>
          <input id="asetInpKodeBarang" name="kodeBarang" required value="${escapeHtml(ex.kodeBarang || '3.05.01.01.001')}"
            oninput="this.dataset.manual='1'; const n=document.getElementById('asetInpNup'); if(n && !'${id}') n.value=asetNextNup_(this.value);"
            placeholder="Contoh: 3.10.01.02.002" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">NUP Awal</label>
          <input id="asetInpNup" name="nup" value="${escapeHtml(ex.nup || asetNextNup_(ex.kodeBarang || '3.05.01.01.001'))}" placeholder="001" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" />
        </div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Jumlah Barang</label>
          <input id="asetInpJumlah" name="jumlahBarang" type="number" min="1" value="1" ${id ? 'disabled' : ''} oninput="asetHitungHargaSatuan_()" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="col-span-2">
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Total Harga / Nilai Perolehan (Rp)</label>
          <input id="asetInpNilaiTotal" name="nilaiPerolehan" value="${escapeHtml(initNilai)}" oninput="asetFormatRibuanInput_(this)"
            placeholder="Contoh: 8.500.000" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
        </div>
      </div>
      <div id="asetInfoHargaSatuan" class="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg">Total Nilai Perolehan: ${asetFormatRupiah_(ex.nilaiPerolehan || 0)}</div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Asal Perolehan</label>
          <select name="asalPerolehan" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
            ${['APBDes (DD)', 'APBDes (ADD)', 'APBDes (PADes)', 'Hibah', 'Kekayaan Asli Desa', 'Perolehan Lain yang Sah'].map(a => `<option ${ex.asalPerolehan === a ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Kondisi</label>
          <select name="kondisi" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
            ${['Baik', 'Rusak Ringan', 'Rusak Berat'].map(c => `<option ${ex.kondisi === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Lokasi Saat Ini</label>
          <input name="lokasiSaatIni" value="${escapeHtml(ex.lokasiSaatIni || 'Kantor Desa')}" placeholder="Contoh: Kantor Desa / Ruang Rapat / Gudang" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Tanggal Bukti Perolehan</label>
          <input name="tglBukti" type="date" value="${escapeHtml(ex.tglBukti || new Date().toISOString().slice(0, 10))}" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
      </div>
      <div>
        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">No. Kwitansi / BPKB / Sertifikat</label>
        <input name="nomorBukti" value="${escapeHtml(ex.nomorBukti || '')}" placeholder="Contoh: KWT/2026/001" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      <div>
        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Merk / Tipe / Ukuran / Nomor Seri</label>
        <input name="catatan" value="${escapeHtml(ex.catatan || '')}" placeholder="Contoh: Asus Vivobook 14, SN: ABC123456" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      ${renderAsetMultiUploadWidget_()}
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold">Simpan Aset</button>
      </div>
    </form>
  `);
}

async function submitAsetMaster_(e, editId) {
  e.preventDefault();
  const data = getAsetData_();
  const fd = new FormData(e.target);
  const raw = {};
  fd.forEach((v, k) => { raw[k] = String(v || '').trim(); });

  const totalNilai = Number(String(raw.nilaiPerolehan || '0').replace(/\D/g, '')) || 0;
  const jumlah = editId ? 1 : Math.max(1, parseInt(raw.jumlahBarang || '1', 10) || 1);
  const hargaSatuan = Math.round(totalNilai / jumlah);
  const startNup = parseInt(String(raw.nup || '1').replace(/\D/g, ''), 10) || 1;
  delete raw.jumlahBarang;

  const existingUrls = editId ? asetParseUrls_((data.master.find(x => x.id === editId) || {}).fotoPath) : [];
  closeGlobalModal();

  let firstRecId = editId || '';
  for (let i = 0; i < jumlah; i++) {
    const nupStr = String(startNup + i).padStart(3, '0');
    const ex = (editId && i === 0) ? (data.master.find(x => x.id === editId) || {}) : {};
    const rec = { ...ex, ...raw };
    rec.id = (editId && i === 0) ? editId : (`AST-${Date.now()}-${i}`);
    if (!firstRecId) firstRecId = rec.id;
    rec.nup = nupStr;
    rec.nilaiPerolehan = String(hargaSatuan);
    rec.kodeLabel = `${rec.kodeBarang}-${nupStr}-${rec.tahunPerolehan || new Date().getFullYear()}`;
    rec.statusKetersediaan = rec.statusKetersediaan || 'Tersedia';
    rec.lokasiSaatIni = rec.lokasiSaatIni || 'Kantor Desa';

    const idx = data.master.findIndex(x => x.id === rec.id);
    if (idx >= 0) data.master[idx] = rec; else data.master.unshift(rec);
    const res = await postToGasDirect({ action: 'aset_save_row', tabKey: 'master', record: rec });
    if (res && res.status === 'success') {
      if (typeof showToast === 'function') showToast(`Berhasil disimpan ke Cloud/Sheets: ${rec.namaBarang} (${rec.kodeLabel})`, 'success');
    } else {
      if (typeof showToast === 'function') showToast(`Gagal menyimpan ke Cloud/Sheets: ${(res && res.message) || 'Cek koneksi / deploy backend'}`, 'error');
    }
  }

  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  if (firstRecId) asetUploadPendingFilesBackground_('master', firstRecId, existingUrls);
}

// === KOMPONEN MULTI-ITEM PENCARIAN + SCAN ===
function renderAsetCartPicker_(cartKey) {
  return `
    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
      <div class="text-[11px] font-bold text-slate-700">Cari & Pilih Barang (Bisa lebih dari 1 item)</div>
      <div class="flex items-center gap-1.5">
        <input type="text" oninput="asetSearchCartItems_('${cartKey}', this.value)" placeholder="Ketik Nama Barang / Kode Label..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
        <button type="button" onclick="openAsetScannerModal_(code => asetAddToCartByCode_('${cartKey}', code))" class="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1">
          <i class="fa-solid fa-qrcode"></i> Scan
        </button>
      </div>
      <div id="asetCartSearchResults_${cartKey}" class="max-h-36 overflow-y-auto space-y-1"></div>
      <div id="asetCartList_${cartKey}" class="space-y-1 pt-1 border-t border-slate-200"></div>
    </div>
  `;
}

function asetSearchCartItems_(cartKey, q) {
  const box = document.getElementById('asetCartSearchResults_' + cartKey);
  if (!box) return;
  const term = String(q || '').toLowerCase().trim();
  const cart = window.asetState[cartKey] || [];
  const cartIds = new Set(cart.map(c => c.id));
  const matches = getAsetData_().master.filter(r =>
    (r.statusKetersediaan || 'Tersedia') === 'Tersedia' &&
    !cartIds.has(r.id) &&
    (!term || `${r.namaBarang || ''} ${r.kodeLabel || ''}`.toLowerCase().includes(term))
  ).slice(0, 6);
  box.innerHTML = matches.map(r => `
    <button type="button" onclick="asetAddToCart_('${cartKey}', '${escapeHtml(r.id)}')"
      class="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 flex justify-between items-center text-[11px]">
      <span><strong>${escapeHtml(r.namaBarang)}</strong> <span class="font-mono text-slate-500">(${escapeHtml(r.kodeLabel)})</span></span>
      <span class="text-indigo-600 font-bold">+ Pilih</span>
    </button>
  `).join('');
}

function asetAddToCart_(cartKey, asetId) {
  const aset = getAsetData_().master.find(r => r.id === asetId);
  if (!aset) return;
  const cart = window.asetState[cartKey];
  if (!cart.some(c => c.id === asetId)) cart.push({ id: aset.id, kodeLabel: aset.kodeLabel, namaBarang: aset.namaBarang });
  asetRenderCart_(cartKey);
  asetSearchCartItems_(cartKey, '');
}

function asetAddToCartByCode_(cartKey, code) {
  const cLow = String(code || '').toLowerCase().trim();
  const aset = getAsetData_().master.find(r =>
    (r.statusKetersediaan || 'Tersedia') === 'Tersedia' &&
    (String(r.kodeLabel || '').toLowerCase() === cLow || String(r.id || '').toLowerCase() === cLow)
  );
  if (!aset) {
    if (typeof showToast === 'function') showToast('Barang dengan kode tersebut tidak tersedia: ' + code, 'warning');
    return;
  }
  asetAddToCart_(cartKey, aset.id);
  if (typeof showToast === 'function') showToast('Ditambahkan: ' + aset.namaBarang, 'success');
}

function asetRenderCart_(cartKey) {
  const box = document.getElementById('asetCartList_' + cartKey);
  if (!box) return;
  const cart = window.asetState[cartKey] || [];
  box.innerHTML = cart.length === 0
    ? `<div class="text-[11px] text-slate-400">Belum ada barang dipilih.</div>`
    : cart.map((c, idx) => `
      <div class="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 flex justify-between items-center text-[11px]">
        <span><strong>${escapeHtml(c.namaBarang)}</strong> <span class="font-mono text-emerald-700">(${escapeHtml(c.kodeLabel)})</span></span>
        <button type="button" onclick="window.asetState['${cartKey}'].splice(${idx},1); asetRenderCart_('${cartKey}');" class="text-rose-600 font-bold px-1">&times;</button>
      </div>
    `).join('');
}

// === MODAL PEMINJAMAN (MULTI-ITEM + NO HP + MULTI-FOTO) ===
function openAsetPinjamModal() {
  window.asetState.pendingFiles = [];
  window.asetState.pinjamCart = [];
  openGlobalModal(`
    <form onsubmit="submitAsetPinjam_(event)" class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <h3 class="text-sm font-extrabold text-slate-900">Catat Peminjaman Barang</h3>
      ${renderAsetCartPicker_('pinjamCart')}
      <div class="grid grid-cols-2 gap-2">
        <input name="peminjamNama" required placeholder="Nama Peminjam" class="px-3 py-2 rounded-xl border border-slate-300" />
        <input name="peminjamNoHp" placeholder="No. HP Peminjam (08...)" class="px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      <input name="keperluan" placeholder="Keperluan" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <div class="grid grid-cols-2 gap-2">
        <input name="tglPinjam" type="date" value="${new Date().toISOString().slice(0, 10)}" class="px-3 py-2 rounded-xl border border-slate-300" />
        <input name="tglRencanaKembali" type="date" class="px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      ${renderAsetMultiUploadWidget_()}
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold">Simpan</button>
      </div>
    </form>
  `);
  setTimeout(() => { asetSearchCartItems_('pinjamCart', ''); asetRenderCart_('pinjamCart'); }, 50);
}

async function submitAsetPinjam_(e) {
  e.preventDefault();
  const cart = window.asetState.pinjamCart || [];
  if (cart.length === 0) {
    if (typeof showToast === 'function') showToast('Pilih minimal 1 barang terlebih dahulu.', 'warning');
    return;
  }
  const data = getAsetData_();
  const base = {};
  new FormData(e.target).forEach((v, k) => { base[k] = String(v || '').trim(); });
  const groupId = 'GRP-PJM-' + Date.now();
  const waktuNow = new Date().toLocaleString('id-ID');
  const petugasNow = currentUser?.nama || currentUser?.username || '';
  closeGlobalModal();

  let firstId = '';
  for (let i = 0; i < cart.length; i++) {
    const item = cart[i];
    const aset = data.master.find(r => r.id === item.id);
    if (!aset) continue;
    const rec = {
      ...base,
      id: `PJM-${Date.now()}-${i}`,
      groupId,
      asetId: aset.id,
      kodeLabel: aset.kodeLabel,
      namaBarang: aset.namaBarang,
      status: 'Dipinjam',
      petugas: petugasNow,
      waktuPinjam: waktuNow
    };
    if (!firstId) firstId = rec.id;
    aset.statusKetersediaan = 'Dipinjam';
    aset.lokasiSaatIni = rec.peminjamNama;
    data.pinjam.unshift(rec);
    const resPinjam = await postToGasDirect({ action: 'aset_save_row', tabKey: 'pinjam', record: rec });
    const resMaster = await postToGasDirect({ action: 'aset_save_row', tabKey: 'master', record: aset });
    if (resPinjam?.status === 'success' && resMaster?.status === 'success') {
      if (typeof showToast === 'function') showToast(`Peminjaman tersimpan ke Cloud/Sheets: ${aset.namaBarang}`, 'success');
    } else {
      if (typeof showToast === 'function') showToast(`Gagal sinkron peminjaman ke Sheets: ${resPinjam?.message || resMaster?.message || 'Cek koneksi'}`, 'error');
    }
  }
  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  if (firstId) asetUploadPendingFilesBackground_('pinjam', firstId, []);
}

async function asetKembalikanBarang_(pinjamId) {
  const data = getAsetData_();
  const p = data.pinjam.find(x => x.id === pinjamId);
  if (!p) return;
  p.status = 'Dikembalikan';
  p.tglKembaliAktual = new Date().toISOString().slice(0, 10);
  p.petugasKembali = currentUser?.nama || currentUser?.username || '';
  p.waktuKembali = new Date().toLocaleString('id-ID');
  const aset = data.master.find(r => r.id === p.asetId);
  if (aset) { aset.statusKetersediaan = 'Tersedia'; aset.lokasiSaatIni = 'Kantor Desa'; }
  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  const resPinjam = await postToGasDirect({ action: 'aset_save_row', tabKey: 'pinjam', record: p });
  let resMaster = { status: 'success' };
  if (aset) resMaster = await postToGasDirect({ action: 'aset_save_row', tabKey: 'master', record: aset });
  if (resPinjam?.status === 'success' && resMaster?.status === 'success') {
    if (typeof showToast === 'function') showToast(`Pengembalian tersimpan ke Cloud/Sheets: ${p.namaBarang}`, 'success');
  } else {
    if (typeof showToast === 'function') showToast(`Gagal sinkron pengembalian ke Sheets: ${resPinjam?.message || resMaster?.message || 'Cek koneksi'}`, 'error');
  }
}

// === MODAL SERAH TERIMA (MULTI-ITEM + ALAMAT UNIT + MULTI-FOTO) ===
function openAsetSerahModal() {
  window.asetState.pendingFiles = [];
  window.asetState.serahCart = [];
  openGlobalModal(`
    <form onsubmit="submitAsetSerah_(event)" class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <h3 class="text-sm font-extrabold text-slate-900">Serahkan / Tempatkan Aset ke Unit Lain</h3>
      ${renderAsetCartPicker_('serahCart')}
      <input name="penerimaUnit" required placeholder="Unit Penerima (Posyandu / PPL / PKK / RT)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <input name="penanggungJawab" placeholder="Nama Penanggung Jawab" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <input name="alamatUnit" placeholder="Alamat Unit Penerima (mis: Dusun Krajan RT 002/001)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <div class="grid grid-cols-2 gap-2">
        <input name="tglSerah" type="date" value="${new Date().toISOString().slice(0, 10)}" class="px-3 py-2 rounded-xl border border-slate-300" />
        <input name="nomorBap" placeholder="Nomor BAST" class="px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      ${renderAsetMultiUploadWidget_()}
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">Simpan</button>
      </div>
    </form>
  `);
  setTimeout(() => { asetSearchCartItems_('serahCart', ''); asetRenderCart_('serahCart'); }, 50);
}

async function submitAsetSerah_(e) {
  e.preventDefault();
  const cart = window.asetState.serahCart || [];
  if (cart.length === 0) {
    if (typeof showToast === 'function') showToast('Pilih minimal 1 barang terlebih dahulu.', 'warning');
    return;
  }
  const data = getAsetData_();
  const base = {};
  new FormData(e.target).forEach((v, k) => { base[k] = String(v || '').trim(); });
  const groupId = 'GRP-SRH-' + Date.now();
  closeGlobalModal();

  let firstId = '';
  for (let i = 0; i < cart.length; i++) {
    const item = cart[i];
    const aset = data.master.find(r => r.id === item.id);
    if (!aset) continue;
    const rec = {
      ...base,
      id: `SRH-${Date.now()}-${i}`,
      groupId,
      asetId: aset.id,
      kodeLabel: aset.kodeLabel,
      namaBarang: aset.namaBarang,
      lokasiPenempatan: base.alamatUnit || base.penerimaUnit,
      status: 'Aktif Ditempatkan'
    };
    if (!firstId) firstId = rec.id;
    aset.statusKetersediaan = 'Ditempatkan';
    aset.lokasiSaatIni = rec.penerimaUnit;
    data.serah.unshift(rec);
    const resSerah = await postToGasDirect({ action: 'aset_save_row', tabKey: 'serah', record: rec });
    const resMaster = await postToGasDirect({ action: 'aset_save_row', tabKey: 'master', record: aset });
    if (resSerah?.status === 'success' && resMaster?.status === 'success') {
      if (typeof showToast === 'function') showToast(`Penyerahan tersimpan ke Cloud/Sheets: ${aset.namaBarang}`, 'success');
    } else {
      if (typeof showToast === 'function') showToast(`Gagal sinkron penyerahan ke Sheets: ${resSerah?.message || resMaster?.message || 'Cek koneksi'}`, 'error');
    }
  }
  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  if (firstId) asetUploadPendingFilesBackground_('serah', firstId, []);
}

async function asetTarikKembali_(serahId) {
  const data = getAsetData_();
  const s = data.serah.find(x => x.id === serahId);
  if (!s) return;
  s.status = 'Ditarik Kembali';
  s.tglTarik = new Date().toISOString().slice(0, 10);
  const aset = data.master.find(r => r.id === s.asetId);
  if (aset) { aset.statusKetersediaan = 'Tersedia'; aset.lokasiSaatIni = 'Kantor Desa'; }
  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  const resSerah = await postToGasDirect({ action: 'aset_save_row', tabKey: 'serah', record: s });
  let resMaster = { status: 'success' };
  if (aset) resMaster = await postToGasDirect({ action: 'aset_save_row', tabKey: 'master', record: aset });
  if (resSerah?.status === 'success' && resMaster?.status === 'success') {
    if (typeof showToast === 'function') showToast(`Penarikan aset tersimpan ke Cloud/Sheets: ${s.namaBarang}`, 'success');
  } else {
    if (typeof showToast === 'function') showToast(`Gagal sinkron penarikan ke Sheets: ${resSerah?.message || resMaster?.message || 'Cek koneksi'}`, 'error');
  }
}

// === MODAL DETAIL ASET LENGKAP (INCLUDE TAHUN, BUKTI, CATATAN & SK HAPUS) ===
function openAsetDetailModal(id) {
  const r = getAsetData_().master.find(x => x.id === id);
  if (!r) return;
  const urls = asetParseUrls_(r.fotoPath);
  const isDihapuskan = (r.statusKetersediaan || '') === 'Dihapuskan';
  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <div class="flex justify-between items-start border-b border-slate-100 pb-2">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(r.namaBarang || '-')}</h3>
          <div class="font-mono text-indigo-700">${escapeHtml(r.kodeLabel || r.kodeBarang || '-')}</div>
        </div>
        <button type="button" onclick="closeGlobalModal()" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <div>Kode Barang: <strong class="font-mono">${escapeHtml(r.kodeBarang || '-')}</strong></div>
        <div>NUP: <strong class="font-mono">${escapeHtml(r.nup || '-')}</strong></div>
        <div>Kategori: <strong>${escapeHtml(r.kategori || '-')}</strong></div>
        <div>Tahun Perolehan: <strong>${escapeHtml(r.tahunPerolehan || '-')}</strong></div>
        <div>Asal Perolehan: <strong>${escapeHtml(r.asalPerolehan || '-')}</strong></div>
        <div>Tanggal Bukti: <strong>${escapeHtml(r.tglBukti || '-')}</strong></div>
        <div>No. Kwitansi / BPKB / Sertifikat: <strong>${escapeHtml(r.nomorBukti || '-')}</strong></div>
        <div>Nilai Perolehan: <strong>${asetFormatRupiah_(r.nilaiPerolehan)}</strong></div>
        <div>Kondisi: <strong>${escapeHtml(r.kondisi || '-')}</strong></div>
        <div>Status: <strong>${escapeHtml(r.statusKetersediaan || 'Tersedia')}</strong></div>
        <div class="sm:col-span-2">Lokasi Saat Ini: <strong>${escapeHtml(r.lokasiSaatIni || 'Kantor Desa')}</strong></div>
        <div class="sm:col-span-2">Merk / Tipe / Ukuran / Nomor Seri: <strong>${escapeHtml(r.catatan || '-')}</strong></div>
      </div>
      ${isDihapuskan ? `
        <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1">
          <div class="font-extrabold">Informasi Penghapusan Tercatat (Arsip Resmi)</div>
          <div>Tanggal Penghapusan: <strong>${escapeHtml(r.tglHapus || '-')}</strong></div>
          <div>No. SK Kepala Desa: <strong>${escapeHtml(r.noSkHapus || '-')}</strong></div>
          <div>Alasan Penghapusan: <strong>${escapeHtml(r.alasanHapus || '-')}</strong></div>
        </div>
      ` : ''}
      <div>
        <div class="font-bold mb-1">Lampiran / Foto (${urls.length})</div>
        ${urls.length === 0 ? `<div class="text-slate-400">Belum ada lampiran.</div>` : `<div class="space-y-1">${urls.map((u, i) => `<a href="${escapeHtml(u)}" target="_blank" class="block px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-semibold hover:underline">Lampiran ${i + 1}</a>`).join('')}</div>`}
      </div>
    </div>
  `);
}

// === MODAL HAPUS 2 OPSI: HAPUSKAN TERCATAT (ARSIP) VS HAPUS PERMANEN ===
function asetHapusRow_(tabKey, id, label) {
  if (tabKey === 'master') {
    const today = new Date().toISOString().slice(0, 10);
    openGlobalModal(`
      <div class="p-5 space-y-4 text-xs max-h-[85vh] overflow-y-auto">
        <div class="border-b border-slate-100 pb-2">
          <h3 class="text-sm font-extrabold text-slate-900">Hapus / Penghapusan Aset</h3>
          <div class="text-slate-600 mt-0.5">Barang: <strong>${escapeHtml(label)}</strong></div>
        </div>

        <form onsubmit="submitAsetHapusTercatat_(event, '${escapeHtml(id)}')" class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
          <div class="font-extrabold text-amber-900">Opsi 1: Hapuskan Aset (Tercatat / Arsip Resmi — Direkomendasikan)</div>
          <p class="text-[11px] text-amber-800">Data <strong>tetap tersimpan</strong> di database & Buku Inventaris dengan status <strong>Dihapuskan</strong> sesuai Permendagri 3/2024.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Tanggal Penghapusan</label>
              <input name="tglHapus" type="date" required value="${today}" class="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-700 mb-0.5">No. SK Kepala Desa Penghapusan</label>
              <input name="noSkHapus" placeholder="Contoh: 188.4/05/SK/2026" class="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white" />
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Alasan Penghapusan</label>
            <input name="alasanHapus" required placeholder="Contoh: Rusak Berat / Hilang / Lelang / Hibah" class="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white" />
          </div>
          <div class="flex justify-end">
            <button type="submit" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold">Simpan Penghapusan Tercatat</button>
          </div>
        </form>

        <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="font-extrabold text-rose-900">Opsi 2: Hapus Permanen dari Database</div>
            <div class="text-[11px] text-rose-700">Khusus salah input / data duplikat / data contoh (tidak tercatat di arsip).</div>
          </div>
          <button type="button" onclick="confirmAsetHapus_('master','${escapeHtml(id)}')" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0">Hapus Permanen</button>
        </div>

        <div class="flex justify-end pt-1">
          <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        </div>
      </div>
    `);
    return;
  }

  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs">
      <h3 class="text-sm font-extrabold text-rose-700">Konfirmasi Hapus</h3>
      <p>Yakin ingin menghapus permanen <strong>${escapeHtml(label)}</strong>?</p>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="button" onclick="confirmAsetHapus_('${tabKey}','${escapeHtml(id)}')" class="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">Ya, Hapus</button>
      </div>
    </div>
  `);
}

async function submitAsetHapusTercatat_(e, id) {
  e.preventDefault();
  const data = getAsetData_();
  const aset = data.master.find(r => r.id === id);
  if (!aset) return;
  const fd = new FormData(e.target);
  aset.statusKetersediaan = 'Dihapuskan';
  aset.tglHapus = String(fd.get('tglHapus') || '').trim();
  aset.noSkHapus = String(fd.get('noSkHapus') || '').trim();
  aset.alasanHapus = String(fd.get('alasanHapus') || '').trim();
  closeGlobalModal();
  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  const res = await postToGasDirect({ action: 'aset_save_row', tabKey: 'master', record: aset });
  if (res && res.status === 'success') {
    if (typeof showToast === 'function') showToast(`Aset "${aset.namaBarang}" resmi ditandai Dihapuskan & tersimpan ke Sheets!`, 'success');
  } else {
    if (typeof showToast === 'function') showToast(`Gagal menyimpan penghapusan ke Sheets: ${(res && res.message) || 'Cek koneksi'}`, 'error');
  }
}

async function confirmAsetHapus_(tabKey, id) {
  closeGlobalModal();
  const data = getAsetData_();
  data[tabKey] = (data[tabKey] || []).filter(x => x.id !== id);
  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  const res = await postToGasDirect({ action: 'aset_delete_row', tabKey, id });
  if (res && res.status === 'success') {
    if (typeof showToast === 'function') showToast('Data berhasil dihapus permanen dari Cloud/Sheets.', 'success');
  } else {
    if (typeof showToast === 'function') showToast(`Gagal menghapus dari Sheets: ${(res && res.message) || 'Cek koneksi'}`, 'error');
  }
}

// === TOGGLE CHECKBOX CETAK LABEL ===
function asetToggleSelectId_(id, checked) {
  const st = window.asetState;
  if (checked) {
    if (!st.selectedIds.includes(id)) st.selectedIds.push(id);
  } else {
    st.selectedIds = st.selectedIds.filter(x => x !== id);
  }
  const btn = document.querySelector('button[onclick="openAsetCetakLabelModal()"]');
  if (btn) {
    btn.innerHTML = `<i class="fa-solid fa-barcode"></i> Cetak Label${st.selectedIds.length > 0 ? ` (${st.selectedIds.length})` : ''}`;
  }
}
window.asetToggleSelectId_ = asetToggleSelectId_;

// === MODAL CETAK LABEL QR CODE & BARCODE CODE 128 ===
function openAsetCetakLabelModal(idsOverride) {
  const data = getAsetData_();
  const targetIds = Array.isArray(idsOverride) && idsOverride.length > 0
    ? idsOverride
    : (window.asetState.selectedIds.length > 0 ? window.asetState.selectedIds : []);

  if (targetIds.length === 0) {
    if (typeof showToast === 'function') {
      showToast('Centang minimal 1 aset di tab Daftar Aset (Master) atau klik tombol Label pada baris aset.', 'warning');
    }
    return;
  }

  const items = data.master.filter(r => targetIds.includes(r.id));
  if (items.length === 0) return;

  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs">
      <div class="flex justify-between items-center border-b border-slate-100 pb-2">
        <h3 class="text-sm font-extrabold text-slate-900">Cetak Label Inventaris (${items.length} Aset)</h3>
        <button type="button" onclick="closeGlobalModal()" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-1">Jenis Kode Grafis</label>
          <select id="asetLabelType" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold">
            <option value="qr">QR Code (Rekomendasi Kamera HP)</option>
            <option value="barcode">Barcode Code 128 (Scanner Tembak)</option>
          </select>
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-1">Ukuran Kertas / Layout</label>
          <select id="asetLabelPaper" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold">
            <option value="a4">Kertas A4 Stiker (Grid 3 Kolom)</option>
            <option value="thermal">Printer Thermal (50x30 mm)</option>
          </select>
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="button" onclick='asetExecutePrintLabel_(${JSON.stringify(targetIds)})' class="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1.5">
          <i class="fa-solid fa-print"></i> Cetak Sekarang
        </button>
      </div>
    </div>
  `);
}

function asetExecutePrintLabel_(targetIds) {
  const type = document.getElementById('asetLabelType')?.value || 'qr';
  const paper = document.getElementById('asetLabelPaper')?.value || 'a4';
  const items = getAsetData_().master.filter(r => targetIds.includes(r.id));
  closeGlobalModal();

  const namaDesa = (appData?.config?.namaDesa || 'PEMERINTAH DESA').toUpperCase();
  const win = window.open('', '_blank');
  if (!win) return;

  const cardsHtml = items.map(r => {
    const kode = String(r.kodeLabel || r.kodeBarang || r.id).trim();
    const imgUrl = type === 'barcode'
      ? `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(kode)}&scale=2&height=12&includetext=false`
      : `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(kode)}`;
    return `
      <div class="label-card">
        <div class="hdr">${namaDesa} • ${escapeHtml(r.tahunPerolehan || '')}</div>
        <img src="${imgUrl}" alt="${escapeHtml(kode)}" class="${type === 'barcode' ? 'bc' : 'qr'}" />
        <div class="kode">${escapeHtml(kode)}</div>
        <div class="nama">${escapeHtml(r.namaBarang || '-')} (${escapeHtml(r.asalPerolehan || '-')})</div>
      </div>
    `;
  }).join('');

  win.document.write(`
    <html><head><title>Cetak Label Aset Desa</title>
    <style>
      body{font-family:Arial,sans-serif;margin:10px;padding:0;color:#000}
      .grid{display:grid;grid-template-columns:${paper === 'thermal' ? '1fr' : 'repeat(3, 1fr)'};gap:${paper === 'thermal' ? '0' : '8px'}}
      .label-card{border:1px solid #111;border-radius:4px;padding:6px;text-align:center;page-break-inside:avoid;${paper === 'thermal' ? 'width:48mm;margin-bottom:4mm;' : ''}}
      .hdr{font-size:8px;font-weight:bold;border-bottom:1px solid #ccc;padding-bottom:2px;margin-bottom:4px}
      img.qr{width:70px;height:70px;display:block;margin:0 auto}
      img.bc{max-width:100%;height:34px;display:block;margin:0 auto}
      .kode{font-family:monospace;font-size:9px;font-weight:bold;margin-top:3px}
      .nama{font-size:8px;color:#333;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      @media print{.no-print{display:none}}
    </style></head><body>
      <div class="no-print" style="margin-bottom:10px;text-align:right">
        <button onclick="window.print()" style="padding:6px 14px;font-weight:bold;cursor:pointer">Cetak Label</button>
      </div>
      <div class="grid">${cardsHtml}</div>
      <script>setTimeout(()=>window.print(),600);<\/script>
    </body></html>
  `);
  win.document.close();
}

// === MODAL CETAK / EXPORT DAFTAR ARSIP ===
function openAsetCetakExportArsipModal_() {
  const st = window.asetState;
  const labelTab = st.subTab === 'pinjam' ? 'Peminjaman Barang' : (st.subTab === 'serah' ? 'Aset Diserahkan / Ditempatkan' : 'Daftar Aset (Master / Buku Inventaris)');
  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs">
      <div class="flex justify-between items-center border-b border-slate-100 pb-2">
        <h3 class="text-sm font-extrabold text-slate-900">Cetak / Export Daftar Arsip</h3>
        <button type="button" onclick="closeGlobalModal()" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      <p class="text-slate-600">Data yang dicetak/diekspor mengikuti filter aktif pada tab <strong>${labelTab}</strong>.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        <button type="button" onclick="closeGlobalModal(); asetCetakArsipPdf_();"
          class="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-2">
          <i class="fa-solid fa-print"></i> Cetak / Simpan PDF
        </button>
        <button type="button" onclick="closeGlobalModal(); asetExportCsv_();"
          class="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-2">
          <i class="fa-solid fa-file-excel"></i> Export Excel (.CSV)
        </button>
      </div>
    </div>
  `);
}

function asetExportCsv_() {
  const st = window.asetState;
  const data = getAsetData_();
  let headers = [], rows = [], filename = 'aset_desa.csv';

  if (st.subTab === 'pinjam') {
    filename = 'aset_peminjaman.csv';
    headers = ['Kode Label', 'Nama Barang', 'Peminjam', 'No HP', 'Keperluan', 'Tgl Pinjam', 'Rencana Kembali', 'Tgl Kembali Aktual', 'Status', 'Petugas Pinjam', 'Petugas Kembali'];
    rows = data.pinjam.map(p => [p.kodeLabel, p.namaBarang, p.peminjamNama, p.peminjamNoHp, p.keperluan, p.tglPinjam, p.tglRencanaKembali, p.tglKembaliAktual, p.status, p.petugas, p.petugasKembali]);
  } else if (st.subTab === 'serah') {
    filename = 'aset_diserahkan.csv';
    headers = ['Kode Label', 'Nama Barang', 'Unit Penerima', 'Penanggung Jawab', 'Alamat Unit', 'No BAST', 'Tgl Serah', 'Status', 'Tgl Tarik'];
    rows = data.serah.map(s => [s.kodeLabel, s.namaBarang, s.penerimaUnit, s.penanggungJawab, s.alamatUnit, s.nomorBap, s.tglSerah, s.status, s.tglTarik]);
  } else {
    filename = 'buku_inventaris_aset_desa.csv';
    headers = ['Kode Label', 'Kode Barang', 'NUP', 'Nama Barang', 'Kategori', 'Tahun', 'Asal Perolehan', 'No Bukti', 'Nilai Perolehan', 'Kondisi', 'Status', 'Lokasi', 'Catatan', 'Tgl Hapus', 'No SK Hapus', 'Alasan Hapus'];
    rows = getFilteredAsetMaster_().map(r => [r.kodeLabel, r.kodeBarang, r.nup, r.namaBarang, r.kategori, r.tahunPerolehan, r.asalPerolehan, r.nomorBukti, r.nilaiPerolehan, r.kondisi, r.statusKetersediaan, r.lokasiSaatIni, r.catatan, r.tglHapus, r.noSkHapus, r.alasanHapus]);
  }

  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  if (typeof showToast === 'function') showToast(`Berhasil mengunduh ${filename}`, 'success');
}

function asetCetakArsipPdf_() {
  const rows = getFilteredAsetMaster_();
  const totalNilai = rows.reduce((sum, r) => sum + (Number(String(r.nilaiPerolehan || '0').replace(/[^\d.-]/g, '')) || 0), 0);
  const namaDesa = (appData?.config?.namaDesa || 'DESA').toUpperCase();
  const win = window.open('', '_blank');
  if (!win) return;

  win.document.write(`
    <html><head><title>Buku Inventaris Aset Desa</title>
    <style>
      body{font-family:Arial,sans-serif;font-size:10px;padding:18px;color:#000}
      h2,h3{text-align:center;margin:2px 0}
      table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{border:1px solid #000;padding:4px 5px;vertical-align:top}
      th{background:#f1f5f9;text-align:center}
      .r{text-align:right}.c{text-align:center}
      .ttd{margin-top:28px;display:flex;justify-content:space-between;text-align:center;font-size:11px}
    </style></head><body>
      <h2>PEMERINTAH DESA ${namaDesa}</h2>
      <h3>BUKU INVENTARIS ASET DESA (Permendagri No. 3 Tahun 2024)</h3>
      <table>
        <thead>
          <tr><th>No</th><th>Kode Label</th><th>Nama Barang</th><th>Kategori</th><th>Tahun</th><th>Asal Perolehan</th><th>No. Bukti</th><th>Nilai (Rp)</th><th>Kondisi</th><th>Status</th><th>Lokasi</th></tr>
        </thead>
        <tbody>
          ${rows.map((r, i) => `
            <tr>
              <td class="c">${i + 1}</td>
              <td>${escapeHtml(r.kodeLabel || '-')}</td>
              <td>${escapeHtml(r.namaBarang || '-')}${r.statusKetersediaan === 'Dihapuskan' ? `<br><small><em>SK Hapus: ${escapeHtml(r.noSkHapus || '-')} (${escapeHtml(r.alasanHapus || '-')})</em></small>` : ''}</td>
              <td>${escapeHtml(r.kategori || '-')}</td>
              <td class="c">${escapeHtml(r.tahunPerolehan || '-')}</td>
              <td>${escapeHtml(r.asalPerolehan || '-')}</td>
              <td>${escapeHtml(r.nomorBukti || '-')}</td>
              <td class="r">${(Number(String(r.nilaiPerolehan || '0').replace(/[^\d.-]/g, '')) || 0).toLocaleString('id-ID')}</td>
              <td class="c">${escapeHtml(r.kondisi || '-')}</td>
              <td class="c">${escapeHtml(r.statusKetersediaan || 'Tersedia')}</td>
              <td>${escapeHtml(r.lokasiSaatIni || 'Kantor Desa')}</td>
            </tr>
          `).join('')}
          <tr><td colspan="7" class="r"><strong>TOTAL NILAI PEROLEHAN</strong></td><td class="r"><strong>${totalNilai.toLocaleString('id-ID')}</strong></td><td colspan="3"></td></tr>
        </tbody>
      </table>
      <div class="ttd">
        <div>Mengetahui,<br>Kepala Desa ${namaDesa}<br><br><br><br><strong>( ________________________ )</strong></div>
        <div>${new Date().toLocaleDateString('id-ID')}<br>Pengurus Barang Desa<br><br><br><br><strong>( ________________________ )</strong></div>
      </div>
      <script>window.print();<\/script>
    </body></html>
  `);
  win.document.close();
}

/*************************************************************************
 * [HAPUS BLOK INI JIKA SUDAH TIDAK DIGUNAKAN]
 * GENERATOR CONTOH DATA ASET DESA (5 ITEM PER KODE = 30 BARANG)
 *************************************************************************/
async function asetMuatContohData_() {
  const data = getAsetData_();
  const baseTs = Date.now();
  const contoh = [
    // 1. Tanah (5 item)
    { kategori: 'Tanah', kodeBarang: '2.01.01.01.001', nama: 'Tanah Kas Desa Blok A', nilai: 250000000, tahun: 2015, asal: 'Kekayaan Asli Desa' },
    { kategori: 'Tanah', kodeBarang: '2.01.01.01.002', nama: 'Tanah Kantor Desa', nilai: 300000000, tahun: 2012, asal: 'Kekayaan Asli Desa' },
    { kategori: 'Tanah', kodeBarang: '2.01.01.01.003', nama: 'Tanah Lapangan Olahraga', nilai: 180000000, tahun: 2016, asal: 'Kekayaan Asli Desa' },
    { kategori: 'Tanah', kodeBarang: '2.01.01.02.001', nama: 'Tanah Polindes / Posyandu', nilai: 120000000, tahun: 2018, asal: 'Hibah' },
    { kategori: 'Tanah', kodeBarang: '2.01.01.02.002', nama: 'Tanah Pemakaman Umum Dusun 1', nilai: 95000000, tahun: 2019, asal: 'Kekayaan Asli Desa' },
    // 2. Peralatan & Mesin (5 item)
    { kategori: 'Peralatan & Mesin', kodeBarang: '3.10.01.02.002', nama: 'Laptop Asus Vivobook 14', nilai: 8500000, tahun: 2024, asal: 'APBDes (DD)' },
    { kategori: 'Peralatan & Mesin', kodeBarang: '3.10.02.03.003', nama: 'Printer Epson L3210', nilai: 2800000, tahun: 2024, asal: 'APBDes (ADD)' },
    { kategori: 'Peralatan & Mesin', kodeBarang: '3.06.01.01.011', nama: 'Proyektor Infocus Kantor', nilai: 6500000, tahun: 2023, asal: 'APBDes (DD)' },
    { kategori: 'Peralatan & Mesin', kodeBarang: '3.06.01.02.001', nama: 'Sound System Portable Balai', nilai: 4200000, tahun: 2023, asal: 'APBDes (PADes)' },
    { kategori: 'Peralatan & Mesin', kodeBarang: '3.07.01.01.001', nama: 'Timbangan Digital Bayi Posyandu', nilai: 1500000, tahun: 2025, asal: 'APBDes (DD)' },
    // 3. Gedung & Bangunan (5 item)
    { kategori: 'Gedung & Bangunan', kodeBarang: '4.01.01.01.001', nama: 'Gedung Kantor Desa', nilai: 450000000, tahun: 2017, asal: 'APBDes (DD)' },
    { kategori: 'Gedung & Bangunan', kodeBarang: '4.01.01.01.002', nama: 'Balai Pertemuan / Pendopo', nilai: 280000000, tahun: 2019, asal: 'APBDes (DD)' },
    { kategori: 'Gedung & Bangunan', kodeBarang: '4.01.01.01.003', nama: 'Gedung Polindes Desa', nilai: 190000000, tahun: 2020, asal: 'APBDes (DD)' },
    { kategori: 'Gedung & Bangunan', kodeBarang: '4.01.01.01.004', nama: 'Gudang Penyimpanan Aset', nilai: 75000000, tahun: 2021, asal: 'APBDes (ADD)' },
    { kategori: 'Gedung & Bangunan', kodeBarang: '4.01.01.01.005', nama: 'Kios Pasar Desa Unit A', nilai: 110000000, tahun: 2022, asal: 'APBDes (PADes)' },
    // 4. Jalan/Irigasi/Jaringan (5 item)
    { kategori: 'Jalan/Irigasi/Jaringan', kodeBarang: '5.01.01.01.001', nama: 'Jalan Paving Dusun Krajan', nilai: 210000000, tahun: 2022, asal: 'APBDes (DD)' },
    { kategori: 'Jalan/Irigasi/Jaringan', kodeBarang: '5.01.02.01.001', nama: 'Jembatan Desa Penghubung RT 03', nilai: 165000000, tahun: 2021, asal: 'APBDes (DD)' },
    { kategori: 'Jalan/Irigasi/Jaringan', kodeBarang: '5.02.01.01.001', nama: 'Saluran Irigasi Sawah Timur', nilai: 140000000, tahun: 2023, asal: 'APBDes (DD)' },
    { kategori: 'Jalan/Irigasi/Jaringan', kodeBarang: '5.02.01.01.002', nama: 'Drainase Lingkungan RW 02', nilai: 85000000, tahun: 2024, asal: 'APBDes (DD)' },
    { kategori: 'Jalan/Irigasi/Jaringan', kodeBarang: '5.02.01.01.003', nama: 'Jaringan Pipa Air Bersih Desa', nilai: 98000000, tahun: 2024, asal: 'Hibah' },
    // 5. Aset Tetap Lainnya (5 item)
    { kategori: 'Aset Tetap Lainnya', kodeBarang: '6.01.01.01.001', nama: 'Koleksi Buku Perpustakaan Desa', nilai: 12000000, tahun: 2023, asal: 'APBDes (DD)' },
    { kategori: 'Aset Tetap Lainnya', kodeBarang: '6.01.01.01.002', nama: 'Seperangkat Alat Hadrah', nilai: 7500000, tahun: 2022, asal: 'APBDes (PADes)' },
    { kategori: 'Aset Tetap Lainnya', kodeBarang: '6.01.01.01.003', nama: 'Gamelan Kesenian Desa', nilai: 25000000, tahun: 2020, asal: 'Hibah' },
    { kategori: 'Aset Tetap Lainnya', kodeBarang: '6.01.01.01.004', nama: 'Pohon Bibit Produktif Kebun Desa', nilai: 8000000, tahun: 2024, asal: 'APBDes (DD)' },
    { kategori: 'Aset Tetap Lainnya', kodeBarang: '6.01.01.01.005', nama: 'Koleksi Peraturan Desa Terjilid', nilai: 3500000, tahun: 2025, asal: 'APBDes (ADD)' },
    // 6. Konstruksi dalam Pengerjaan (5 item)
    { kategori: 'Konstruksi dalam Pengerjaan', kodeBarang: '7.01.01.01.001', nama: 'Pembangunan Talud Dusun Barat', nilai: 110000000, tahun: 2026, asal: 'APBDes (DD)' },
    { kategori: 'Konstruksi dalam Pengerjaan', kodeBarang: '7.01.01.01.002', nama: 'Rehabilitasi Atap Balai Desa', nilai: 75000000, tahun: 2026, asal: 'APBDes (ADD)' },
    { kategori: 'Konstruksi dalam Pengerjaan', kodeBarang: '7.01.01.01.003', nama: 'Pembangunan Poskamling RT 05', nilai: 18000000, tahun: 2026, asal: 'APBDes (PADes)' },
    { kategori: 'Konstruksi dalam Pengerjaan', kodeBarang: '7.01.01.01.004', nama: 'Perluasan Area Parkir Kantor', nilai: 45000000, tahun: 2026, asal: 'APBDes (DD)' },
    { kategori: 'Konstruksi dalam Pengerjaan', kodeBarang: '7.01.01.01.005', nama: 'Pengecoran Jalan Tani Blok C', nilai: 60000000, tahun: 2026, asal: 'APBDes (DD)' }
  ];

  contoh.forEach((c, idx) => {
    const nup = String((idx % 5) + 1).padStart(3, '0');
    data.master.unshift({
      id: `AST-DEMO-${baseTs}-${idx}`,
      kodeLokasi: '35.06.17.2001',
      kodeBarang: c.kodeBarang,
      nup,
      kodeLabel: `${c.kodeBarang}-${nup}-${c.tahun}`,
      namaBarang: c.nama,
      kategori: c.kategori,
      tahunPerolehan: String(c.tahun),
      asalPerolehan: c.asal,
      tglBukti: `${c.tahun}-06-15`,
      nomorBukti: `BKT/${c.tahun}/${String(idx + 1).padStart(3, '0')}`,
      nilaiPerolehan: String(c.nilai),
      kondisi: 'Baik',
      statusKetersediaan: 'Tersedia',
      lokasiSaatIni: 'Kantor Desa',
      fotoPath: '',
      catatan: 'Data contoh uji coba'
    });
  });

  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();
  if (typeof showToast === 'function') {
    showToast('Berhasil memuat 30 contoh data aset (5 item per kategori)!', 'success');
  }
}
window.asetMuatContohData_ = asetMuatContohData_;