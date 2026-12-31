/*************************************************************************
 * 14. MODUL LAYANAN POSYANDU (MULTI-PERIODE • POSYANDU_RIWAYAT TERPADU)
 * Disusun per kelompok sub-menu agar mudah dirawat & dikembangkan.
 *
 * Struktur Kelompok:
 *   [SUB-0] STATE, HAK AKSES, HELPER & AUTO-MAPPING CAKUPAN WILAYAH
 *   [SUB-1] RINGKASAN & PANTAU RISIKO
 *   [SUB-2] TABEL SASARAN (BALITA, BUMIL, REMAJA, PRODUKTIF, LANSIA, SKRINING)
 *   [SUB-3] DETAIL, GRAFIK PERKEMBANGAN ANAK & RIWAYAT PEMERIKSAAN
 *   [SUB-4] FORM TAMBAH, EDIT & PROSES KUNJUNGAN PERIODE
 *   [SUB-5] TARIK OTOMATIS DARI DATABASE (AUTO-MAPPING CAKUPAN WILAYAH)
 *   [SUB-6] HAPUS, ARSIPKAN / SELESAI & TAUTKAN NIK RESMI
 *   [SUB-7] LAPORAN & CETAK BLANGKO RESMI ILP
 *   [SUB-8] JADWAL & MASTER POSYANDU (CAKUPAN DUSUN & RT/RW)
 *************************************************************************/

/* ===== [SUB-0] STATE, HAK AKSES, HELPER & AUTO-MAPPING ===== */
const POSYANDU_SUBTABS = [
  { id: 'ringkasan', label: 'Ringkasan & Pantau', icon: 'fa-chart-line' },
  { id: 'bumil', label: '1. Bumil/Nifas/Busui', icon: 'fa-person-pregnant' },
  { id: 'balita', label: '2. Bayi & Balita', icon: 'fa-baby' },
  { id: 'remaja', label: '3. Sekolah & Remaja', icon: 'fa-child-reaching' },
  { id: 'produktif', label: '4. Usia Produktif', icon: 'fa-user-check' },
  { id: 'lansia', label: '5. Lansia', icon: 'fa-person-cane' },
  { id: 'skrining', label: '6. Deteksi Dini & TBC', icon: 'fa-lungs-virus' },
  { id: 'laporan', label: 'Laporan & Cetak', icon: 'fa-print' },
  { id: 'master', label: 'Jadwal & Master', icon: 'fa-calendar-days' }
];

window.posyanduState = window.posyanduState || {
  subTab: 'ringkasan',
  filterPos: 'ALL',
  filterStatus: 'AKTIF',
  filterCatat: 'ALL', // ALL | SUDAH | BELUM
  filterKia: 'ALL', // ALL | Hamil | Nifas | Menyusui
  periode: new Date().toISOString().slice(0, 7), // yyyy-MM
  search: '',
  page: 1,
  perPage: 25,
  loaded: false
};

function getPosyanduData_() {
  if (!appData.posyandu) {
    appData.posyandu = {
      master: [], bumil: [], balita: [], remaja: [],
      produktif: [], lansia: [], skrining: [], jadwal: [],
      pindah_log: [], riwayat: []
    };
  }
  if (!Array.isArray(appData.posyandu.riwayat)) appData.posyandu.riwayat = [];
  return appData.posyandu;
}

function getAllowedPosyanduList_() {
  if (!currentUser || currentUser.role === 'admin_lengkap') return ['ALL'];
  const raw = currentUser.allowedPosyandu;
  if (!raw) return ['ALL'];
  const arr = Array.isArray(raw) ? raw : String(raw).split(',');
  const cleaned = arr.map(s => String(s || '').trim().toUpperCase()).filter(Boolean);
  return cleaned.length ? cleaned : ['ALL'];
}

function getAllowedPosyanduSubtabs_() {
  const allIds = POSYANDU_SUBTABS.map(t => t.id);
  if (!currentUser || currentUser.role === 'admin_lengkap') return allIds;
  if (!Array.isArray(currentUser.allowedPosyanduSubtabs) || currentUser.allowedPosyanduSubtabs.length === 0) return allIds;
  return currentUser.allowedPosyanduSubtabs;
}

function canInputPosyandu_() {
  if (!currentUser) return false;
  if (currentUser.role === 'admin_lengkap') return true;
  return String(currentUser.posyanduMode || 'INPUT').toUpperCase() !== 'VIEW';
}
function canEditPosyandu_() { return canInputPosyandu_() && (currentUser?.role === 'admin_lengkap' || currentUser?.canEditPosyandu !== false); }
function canDeletePosyandu_() { return canInputPosyandu_() && (currentUser?.role === 'admin_lengkap' || currentUser?.canDeletePosyandu !== false); }
function canImportPosyandu_() { return canInputPosyandu_() && (currentUser?.role === 'admin_lengkap' || currentUser?.canImportPosyandu !== false); }

function posyanduCalcAgeYears_(tglLahir) {
  if (!tglLahir) return null;
  const s = String(tglLahir).trim();
  let d = null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else {
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (m) d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  if (!d || isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--;
  return Math.max(0, age);
}

function posyanduCalcAgeMonths_(tglLahir) {
  if (!tglLahir) return '';
  const s = String(tglLahir).trim();
  let d = null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else {
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (m) d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  if (!d || isNaN(d.getTime())) return '';
  const now = new Date();
  return Math.max(0, (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()));
}

function posyanduToDateInput_(val) {
  if (!val) return '';
  const s = String(val).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return '';
}

function posyanduIsSudahPeriode_(tabKey, nik, periode) {
  if (!nik || !periode) return false;
  const cleanNik = String(nik).replace(/^'/, '').trim();
  const cat = tabKey.toUpperCase();
  const riw = getPosyanduData_().riwayat || [];
  return riw.some(r =>
    String(r.PERIODE || '').slice(0, 7) === periode &&
    String(r.KATEGORI || '').toUpperCase() === cat &&
    String(r.NIK || '').replace(/^'/, '').trim() === cleanNik
  );
}

function posyanduResolvePosByWilayah_(dusun, rtrw, fallbackPos) {
  const master = getPosyanduData_().master || [];
  const dLow = String(dusun || '').trim().toLowerCase();
  const rtLow = String(rtrw || '').replace(/\s+/g, '').toLowerCase();
  for (const m of master) {
    const cakDusun = String(m.CAKUPAN_DUSUN || m.DUSUN || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    const cakRt = String(m.CAKUPAN_RTRW || '').toLowerCase().split(',').map(s => s.replace(/\s+/g, '').trim()).filter(Boolean);
    const matchDusun = cakDusun.length > 0 && dLow && cakDusun.some(cd => dLow.includes(cd) || cd.includes(dLow));
    const matchRt = cakRt.length === 0 || (rtLow && cakRt.includes(rtLow));
    if (matchDusun && matchRt) return m.ID_POS;
  }
  return fallbackPos !== undefined ? fallbackPos : 'BELUM_TERPETAKAN';
}

function posyanduFindNamaOrtu_(kk) {
  if (!kk || !Array.isArray(appData?.pendudukAktif)) return '';
  const kClean = String(kk).replace(/^'/, '').trim();
  const members = appData.pendudukAktif.filter(p => String(p.KK || '').replace(/^'/, '').trim() === kClean);
  const kepala = members.find(p => String(p.SHDK || '').toUpperCase().includes('KEPALA'));
  const istri = members.find(p => String(p.SHDK || '').toUpperCase().includes('ISTRI'));
  return [kepala?.NAMA, istri?.NAMA].filter(Boolean).join(' / ');
}

function posyanduFilterRows_(rows) {
  const allowed = getAllowedPosyanduList_();
  const selPos = String(window.posyanduState.filterPos || 'ALL').toUpperCase();
  const q = String(window.posyanduState.search || '').toLowerCase().trim();
  return (Array.isArray(rows) ? rows : []).filter(r => {
    const idPos = String(r.ID_POS || '').toUpperCase();
    if (!allowed.includes('ALL') && !allowed.includes(idPos)) return false;
    if (selPos !== 'ALL' && idPos !== selPos) return false;
    if (q) {
      const hay = `${r.NAMA || ''} ${r.NIK || ''} ${r.NAMA_ORTU || ''} ${r.DUSUN || ''} ${r.RT_RW || ''} ${r.JENIS_PENYAKIT || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderPosyanduView() {
  const data = getPosyanduData_();
  const canInput = canInputPosyandu_();
  const allowed = getAllowedPosyanduList_();
  const allowedTabs = getAllowedPosyanduSubtabs_();
  const st = window.posyanduState;

  if (!st.loaded && typeof loadPosyanduData === 'function') {
    st.loaded = true;
    setTimeout(() => loadPosyanduData(false), 150);
  }
  if (!allowed.includes('ALL') && allowed.length === 1) st.filterPos = allowed[0];
  if (!allowedTabs.includes(st.subTab) && allowedTabs.length > 0) st.subTab = allowedTabs[0];

  const posOptions = (data.master || []).filter(m => allowed.includes('ALL') || allowed.includes(String(m.ID_POS || '').toUpperCase()));
  const visibleTabs = POSYANDU_SUBTABS.filter(t => allowedTabs.includes(t.id));

  let bodyHtml = '';
  if (st.subTab === 'ringkasan') bodyHtml = renderPosyanduRingkasan_(data);
  else if (st.subTab === 'laporan') bodyHtml = renderPosyanduLaporan_(data, posOptions);
  else if (st.subTab === 'master') bodyHtml = renderPosyanduMaster_(data, canInput);
  else bodyHtml = renderPosyanduSasaranShell_(st.subTab, data, canInput);

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <i class="fa-solid fa-heart-pulse text-rose-600"></i> Layanan Posyandu
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Mode: <strong class="${canInput ? 'text-emerald-700' : 'text-amber-700'}">${canInput ? 'INPUT / KELOLA' : 'VIEW'}</strong>
            • Periode Aktif: <strong class="text-rose-600">${escapeHtml(st.periode)}</strong>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5">
            <span class="text-[11px] font-bold text-slate-500">Periode:</span>
            <input type="month" value="${escapeHtml(st.periode)}"
              onchange="window.posyanduState.periode=this.value; window.posyanduState.page=1; renderApp();"
              class="bg-transparent text-xs font-bold text-slate-800 focus:outline-none" />
          </div>
          <select onchange="window.posyanduState.filterPos=this.value; window.posyanduState.page=1; renderApp();"
            class="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-700">
            ${allowed.includes('ALL') ? `<option value="ALL" ${st.filterPos === 'ALL' ? 'selected' : ''}>Semua Posyandu</option>` : ''}
            <option value="BELUM_TERPETAKAN" ${st.filterPos === 'BELUM_TERPETAKAN' ? 'selected' : ''}>Belum Terpetakan</option>
            ${posOptions.map(p => `<option value="${escapeHtml(p.ID_POS)}" ${st.filterPos === p.ID_POS ? 'selected' : ''}>${escapeHtml(p.NAMA_POS || p.ID_POS)}</option>`).join('')}
          </select>
          <button type="button" onclick="if(typeof loadPosyanduData==='function') loadPosyanduData(true);"
            class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i class="fa-solid fa-rotate"></i> Tarik Data
          </button>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5">
        ${visibleTabs.map(t => `
          <button type="button" onclick="window.posyanduState.subTab='${t.id}'; window.posyanduState.page=1; window.posyanduState.search=''; renderApp();"
            class="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition border ${
              st.subTab === t.id
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }">
            <i class="fa-solid ${t.icon}"></i> ${escapeHtml(t.label)}
          </button>
        `).join('')}
      </div>

      ${bodyHtml}
    </div>
  `;
}

/* ===== [SUB-1] RINGKASAN & PANTAU RISIKO ===== */
function renderPosyanduRingkasan_(data) {
  const countAktif = (rows) => posyanduFilterRows_(rows).filter(r => String(r.STATUS_AKTIF || 'AKTIF').toUpperCase() === 'AKTIF').length;
  const risks = [];

  // 1. Bumil / Nifas / Busui
  posyanduFilterRows_(data.bumil).forEach(r => {
    if (String(r.STATUS_AKTIF || 'AKTIF').toUpperCase() !== 'AKTIF') return;
    const lila = parseFloat(String(r.LILA_CM || '').replace(',', '.')) || 0;
    const hb = parseFloat(String(r.HB_DARAH || '').replace(',', '.')) || 0;
    const tdSys = parseInt(String(r.TD_TENSI || '').split('/')[0], 10) || 0;
    const resti = String(r.STATUS_ANEMIA_RESTI || '').toLowerCase();
    if ((lila > 0 && lila < 23.5) || (hb > 0 && hb < 11) || tdSys >= 140 || resti.includes('resti') || resti.includes('anemia') || resti.includes('kek')) {
      risks.push({ sasaran: 'Bumil/Nifas', nama: r.NAMA, pos: r.ID_POS, info: r.STATUS_ANEMIA_RESTI || `LILA:${lila||'-'} Hb:${hb||'-'} TD:${r.TD_TENSI||'-'}`, tab: 'bumil' });
    }
  });

  // 2. Bayi & Balita
  posyanduFilterRows_(data.balita).forEach(r => {
    if (String(r.STATUS_AKTIF || 'AKTIF').toUpperCase() !== 'AKTIF') return;
    const gizi = String(r.STATUS_GIZI || '').toLowerCase();
    if (String(r.STATUS_PANTAU || '').toUpperCase() === 'PANTAU' || gizi.includes('kurang') || gizi.includes('buruk') || gizi.includes('bgm') || gizi.includes('stunt')) {
      risks.push({ sasaran: 'Balita', nama: r.NAMA, pos: r.ID_POS, info: r.STATUS_GIZI || 'Perlu Pemantauan', tab: 'balita' });
    }
  });

  // 3. Sekolah & Remaja
  posyanduFilterRows_(data.remaja).forEach(r => {
    if (String(r.STATUS_AKTIF || 'AKTIF').toUpperCase() !== 'AKTIF') return;
    const hb = parseFloat(String(r.HB_DARAH || '').replace(',', '.')) || 0;
    const tdSys = parseInt(String(r.TD_TENSI || '').split('/')[0], 10) || 0;
    if ((hb > 0 && hb < 12) || tdSys >= 140 || String(r.STATUS_ANEMIA || '').toLowerCase().includes('anemia')) {
      risks.push({ sasaran: 'Remaja', nama: r.NAMA, pos: r.ID_POS, info: r.STATUS_ANEMIA || `Hb:${hb||'-'} TD:${r.TD_TENSI||'-'}`, tab: 'remaja' });
    }
  });

  // 4 & 5. Usia Produktif & Lansia
  ['produktif', 'lansia'].forEach(k => {
    posyanduFilterRows_(data[k]).forEach(r => {
      if (String(r.STATUS_AKTIF || 'AKTIF').toUpperCase() !== 'AKTIF') return;
      const tdSys = parseInt(String(r.TD_TENSI || '').split('/')[0], 10) || 0;
      const gd = parseFloat(String(r.GULA_DARAH || '').replace(',', '.')) || 0;
      if (tdSys >= 140 || gd >= 200) {
        risks.push({
          sasaran: k === 'produktif' ? 'Usia Produktif' : 'Lansia',
          nama: r.NAMA, pos: r.ID_POS,
          info: `TD:${r.TD_TENSI||'-'} | GD:${r.GULA_DARAH||'-'}`, tab: k
        });
      }
    });
  });

  // 6. Deteksi Dini & TBC
  posyanduFilterRows_(data.skrining).forEach(r => {
    const st = String(r.STATUS_KASUS || 'DIPANTAU').toUpperCase();
    if (st === 'DIPANTAU' || st === 'DIRUJUK') {
      risks.push({ sasaran: 'Deteksi Dini', nama: r.NAMA, pos: r.ID_POS, info: `${r.JENIS_PENYAKIT || 'Kasus'} • ${st}`, tab: 'skrining' });
    }
  });

  const cards = [
    { label: 'Bumil/Nifas/Busui', val: countAktif(data.bumil), color: 'text-rose-700 bg-rose-50' },
    { label: 'Bayi & Balita', val: countAktif(data.balita), color: 'text-sky-700 bg-sky-50' },
    { label: 'Sekolah & Remaja', val: countAktif(data.remaja), color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Usia Produktif', val: countAktif(data.produktif), color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Lansia (≥60 Thn)', val: countAktif(data.lansia), color: 'text-amber-700 bg-amber-50' },
    { label: 'Deteksi Dini / Pendampingan', val: posyanduFilterRows_(data.skrining).filter(r => String(r.STATUS_KASUS || 'DIPANTAU').toUpperCase() !== 'SELESAI').length, color: 'text-purple-700 bg-purple-50' }
  ];

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        ${cards.map(c => `<div class="bg-white rounded-2xl border border-slate-200 p-4">
          <div class="text-[11px] font-bold text-slate-500">${c.label}</div>
          <div class="mt-2 inline-flex px-2.5 py-1 rounded-xl text-xl font-extrabold ${c.color}">${c.val}</div>
        </div>`).join('')}
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-4">
        <div class="text-xs font-extrabold text-slate-900 mb-3 flex items-center gap-2">
          <i class="fa-solid fa-triangle-exclamation text-amber-500"></i> Pantau Risiko (Watchlist Kesehatan) — ${risks.length} Kasus
        </div>
        ${risks.length === 0 ? `<div class="text-xs text-slate-500 py-4 text-center">Tidak ada sasaran risiko tinggi pada pilihan Posyandu ini.</div>` : `
          <div class="space-y-2 max-h-72 overflow-y-auto">
            ${risks.map(r => `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
              <div><span class="font-bold text-slate-900">${escapeHtml(r.nama)}</span><span class="text-slate-500"> • ${escapeHtml(r.sasaran)} (${escapeHtml(r.pos || '-')})</span>
                <div class="text-[11px] text-amber-800 font-semibold">${escapeHtml(r.info)}</div></div>
              <button type="button" onclick="window.posyanduState.subTab='${r.tab}'; renderApp();" class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 text-[11px] font-bold">Lihat</button>
            </div>`).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}

/* ===== [SUB-2] TABEL SASARAN & FILTER SUDAH / BELUM PERIODE ===== */
function renderPosyanduSasaranShell_(tabKey, data, canInput) {
  const st = window.posyanduState;
  const isSkrining = tabKey === 'skrining';
  const showAutoPull = canImportPosyandu_() && ['balita', 'remaja', 'produktif', 'lansia'].includes(tabKey);
  setTimeout(() => updatePosyanduTableOnly(tabKey), 0);

  return `
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <input id="posyanduSearchInput" type="text" value="${escapeHtml(st.search)}"
            oninput="window.posyanduState.search=this.value; window.posyanduState.page=1; updatePosyanduTableOnly('${tabKey}');"
            placeholder="Cari nama / NIK / ortu / dusun..."
            class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold w-52 focus:outline-none focus:ring-2 focus:ring-rose-500/30" />
          <select onchange="window.posyanduState.filterStatus=this.value; window.posyanduState.page=1; updatePosyanduTableOnly('${tabKey}');"
            class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50">
            <option value="AKTIF" ${st.filterStatus === 'AKTIF' ? 'selected' : ''}>${isSkrining ? 'Dipantau / Dirujuk' : 'Aktif'}</option>
            <option value="SELESAI" ${st.filterStatus === 'SELESAI' ? 'selected' : ''}>Riwayat / Selesai</option>
            <option value="ALL" ${st.filterStatus === 'ALL' ? 'selected' : ''}>Semua Status</option>
          </select>
          <select onchange="window.posyanduState.filterCatat=this.value; window.posyanduState.page=1; updatePosyanduTableOnly('${tabKey}');"
            class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-amber-50 text-amber-900">
            <option value="ALL" ${st.filterCatat === 'ALL' ? 'selected' : ''}>Semua Catatan (${escapeHtml(st.periode)})</option>
            <option value="SUDAH" ${st.filterCatat === 'SUDAH' ? 'selected' : ''}>Sudah Dicatat</option>
            <option value="BELUM" ${st.filterCatat === 'BELUM' ? 'selected' : ''}>Belum Dicatat</option>
          </select>
          ${tabKey === 'bumil' ? `
            <select onchange="window.posyanduState.filterKia=this.value; window.posyanduState.page=1; updatePosyanduTableOnly('bumil');"
              class="px-2.5 py-2 rounded-xl border border-rose-300 text-xs font-bold bg-rose-50 text-rose-800">
              <option value="ALL" ${(st.filterKia || 'ALL') === 'ALL' ? 'selected' : ''}>Semua KIA</option>
              <option value="Hamil" ${st.filterKia === 'Hamil' ? 'selected' : ''}>Hamil</option>
              <option value="Nifas" ${st.filterKia === 'Nifas' ? 'selected' : ''}>Nifas</option>
              <option value="Menyusui" ${st.filterKia === 'Menyusui' ? 'selected' : ''}>Menyusui</option>
            </select>
          ` : ''}
          <select onchange="window.posyanduState.perPage=Number(this.value)||25; window.posyanduState.page=1; updatePosyanduTableOnly('${tabKey}');"
            class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50">
            <option value="25" ${st.perPage === 25 ? 'selected' : ''}>25 / hal</option>
            <option value="50" ${st.perPage === 50 ? 'selected' : ''}>50 / hal</option>
            <option value="100" ${st.perPage === 100 ? 'selected' : ''}>100 / hal</option>
          </select>
        </div>
        ${canInput ? `
          <div class="flex flex-wrap items-center gap-2">
            ${showAutoPull ? `<button type="button" onclick="openPosyanduAutoPullModal('${tabKey}')" class="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="fa-solid fa-database"></i> Tarik dari Database</button>` : ''}
            <button type="button" onclick="openPosyanduFormModal('${tabKey}')" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="fa-solid fa-plus"></i> Tambah Data</button>
          </div>
        ` : ''}
      </div>
      <div id="posyanduTableContainer" class="overflow-x-auto"></div>
      <div id="posyanduPaginationContainer" class="p-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"></div>
    </div>
  `;
}

function updatePosyanduTableOnly(tabKey) {
  const wrap = document.getElementById('posyanduTableContainer');
  const pag = document.getElementById('posyanduPaginationContainer');
  if (!wrap) return;

  const data = getPosyanduData_();
  const canInput = canInputPosyandu_();
  const canEdit = canEditPosyandu_();
  const canDel = canDeletePosyandu_();
  const st = window.posyanduState;
  const isSkrining = tabKey === 'skrining';
  const idCol = isSkrining ? 'ID_SKRINING' : 'ID_REG';
  const tglCol = isSkrining ? 'TGL_SKRINING' : 'TGL_PERIKSA';

  const filtered = posyanduFilterRows_(data[tabKey] || []).filter(r => {
    const cur = String(isSkrining ? (r.STATUS_KASUS || 'DIPANTAU') : (r.STATUS_AKTIF || 'AKTIF')).toUpperCase();
    if (st.filterStatus === 'SELESAI' && cur !== 'SELESAI') return false;
    if (st.filterStatus === 'AKTIF' && cur === 'SELESAI') return false;
    if (tabKey === 'bumil' && st.filterKia && st.filterKia !== 'ALL') {
      if (String(r.STATUS_KIA || '').trim().toLowerCase() !== String(st.filterKia).toLowerCase()) return false;
    }
    if (st.filterCatat !== 'ALL') {
      const sudah = posyanduIsSudahPeriode_(tabKey, r.NIK, st.periode);
      if (st.filterCatat === 'SUDAH' && !sudah) return false;
      if (st.filterCatat === 'BELUM' && sudah) return false;
    }
    return true;
  });

  const total = filtered.length;
  const perPage = Number(st.perPage) || 25;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  if (st.page > totalPages) st.page = totalPages;
  if (st.page < 1) st.page = 1;
  const start = (st.page - 1) * perPage;
  const pageRows = filtered.slice(start, start + perPage);

  window.__posCurrentRows = {};
  pageRows.forEach(r => { window.__posCurrentRows[String(r[idCol])] = r; });

  wrap.innerHTML = `
    <table class="w-full text-left text-xs">
      <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
        <tr>
          <th class="px-3 py-2.5">Nama / NIK</th>
          <th class="px-3 py-2.5">JK / Umur</th>
          <th class="px-3 py-2.5">Posyandu</th>
          <th class="px-3 py-2.5">Pencatatan Terakhir</th>
          <th class="px-3 py-2.5">Hasil Pencatatan</th>
          <th class="px-3 py-2.5">Status</th>
          <th class="px-3 py-2.5 text-center">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${pageRows.length === 0 ? `<tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">Belum ada data pada filter ini.</td></tr>` : pageRows.map(r => {
          const idVal = String(r[idCol] || '');
          const nikVal = String(r.NIK || '');
          const isTempNik = nikVal.startsWith('BELUM_NIK_');
          const statusVal = String(isSkrining ? (r.STATUS_KASUS || 'DIPANTAU') : (r.STATUS_AKTIF || 'AKTIF')).toUpperCase();
          const sudah = posyanduIsSudahPeriode_(tabKey, nikVal, st.periode);
          const hasilText = tabKey === 'balita'
            ? `BB:${r.BB_KG || '-'} | TB:${r.TB_CM || '-'} | LILA:${r.LILA_CM || '-'} | LK:${r.LK_CM || '-'}`
            : (tabKey === 'bumil'
                ? `${r.STATUS_KIA || '-'} • UK:${r.USIA_KEHAMILAN_MGG || '-'}mg | BB:${r.BB_KG || '-'} | TD:${r.TD_TENSI || '-'} | Hb:${r.HB_DARAH || '-'}`
                : (tabKey === 'remaja'
                    ? `BB:${r.BB_KG || '-'} | TB:${r.TB_CM || '-'} | IMT:${r.IMT || '-'} | TD:${r.TD_TENSI || '-'} | Hb:${r.HB_DARAH || '-'}`
                    : ((tabKey === 'produktif' || tabKey === 'lansia')
                        ? `TD:${r.TD_TENSI || '-'} | GD:${r.GULA_DARAH || '-'} | Kol:${r.KOLESTEROL || '-'} | AU:${r.ASAM_URAT || '-'}`
                        : `${r.JENIS_PENYAKIT || '-'} • ${r.HASIL_DETEKSI || '-'}`)));
          const subHasil = [r.STATUS_GIZI, r.STATUS_ANEMIA_RESTI, r.STATUS_ANEMIA, r.IMUNISASI, r.TINDAK_LANJUT, r.RUJUKAN].filter(Boolean).join(' • ');
          return `
            <tr class="hover:bg-slate-50">
              <td class="px-3 py-2.5">
                <div class="font-bold text-slate-900">${escapeHtml(r.NAMA || '-')}</div>
                <div class="text-[10px] font-mono ${isTempNik ? 'text-amber-700 font-bold' : 'text-slate-500'}">${escapeHtml(nikVal || '-')}</div>
                ${r.NAMA_ORTU ? `<div class="text-[10px] text-slate-400">Ortu: ${escapeHtml(r.NAMA_ORTU)}</div>` : ''}
              </td>
              <td class="px-3 py-2.5 whitespace-nowrap">${escapeHtml(r.JK || '-')} • ${r.UMUR_BLN ? escapeHtml(r.UMUR_BLN) + ' bln' : (r.UMUR_THN ? escapeHtml(r.UMUR_THN) + ' thn' : '-')}</td>
              <td class="px-3 py-2.5 whitespace-nowrap">${escapeHtml(r.ID_POS || '-')}</td>
              <td class="px-3 py-2.5 whitespace-nowrap">${escapeHtml(r[tglCol] || '-')}</td>
              <td class="px-3 py-2.5">
                <div class="font-semibold text-slate-800">${escapeHtml(hasilText)}</div>
                ${subHasil ? `<div class="text-[11px] text-emerald-700">${escapeHtml(subHasil)}</div>` : ''}
              </td>
              <td class="px-3 py-2.5 whitespace-nowrap space-y-1">
                <div><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${statusVal === 'SELESAI' ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'}">${escapeHtml(statusVal)}</span></div>
                ${statusVal !== 'SELESAI' ? `<div><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${sudah ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}">${sudah ? 'SUDAH' : 'BELUM'} (${escapeHtml(st.periode)})</span></div>` : ''}
              </td>
              <td class="px-3 py-2.5">
                <div class="flex items-stretch justify-center gap-1.5">
                  ${canInput && statusVal !== 'SELESAI' ? `
                    <button type="button" onclick="openPosyanduFormModal('${tabKey}', '${escapeHtml(idVal)}', 'proses')"
                      class="px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center">
                      Proses
                    </button>
                  ` : ''}
                  <div class="grid grid-cols-2 gap-1">
                    <button type="button" onclick="openPosyanduDetailModal('${escapeHtml(nikVal)}','${escapeHtml(r.NAMA || '')}')"
                      class="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 text-[10px] font-bold hover:bg-sky-100">Detail</button>
                    ${canInput && statusVal !== 'SELESAI'
                      ? (isTempNik
                          ? `<button type="button" onclick="openPosyanduTautkanNikModal('${tabKey}','${escapeHtml(idVal)}','${escapeHtml(r.NAMA || '')}')" class="px-2 py-1 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold hover:bg-amber-200">Tautkan NIK</button>`
                          : `<button type="button" onclick="openPosyanduArsipModal('${tabKey}','${escapeHtml(idVal)}','${escapeHtml(r.NAMA || '')}')" class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-bold hover:bg-slate-200">Selesai</button>`)
                      : `<span class="px-2 py-1 rounded-lg bg-slate-50 text-slate-300 text-[10px] text-center">Selesai</span>`}
                    ${canEdit
                      ? `<button type="button" onclick="openPosyanduFormModal('${tabKey}', '${escapeHtml(idVal)}', 'edit')" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-bold hover:bg-amber-100">Edit</button>`
                      : `<span class="px-2 py-1 rounded-lg bg-slate-50 text-slate-300 text-[10px] text-center">Edit</span>`}
                    ${canDel
                      ? `<button type="button" onclick="openPosyanduDeleteModal('${tabKey}','${escapeHtml(idVal)}','${escapeHtml(r.NAMA || '')}')" class="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[10px] font-bold hover:bg-rose-100">Hapus</button>`
                      : `<span class="px-2 py-1 rounded-lg bg-slate-50 text-slate-300 text-[10px] text-center">Hapus</span>`}
                  </div>
                </div>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;

  if (pag) {
    pag.innerHTML = `
      <div>Menampilkan <strong>${total === 0 ? 0 : start + 1}</strong>–<strong>${Math.min(start + perPage, total)}</strong> dari <strong>${total}</strong> data</div>
      <div class="flex items-center gap-1.5">
        <button type="button" ${st.page <= 1 ? 'disabled' : ''} onclick="window.posyanduState.page--; updatePosyanduTableOnly('${tabKey}');" class="px-2.5 py-1 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Prev</button>
        <span class="px-2 font-bold">Hal ${st.page} / ${totalPages}</span>
        <button type="button" ${st.page >= totalPages ? 'disabled' : ''} onclick="window.posyanduState.page++; updatePosyanduTableOnly('${tabKey}');" class="px-2.5 py-1 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Next</button>
      </div>
    `;
  }
}
window.updatePosyanduTableOnly = updatePosyanduTableOnly;

/* ===== [SUB-3] DETAIL, GRAFIK PERKEMBANGAN & RIWAYAT ===== */
function openPosyanduDetailModal(nik, nama) {
  const data = getPosyanduData_();
  const cleanNik = String(nik || '').replace(/^'/, '').trim();
  const profil = ['balita', 'bumil', 'remaja', 'produktif', 'lansia', 'skrining']
    .flatMap(k => data[k] || []).find(r => String(r.NIK || '').replace(/^'/, '').trim() === cleanNik) || {};
  const history = (data.riwayat || [])
    .filter(r => cleanNik && String(r.NIK || '').replace(/^'/, '').trim() === cleanNik)
    .sort((a, b) => String(a.TGL_PERIKSA || '').localeCompare(String(b.TGL_PERIKSA || '')));

  // Grafik sederhana SVG untuk Berat Badan (BB_KG)
  const bbPts = history.map((h, i) => ({ x: i, y: parseFloat(String(h.BB_KG || '').replace(',', '.')) || 0, label: h.PERIODE || h.TGL_PERIKSA })).filter(p => p.y > 0);
  let chartHtml = `<div class="text-[11px] text-slate-400 text-center py-4">Belum cukup data BB untuk grafik perkembangan.</div>`;
  if (bbPts.length >= 2) {
    const maxY = Math.max(...bbPts.map(p => p.y), 1);
    const minY = Math.min(...bbPts.map(p => p.y), 0);
    const spanY = Math.max(1, maxY - minY);
    const ptsStr = bbPts.map((p, i) => {
      const x = 30 + (i * (340 / (bbPts.length - 1)));
      const y = 90 - (((p.y - minY) / spanY) * 70);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    chartHtml = `
      <svg viewBox="0 0 400 110" class="w-full h-28 bg-sky-50/50 rounded-xl border border-sky-100">
        <polyline fill="none" stroke="#0284c7" stroke-width="2.5" points="${ptsStr}" />
        ${bbPts.map((p, i) => {
          const x = 30 + (i * (340 / (bbPts.length - 1)));
          const y = 90 - (((p.y - minY) / spanY) * 70);
          return `<circle cx="${x}" cy="${y}" r="3.5" fill="#0369a1" />
            <text x="${x}" y="${y - 7}" font-size="8" text-anchor="middle" fill="#0f172a">${p.y}</text>
            <text x="${x}" y="104" font-size="7" text-anchor="middle" fill="#64748b">${String(p.label).slice(0, 7)}</text>`;
        }).join('')}
      </svg>
    `;
  }

  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <div class="flex items-start justify-between border-b border-slate-100 pb-2">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(nama || profil.NAMA || '-')}</h3>
          <div class="text-slate-500 font-mono">${escapeHtml(cleanNik || '-')}</div>
        </div>
        <button type="button" onclick="closeGlobalModal()" class="px-3 py-1 rounded-lg border border-slate-300 font-bold">Tutup</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
        <div><span class="text-slate-500">No. KK:</span> <strong class="font-mono">${escapeHtml(profil.NO_KK || '-')}</strong></div>
        <div><span class="text-slate-500">Posyandu:</span> <strong>${escapeHtml(profil.ID_POS || '-')}</strong></div>
        <div><span class="text-slate-500">Nama Orang Tua:</span> <strong>${escapeHtml(profil.NAMA_ORTU || '-')}</strong></div>
        <div><span class="text-slate-500">Alamat:</span> <strong>${escapeHtml(profil.DUSUN || '-')} RT/RW ${escapeHtml(profil.RT_RW || '-')}</strong></div>
      </div>
      <div>
        <div class="font-bold text-slate-800 mb-1">Grafik Perkembangan Berat Badan (kg)</div>
        ${chartHtml}
      </div>
      <div>
        <div class="font-bold text-slate-800 mb-1">Riwayat Pemeriksaan / Pencatatan (${history.length} kali)</div>
        ${history.length === 0 ? `<div class="py-4 text-center text-slate-400">Belum ada riwayat pemeriksaan tercatat.</div>` : `
          <div class="space-y-1.5 max-h-60 overflow-y-auto">
            ${[...history].reverse().map(h => `
              <div class="p-2.5 rounded-xl bg-white border border-slate-200">
                <div class="flex justify-between font-bold text-slate-900">
                  <span>${escapeHtml(h.TGL_PERIKSA || '-')} (${escapeHtml(h.PERIODE || '-')}) — ${escapeHtml(h.KATEGORI || '-')}</span>
                  <span class="text-emerald-700">${escapeHtml(h.ID_POS || '-')}</span>
                </div>
                <div class="text-[11px] text-slate-600 mt-0.5">BB:${h.BB_KG||'-'} | TB:${h.TB_CM||'-'} | LILA:${h.LILA_CM||'-'} | LK:${h.LK_CM||'-'} | TD:${h.TD_TENSI||'-'} ${h.STATUS_GIZI_HASIL ? '• ' + escapeHtml(h.STATUS_GIZI_HASIL) : ''}</div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `);
}

/* ===== [SUB-4] FORM TAMBAH, EDIT & PROSES KUNJUNGAN ===== */
function posyanduSearchPendudukInput_(q) {
  const box = document.getElementById('posDbSearchResults');
  if (!box) return;
  const term = String(q || '').toLowerCase().trim();
  if (term.length < 2) {
    box.innerHTML = '';
    box.classList.add('hidden');
    return;
  }
  const matches = (Array.isArray(appData?.pendudukAktif) ? appData.pendudukAktif : [])
    .filter(p => `${p.NAMA || ''} ${p.NIK || ''}`.toLowerCase().includes(term))
    .slice(0, 8);
  if (matches.length === 0) {
    box.innerHTML = `<div class="p-2 text-[11px] text-amber-700">Tidak ditemukan di database. Kosongkan NIK untuk simpan sementara & kirim notif ke Admin Desa.</div>`;
    box.classList.remove('hidden');
    return;
  }
  window.__posDbMatches = matches;
  box.innerHTML = matches.map((p, i) => `
    <button type="button" onclick="posyanduPickPendudukDb_(${i})"
      class="w-full text-left px-3 py-2 hover:bg-sky-50 border-b border-slate-100 text-xs">
      <div class="font-bold text-slate-900">${escapeHtml(p.NAMA || '-')} <span class="font-mono text-[10px] text-slate-500">(${escapeHtml(p.NIK || '-')})</span></div>
      <div class="text-[10px] text-slate-500">KK: ${escapeHtml(p.KK || '-')} • ${escapeHtml(p.DUSUN || '-')} RT/RW ${escapeHtml(p['RT/RW'] || '-')}</div>
    </button>
  `).join('');
  box.classList.remove('hidden');
}

function posyanduPickPendudukDb_(idx) {
  const p = (window.__posDbMatches || [])[idx];
  const form = document.getElementById('posDynamicForm');
  if (!p || !form) return;
  const setVal = (name, val) => { const el = form.querySelector(`[name="${name}"]`); if (el) el.value = val || ''; };
  const tglLahir = p['TANGGAL LAHIR'] || p.TGL_LAHIR || '';
  setVal('NIK', p.NIK);
  setVal('NO_KK', p.KK);
  setVal('NAMA', p.NAMA);
  setVal('NAMA_ORTU', posyanduFindNamaOrtu_(p.KK));
  setVal('JK', String(p['JENIS KELAMIN'] || p.JK || '').toUpperCase().startsWith('P') ? 'P' : 'L');
  setVal('TGL_LAHIR', posyanduToDateInput_(tglLahir));
  setVal('UMUR_BLN', posyanduCalcAgeMonths_(tglLahir));
  setVal('UMUR_THN', posyanduCalcAgeYears_(tglLahir));
  setVal('DUSUN', p.DUSUN);
  setVal('RT_RW', p['RT/RW']);
  setVal('ID_POS', posyanduResolvePosByWilayah_(p.DUSUN, p['RT/RW'], 'BELUM_TERPETAKAN'));
  const box = document.getElementById('posDbSearchResults');
  if (box) box.classList.add('hidden');
}

function openPosyanduFormModal(tabKey, rowId = '', mode = 'tambah') {
  const today = new Date().toISOString().slice(0, 10);
  const data = getPosyanduData_();
  const isMaster = tabKey === 'master';
  const isJadwal = tabKey === 'jadwal';
  const isSkrining = tabKey === 'skrining';
  const existing = rowId ? ((window.__posCurrentRows && window.__posCurrentRows[rowId]) || {}) : {};
  const titleMap = {
    tambah: 'Input Baru',
    edit: 'Edit Data',
    proses: `Proses Pencatatan (${window.posyanduState.periode})`
  };
  const posOpts = `<option value="BELUM_TERPETAKAN" ${existing.ID_POS === 'BELUM_TERPETAKAN' ? 'selected' : ''}>-- Belum Terpetakan --</option>` +
    (data.master || []).map(p => `<option value="${escapeHtml(p.ID_POS)}" ${(existing.ID_POS || window.posyanduState.filterPos) === p.ID_POS ? 'selected' : ''}>${escapeHtml(p.NAMA_POS || p.ID_POS)}</option>`).join('');

  let fieldsHtml = '';
  if (isMaster) {
    fieldsHtml = `
      <input name="ID_POS" required value="${escapeHtml(existing.ID_POS || '')}" placeholder="ID Posyandu (mis: POS_SALMON)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <input name="NAMA_POS" required value="${escapeHtml(existing.NAMA_POS || '')}" placeholder="Nama Posyandu (mis: Posyandu Salmon)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <div class="grid grid-cols-2 gap-2">
        <input name="DUSUN" value="${escapeHtml(existing.DUSUN || '')}" placeholder="Dusun Posko" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        <input name="RT_RW" value="${escapeHtml(existing.RT_RW || '')}" placeholder="RT/RW Posko (mis: 002/002)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      <input name="CAKUPAN_DUSUN" value="${escapeHtml(existing.CAKUPAN_DUSUN || '')}" placeholder="Cakupan Dusun (pisah koma, mis: MOJOLEGI, BENDO)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <input name="CAKUPAN_RTRW" value="${escapeHtml(existing.CAKUPAN_RTRW || '')}" placeholder="Cakupan RT/RW opsional (mis: 001/001, 002/001)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <div class="grid grid-cols-2 gap-2">
        <input name="KETUA_KADER" value="${escapeHtml(existing.KETUA_KADER || '')}" placeholder="Ketua Kader" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        <input name="NO_HP" value="${escapeHtml(existing.NO_HP || '')}" placeholder="No. HP Kader" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      <select name="STATUS" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
        <option value="AKTIF" ${(existing.STATUS || 'AKTIF') === 'AKTIF' ? 'selected' : ''}>AKTIF</option>
        <option value="NONAKTIF" ${existing.STATUS === 'NONAKTIF' ? 'selected' : ''}>NONAKTIF</option>
      </select>
    `;
  } else if (isJadwal) {
    const isRutin = String(existing.KETERANGAN || '').toLowerCase().includes('rutin');
    fieldsHtml = `
      ${existing.ID_JADWAL ? `<input type="hidden" name="ID_JADWAL" value="${escapeHtml(existing.ID_JADWAL)}" />` : ''}
      <div class="grid grid-cols-2 gap-2">
        <div><label class="font-bold text-slate-600">Jenis Jadwal</label>
          <select name="JENIS_JADWAL" onchange="const lbl=document.getElementById('posLblTglJadwal'); if(lbl) lbl.textContent=this.value==='RUTIN'?'Tanggal Mulai / Rutin':'Tanggal Pelaksanaan';"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="SATU_KALI" ${!isRutin ? 'selected' : ''}>1x Jadwal</option>
            <option value="RUTIN" ${isRutin ? 'selected' : ''}>Rutin Bulanan</option>
          </select></div>
        <div><label id="posLblTglJadwal" class="font-bold text-slate-600">${isRutin ? 'Tanggal Mulai / Rutin' : 'Tanggal Pelaksanaan'}</label>
          <input name="TANGGAL" type="date" required value="${escapeHtml(existing.TANGGAL || today)}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
      </div>
      <div><label class="font-bold text-slate-600">Posyandu</label>
        <select name="ID_POS" required class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">${posOpts}</select></div>
      <input name="KEGIATAN" required value="${escapeHtml(existing.KEGIATAN || '')}" placeholder="Nama Kegiatan (mis: Posyandu ILP Rutin)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <input name="LOKASI" value="${escapeHtml(existing.LOKASI || '')}" placeholder="Lokasi" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <div class="grid grid-cols-2 gap-2">
        <input name="TARGET_SASARAN" value="${escapeHtml(existing.TARGET_SASARAN || '')}" placeholder="Target Sasaran" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        <input name="HADIR" readonly value="${escapeHtml(existing.HADIR || 'Otomatis dari riwayat')}" placeholder="Otomatis dari riwayat" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-500" />
      </div>
      <input name="KETERANGAN" value="${escapeHtml(existing.KETERANGAN || '')}" placeholder="Keterangan" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
    `;
  } else {
    const idCol = isSkrining ? 'ID_SKRINING' : 'ID_REG';
    const tglCol = isSkrining ? 'TGL_SKRINING' : 'TGL_PERIKSA';
    fieldsHtml = `
      ${existing[idCol] ? `<input type="hidden" name="${idCol}" value="${escapeHtml(existing[idCol])}" />` : ''}
      ${mode === 'tambah' ? `
        <div class="relative p-2.5 rounded-xl bg-sky-50 border border-sky-200">
          <label class="block text-[11px] font-bold text-sky-900 mb-1">Cari Warga dari Database (PENDATAAN 2023)</label>
          <input type="text" oninput="posyanduSearchPendudukInput_(this.value)" placeholder="Ketik min. 2 huruf Nama / NIK..."
            class="w-full px-3 py-2 rounded-xl border border-sky-300 bg-white text-xs" />
          <div id="posDbSearchResults" class="hidden mt-1 max-h-48 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-lg"></div>
        </div>
      ` : ''}
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">${isSkrining ? 'Tanggal Skrining' : 'Tanggal Pencatatan'}</label>
          <input name="${tglCol}" type="date" required value="${escapeHtml(mode === 'proses' ? today : (posyanduToDateInput_(existing[tglCol]) || today))}"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Posyandu</label>
          <select name="ID_POS" required class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">${posOpts}</select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">NIK (16 digit)</label>
          <input name="NIK" maxlength="16" inputmode="numeric"
            oninput="this.value=this.value.replace(/\\D/g,'').slice(0,16)"
            value="${escapeHtml(String(existing.NIK || '').replace(/^BELUM_NIK_.*$/, ''))}"
            placeholder="NIK 16 digit (kosongkan jika belum ada)"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-600 mb-0.5">No. KK (16 digit)</label>
          <input name="NO_KK" maxlength="16" inputmode="numeric"
            oninput="this.value=this.value.replace(/\\D/g,'').slice(0,16)"
            value="${escapeHtml(String(existing.NO_KK || '').replace(/^'/, ''))}"
            placeholder="No. KK 16 digit"
            class="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" />
        </div>
      </div>
      <input name="NAMA" required value="${escapeHtml(existing.NAMA || '')}" placeholder="Nama Lengkap" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      ${tabKey === 'balita' ? `<input name="NAMA_ORTU" value="${escapeHtml(existing.NAMA_ORTU || '')}" placeholder="Nama Orang Tua (Ayah / Ibu)" class="w-full px-3 py-2 rounded-xl border border-slate-300" />` : ''}
      <div class="grid grid-cols-2 gap-2">
        <input name="DUSUN" value="${escapeHtml(existing.DUSUN || '')}" placeholder="Dusun" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        <input name="RT_RW" value="${escapeHtml(existing.RT_RW || '')}" placeholder="RT/RW" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      </div>
      ${tabKey === 'bumil' ? `
        <div class="grid grid-cols-3 gap-2">
          <select name="STATUS_KIA" class="px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="Hamil" ${(existing.STATUS_KIA || 'Hamil') === 'Hamil' ? 'selected' : ''}>Hamil</option>
            <option value="Nifas" ${existing.STATUS_KIA === 'Nifas' ? 'selected' : ''}>Nifas</option>
            <option value="Menyusui" ${existing.STATUS_KIA === 'Menyusui' ? 'selected' : ''}>Menyusui</option>
          </select>
          <input name="USIA_KEHAMILAN_MGG" inputmode="numeric" value="${escapeHtml(existing.USIA_KEHAMILAN_MGG || '')}" placeholder="Usia Kehamilan (mgg)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TP_HPL" type="date" value="${escapeHtml(existing.TP_HPL || '')}" title="TP / HPL" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input name="BB_KG" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.BB_KG || ''))}" placeholder="BB (kg)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TD_TENSI" inputmode="tel" value="${escapeHtml(mode === 'proses' ? '' : (existing.TD_TENSI || ''))}" placeholder="Tensi (120/80)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="LILA_CM" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.LILA_CM || ''))}" placeholder="LILA (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="HB_DARAH" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.HB_DARAH || ''))}" placeholder="Hb (g/dL)" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input name="TTD_FE" value="${escapeHtml(mode === 'proses' ? '' : (existing.TTD_FE || ''))}" placeholder="TTD / Fe" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="STATUS_ANEMIA_RESTI" value="${escapeHtml(mode === 'proses' ? '' : (existing.STATUS_ANEMIA_RESTI || ''))}" placeholder="Status Anemia / Resti" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input name="EDUKASI" value="${escapeHtml(mode === 'proses' ? '' : (existing.EDUKASI || ''))}" placeholder="Edukasi" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="RUJUKAN" value="${escapeHtml(mode === 'proses' ? '' : (existing.RUJUKAN || ''))}" placeholder="Rujukan" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
      ` : tabKey === 'balita' ? `
        <div class="grid grid-cols-3 gap-2">
          <select name="JK" class="px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="L" ${(existing.JK || 'L') === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
            <option value="P" ${existing.JK === 'P' ? 'selected' : ''}>Perempuan (P)</option>
          </select>
          <input name="TGL_LAHIR" type="date" value="${escapeHtml(posyanduToDateInput_(existing.TGL_LAHIR))}" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="UMUR_BLN" inputmode="numeric" value="${escapeHtml(existing.UMUR_BLN || '')}" placeholder="Umur (bln)" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input name="BB_KG" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.BB_KG || ''))}" placeholder="BB (kg)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TB_CM" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.TB_CM || ''))}" placeholder="TB/PB (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="LK_CM" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.LK_CM || ''))}" placeholder="LK (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="LILA_CM" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.LILA_CM || ''))}" placeholder="LILA (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input name="STATUS_GIZI" value="${escapeHtml(mode === 'proses' ? '' : (existing.STATUS_GIZI || ''))}" placeholder="Status Gizi / Ket (N / T)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <select name="STATUS_PANTAU" class="px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="NORMAL" ${(existing.STATUS_PANTAU || 'NORMAL') === 'NORMAL' ? 'selected' : ''}>NORMAL</option>
            <option value="PANTAU" ${existing.STATUS_PANTAU === 'PANTAU' ? 'selected' : ''}>PANTAU</option>
          </select>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input name="IMUNISASI" value="${escapeHtml(mode === 'proses' ? '' : (existing.IMUNISASI || ''))}" placeholder="Imunisasi" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="VIT_A" value="${escapeHtml(mode === 'proses' ? '' : (existing.VIT_A || ''))}" placeholder="Vit A" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="OBAT_CACING" value="${escapeHtml(mode === 'proses' ? '' : (existing.OBAT_CACING || ''))}" placeholder="Obat Cacing" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="PMT" value="${escapeHtml(mode === 'proses' ? '' : (existing.PMT || ''))}" placeholder="PMT" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
      ` : tabKey === 'remaja' ? `
        <div class="grid grid-cols-3 gap-2">
          <select name="JK" class="px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="L" ${(existing.JK || 'L') === 'L' ? 'selected' : ''}>L</option>
            <option value="P" ${existing.JK === 'P' ? 'selected' : ''}>P</option>
          </select>
          <input name="TGL_LAHIR" type="date" value="${escapeHtml(posyanduToDateInput_(existing.TGL_LAHIR))}" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="UMUR_THN" inputmode="numeric" value="${escapeHtml(existing.UMUR_THN || '')}" placeholder="Umur (thn)" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input name="BB_KG" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.BB_KG || ''))}" placeholder="BB (kg)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TB_CM" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.TB_CM || ''))}" placeholder="TB (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="IMT" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.IMT || ''))}" placeholder="IMT" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TD_TENSI" inputmode="tel" value="${escapeHtml(mode === 'proses' ? '' : (existing.TD_TENSI || ''))}" placeholder="Tensi" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-3 gap-2">
          <input name="HB_DARAH" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.HB_DARAH || ''))}" placeholder="Hb (g/dL)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TTD_REMATRI" value="${escapeHtml(mode === 'proses' ? '' : (existing.TTD_REMATRI || ''))}" placeholder="TTD Rematri" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="STATUS_ANEMIA" value="${escapeHtml(mode === 'proses' ? '' : (existing.STATUS_ANEMIA || ''))}" placeholder="Status Anemia" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <input name="EDUKASI_GIZI_PHBS_KESPRO" value="${escapeHtml(mode === 'proses' ? '' : (existing.EDUKASI_GIZI_PHBS_KESPRO || ''))}" placeholder="Edukasi Gizi / PHBS / Kespro" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      ` : (tabKey === 'produktif' || tabKey === 'lansia') ? `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <select name="JK" class="px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="L" ${(existing.JK || 'L') === 'L' ? 'selected' : ''}>L</option>
            <option value="P" ${existing.JK === 'P' ? 'selected' : ''}>P</option>
          </select>
          <input name="UMUR_THN" inputmode="numeric" value="${escapeHtml(existing.UMUR_THN || '')}" placeholder="Umur (thn)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="BB_KG" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.BB_KG || ''))}" placeholder="BB (kg)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TB_CM" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.TB_CM || ''))}" placeholder="TB (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input name="IMT" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.IMT || ''))}" placeholder="IMT" class="px-3 py-2 rounded-xl border border-slate-300" />
          ${tabKey === 'produktif' ? `<input name="LINGKAR_PERUT" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.LINGKAR_PERUT || ''))}" placeholder="Lingkar Perut (cm)" class="px-3 py-2 rounded-xl border border-slate-300" />` : `<input name="SENAM_LANSIA" value="${escapeHtml(mode === 'proses' ? '' : (existing.SENAM_LANSIA || ''))}" placeholder="Senam Lansia" class="px-3 py-2 rounded-xl border border-slate-300" />`}
          <input name="TD_TENSI" inputmode="tel" value="${escapeHtml(mode === 'proses' ? '' : (existing.TD_TENSI || ''))}" placeholder="Tensi (120/80)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="GULA_DARAH" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.GULA_DARAH || ''))}" placeholder="Gula Darah" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <input name="KOLESTEROL" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.KOLESTEROL || ''))}" placeholder="Kolesterol" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="ASAM_URAT" inputmode="decimal" value="${escapeHtml(mode === 'proses' ? '' : (existing.ASAM_URAT || ''))}" placeholder="Asam Urat" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="${tabKey === 'produktif' ? 'SKRINING_JIWA' : 'SKRINING_DEGENERATIF'}" value="${escapeHtml(mode === 'proses' ? '' : (existing.SKRINING_JIWA || existing.SKRINING_DEGENERATIF || ''))}" placeholder="${tabKey === 'produktif' ? 'Skrining Jiwa' : 'Skrining Degeneratif'}" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <input name="KONSELING" value="${escapeHtml(mode === 'proses' ? '' : (existing.KONSELING || ''))}" placeholder="Konseling" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      ` : `
        <div class="grid grid-cols-2 gap-2">
          <input name="KELOMPOK_SASARAN" value="${escapeHtml(existing.KELOMPOK_SASARAN || '')}" placeholder="Kelompok Sasaran" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="JENIS_PENYAKIT" value="${escapeHtml(existing.JENIS_PENYAKIT || '')}" placeholder="Jenis Penyakit (TBC/DBD/Diare/PTM)" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <input name="GEJALA_SKRINING" value="${escapeHtml(mode === 'proses' ? '' : (existing.GEJALA_SKRINING || ''))}" placeholder="Gejala Skrining" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        <div class="grid grid-cols-2 gap-2">
          <input name="HASIL_DETEKSI" value="${escapeHtml(mode === 'proses' ? '' : (existing.HASIL_DETEKSI || ''))}" placeholder="Hasil Deteksi (Normal/Suspek/Risiko Tinggi)" class="px-3 py-2 rounded-xl border border-slate-300" />
          <input name="TINDAK_LANJUT" value="${escapeHtml(mode === 'proses' ? '' : (existing.TINDAK_LANJUT || ''))}" placeholder="Tindak Lanjut" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="grid grid-cols-3 gap-2">
          <input name="TUJUAN_RUJUKAN" value="${escapeHtml(mode === 'proses' ? '' : (existing.TUJUAN_RUJUKAN || ''))}" placeholder="Tujuan Rujukan" class="px-3 py-2 rounded-xl border border-slate-300" />
          <select name="STATUS_KASUS" class="px-3 py-2 rounded-xl border border-slate-300 bg-white">
            <option value="DIPANTAU" ${(existing.STATUS_KASUS || 'DIPANTAU') === 'DIPANTAU' ? 'selected' : ''}>DIPANTAU</option>
            <option value="DIRUJUK" ${existing.STATUS_KASUS === 'DIRUJUK' ? 'selected' : ''}>DIRUJUK</option>
            <option value="SELESAI" ${existing.STATUS_KASUS === 'SELESAI' ? 'selected' : ''}>SELESAI</option>
          </select>
          <input name="TGL_KONTROL" type="date" value="${escapeHtml(existing.TGL_KONTROL || '')}" title="Tanggal Kontrol" class="px-3 py-2 rounded-xl border border-slate-300" />
        </div>
      `}
      <input name="CATATAN" value="${escapeHtml(mode === 'proses' ? '' : (existing.CATATAN || ''))}" placeholder="Catatan tambahan" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
    `;
  }

  openGlobalModal(`
    <form id="posDynamicForm" onsubmit="submitPosyanduForm(event, '${tabKey}', '${mode}')" class="p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto">
      <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(titleMap[mode] || 'Input Data')} — ${escapeHtml(tabKey.toUpperCase())}</h3>
      ${fieldsHtml}
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">Simpan</button>
      </div>
    </form>
  `);
}

async function submitPosyanduForm(e, tabKey, mode = 'tambah') {
  e.preventDefault();
  const rec = {};
  new FormData(e.target).forEach((v, k) => { rec[k] = String(v || '').trim(); });

  let isTempNew = false;
  if (tabKey === 'jadwal') {
    const jenisJadwal = rec.JENIS_JADWAL || 'SATU_KALI';
    delete rec.JENIS_JADWAL;
    if (jenisJadwal === 'RUTIN' && !String(rec.KETERANGAN || '').toLowerCase().includes('rutin')) {
      rec.KETERANGAN = `[RUTIN BULANAN] ${rec.KETERANGAN || ''}`.trim();
    }
    rec.HADIR = String(posyanduHitungHadirJadwal_(rec.ID_POS, rec.TANGGAL, rec.KETERANGAN));
  } else if (tabKey !== 'master') {
    // Validasi NIK & No. KK harus 16 digit jika diisi
    if (rec.NIK && !/^\d{16}$/.test(rec.NIK)) {
      if (typeof showToast === 'function') showToast('NIK harus terdiri dari tepat 16 digit angka (atau kosongkan jika belum ber-NIK).', 'error');
      return;
    }
    if (rec.NO_KK && !/^\d{16}$/.test(rec.NO_KK)) {
      if (typeof showToast === 'function') showToast('No. KK harus terdiri dari tepat 16 digit angka.', 'error');
      return;
    }

    const existsInDb = rec.NIK && (Array.isArray(appData?.pendudukAktif)
      ? appData.pendudukAktif.some(p => String(p.NIK || '').replace(/^'/, '').trim() === rec.NIK)
      : false);

    if (!rec.NIK) {
      rec.NIK = `BELUM_NIK_${Date.now().toString().slice(-6)}`;
      isTempNew = true;
    } else if (!existsInDb && mode === 'tambah') {
      isTempNew = true;
    }

    rec.KADER = currentUser?.nama || currentUser?.username || '';
    if (tabKey === 'skrining') rec.STATUS_KASUS = rec.STATUS_KASUS || 'DIPANTAU';
    else rec.STATUS_AKTIF = rec.STATUS_AKTIF || 'AKTIF';
  }
  closeGlobalModal();
  const action = mode === 'proses' ? 'posyandu_proses_kunjungan' : 'posyandu_save_row';
  const res = await postToGasDirect({ action, tabKey, record: rec, periode: window.posyanduState.periode });
  if (res && res.status === 'success') {
    if (isTempNew) {
      const posObj = (getPosyanduData_().master || []).find(p => p.ID_POS === rec.ID_POS);
      const namaPos = posObj?.NAMA_POS || rec.ID_POS || '-';
      const keterangan = `Permintaan Input Data Kelahiran / Warga Baru dari Posyandu ${namaPos}: ${rec.NAMA}, Ortu: ${rec.NAMA_ORTU || '-'}, KK: ${rec.NO_KK || '-'}`;
      const newPerm = {
        id: 'PRM-POS-' + Date.now(),
        tanggal: new Date().toISOString().slice(0, 10),
        jenisSurat: 'INPUT DATA POSYANDU',
        pemohon: rec.NAMA,
        nik: rec.NIK,
        kk: rec.NO_KK || '',
        dusun: rec.DUSUN || '',
        rtrw: rec.RT_RW || '',
        keperluan: keterangan,
        status: 'Menunggu Verifikasi',
        pengaju: currentUser?.nama || currentUser?.username || 'Kader Posyandu'
      };
      if (!Array.isArray(appData.permohonanSurat)) appData.permohonanSurat = [];
      appData.permohonanSurat.unshift(newPerm);
      if (typeof syncAppStateTabs === 'function') {
        syncAppStateTabs({ APP_PERMOHONAN: appData.permohonanSurat }, true);
      }
    }
    if (typeof loadPosyanduData === 'function') await loadPosyanduData(false);
    if (typeof showToast === 'function') {
      showToast(isTempNew ? 'Data sementara tersimpan & pemberitahuan dikirim ke Admin Desa!' : (mode === 'proses' ? 'Pencatatan periode tersimpan ke Riwayat!' : 'Data Posyandu berhasil disimpan!'), 'success');
    }
  } else {
    if (typeof showToast === 'function') showToast('Gagal menyimpan: ' + ((res && res.message) || 'Server error'), 'error');
  }
}

/* ===== [SUB-5] TARIK OTOMATIS DARI DATABASE (AUTO-MAPPING -> BELUM_TERPETAKAN) ===== */
function openPosyanduAutoPullModal(tabKey) {
  openGlobalModal(`
    <form onsubmit="submitPosyanduAutoPull(event, '${tabKey}')" class="p-5 space-y-3 text-xs">
      <h3 class="text-sm font-extrabold text-slate-900">Tarik Otomatis Sasaran Baru (${escapeHtml(tabKey.toUpperCase())})</h3>
      <p class="text-slate-600">Sistem akan memetakan Posyandu otomatis berdasarkan <strong>CAKUPAN_DUSUN & CAKUPAN_RTRW</strong>. Warga yang alamatnya belum cocok otomatis disimpan sebagai <strong>BELUM_TERPETAKAN</strong> agar bisa dipilih manual oleh kader.</p>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold">Tarik Sekarang</button>
      </div>
    </form>
  `);
}

async function submitPosyanduAutoPull(e, tabKey) {
  e.preventDefault();
  const existingNiks = new Set((getPosyanduData_()[tabKey] || []).map(r => String(r.NIK || '').replace(/^'/, '').trim()));
  const today = new Date().toISOString().slice(0, 10);

  const candidates = (Array.isArray(appData?.pendudukAktif) ? appData.pendudukAktif : []).filter(p => {
    const nik = String(p.NIK || '').trim();
    if (!nik || existingNiks.has(nik)) return false;
    const age = posyanduCalcAgeYears_(p['TANGGAL LAHIR'] || p.TGL_LAHIR);
    if (age === null) return false;
    if (tabKey === 'balita') return age >= 0 && age <= 5;
    if (tabKey === 'remaja') return age >= 6 && age <= 18;
    if (tabKey === 'produktif') return age >= 19 && age <= 59;
    if (tabKey === 'lansia') return age >= 60;
    return false;
  });

  closeGlobalModal();
  if (candidates.length === 0) {
    if (typeof showToast === 'function') showToast('Tidak ada sasaran baru dari database.', 'info');
    return;
  }

  let belumCount = 0;
  const records = candidates.map((p, idx) => {
    const resolvedPos = posyanduResolvePosByWilayah_(p.DUSUN, p['RT/RW'], 'BELUM_TERPETAKAN');
    if (resolvedPos === 'BELUM_TERPETAKAN') belumCount++;
    return {
      ID_REG: `AUTO_${Date.now()}_${idx}`,
      TGL_PERIKSA: today,
      ID_POS: resolvedPos,
      NIK: String(p.NIK || '').trim(),
      NO_KK: String(p.KK || '').trim(),
      NAMA: String(p.NAMA || '').trim(),
      NAMA_ORTU: tabKey === 'balita' ? posyanduFindNamaOrtu_(p.KK) : '',
      JK: String(p['JENIS KELAMIN'] || p.JK || '').toUpperCase().startsWith('P') ? 'P' : 'L',
      TGL_LAHIR: String(p['TANGGAL LAHIR'] || p.TGL_LAHIR || '').trim(),
      UMUR_BLN: posyanduCalcAgeMonths_(p['TANGGAL LAHIR'] || p.TGL_LAHIR),
      UMUR_THN: posyanduCalcAgeYears_(p['TANGGAL LAHIR'] || p.TGL_LAHIR),
      STATUS_AKTIF: 'AKTIF',
      DUSUN: String(p.DUSUN || '').trim(),
      RT_RW: String(p['RT/RW'] || '').trim(),
      KADER: currentUser?.nama || currentUser?.username || ''
    };
  });

  let inserted = 0;
  for (let i = 0; i < records.length; i += 50) {
    const chunk = records.slice(i, i + 50);
    const res = await postToGasDirect({ action: 'posyandu_bulk_save', tabKey, records: chunk });
    if (res && res.status === 'success') {
      inserted += Number(res.insertedCount || chunk.length);
    } else {
      if (typeof showToast === 'function') showToast('Gagal menyimpan ke sheet: ' + ((res && res.message) || 'Cek deploy backend'), 'error');
      return;
    }
  }
  if (typeof loadPosyanduData === 'function') await loadPosyanduData(false);
  if (typeof showToast === 'function') {
    showToast(`Berhasil menarik ${inserted} sasaran (${belumCount} masuk "Belum Terpetakan").`, 'success');
  }
}

/* ===== [SUB-6] HAPUS, ARSIPKAN / SELESAI & TAUTKAN NIK ===== */
function openPosyanduTautkanNikModal(tabKey, id, nama) {
  openGlobalModal(`
    <form onsubmit="submitPosyanduTautkanNik(event, '${tabKey}', '${escapeHtml(id)}')" class="p-5 space-y-3 text-xs">
      <h3 class="text-sm font-extrabold text-slate-900">Tautkan NIK Resmi — ${escapeHtml(nama)}</h3>
      <input name="nikResmi" required maxlength="16" minlength="16" inputmode="numeric" pattern="\\d{16}"
        oninput="this.value=this.value.replace(/\\D/g,'').slice(0,16)"
        placeholder="Masukkan 16 digit NIK resmi" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono" />
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold">Tautkan</button>
      </div>
    </form>
  `);
}

async function submitPosyanduTautkanNik(e, tabKey, id) {
  e.preventDefault();
  const nikResmi = String(new FormData(e.target).get('nikResmi') || '').trim();
  if (!/^\d{16}$/.test(nikResmi)) {
    showToast('NIK resmi harus tepat 16 digit angka.', 'error');
    return;
  }
  closeGlobalModal();
  const res = await postToGasDirect({ action: 'posyandu_tautkan_nik', tabKey, id, nikResmi });
  if (res && res.status === 'success') {
    await loadPosyanduData(false);
    showToast('NIK resmi berhasil ditautkan!', 'success');
  } else {
    showToast('Gagal menautkan NIK: ' + ((res && res.message) || 'Error'), 'error');
  }
}

function openPosyanduDeleteModal(tabKey, id, nama) {
  openGlobalModal(`
    <div class="p-5 space-y-3 text-xs">
      <h3 class="text-sm font-extrabold text-rose-700">Hapus Data Posyandu</h3>
      <p class="text-slate-600">Yakin ingin menghapus <strong>${escapeHtml(nama)}</strong> dari daftar? Riwayat kunjungan sebelumnya tetap aman di POSYANDU_RIWAYAT.</p>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="button" onclick="confirmPosyanduDelete('${tabKey}','${escapeHtml(id)}')" class="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">Ya, Hapus</button>
      </div>
    </div>
  `);
}
async function confirmPosyanduDelete(tabKey, id) {
  closeGlobalModal();
  const res = await postToGasDirect({ action: 'posyandu_delete_row', tabKey, id });
  if (res && res.status === 'success') {
    await loadPosyanduData(false);
    showToast('Data berhasil dihapus.', 'success');
  } else {
    showToast('Gagal menghapus: ' + ((res && res.message) || 'Error'), 'error');
  }
}

function openPosyanduArsipModal(tabKey, id, nama) {
  openGlobalModal(`
    <form onsubmit="submitPosyanduArsip(event, '${tabKey}', '${escapeHtml(id)}')" class="p-5 space-y-3 text-xs">
      <h3 class="text-sm font-extrabold text-slate-900">Selesaikan / Arsipkan: ${escapeHtml(nama)}</h3>
      <input name="tglSelesai" type="date" value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
      <select name="alasan" class="w-full px-3 py-2 rounded-xl border border-slate-300">
        <option value="Sembuh / Kembali Sehat">Sembuh / Kembali Sehat</option>
        <option value="Lulus / Naik Sasaran">Lulus / Naik Sasaran</option>
        <option value="Pindah Domisili">Pindah Domisili</option>
        <option value="Meninggal Dunia">Meninggal Dunia</option>
      </select>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold">Arsipkan</button>
      </div>
    </form>
  `);
}
async function submitPosyanduArsip(e, tabKey, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  closeGlobalModal();
  const res = await postToGasDirect({ action: 'posyandu_arsip_row', tabKey, id, statusBaru: 'SELESAI', tglSelesai: fd.get('tglSelesai'), alasan: fd.get('alasan') });
  if (res && res.status === 'success') { await loadPosyanduData(false); showToast('Data diarsipkan ke Riwayat.', 'success'); }
}

/* ===== [SUB-7] LAPORAN & CETAK BLANGKO ILP ===== */
function renderPosyanduLaporan_(data, posOptions) {
  const st = window.posyanduState;
  return `
    <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
      <div class="text-sm font-extrabold text-slate-900">Laporan & Cetak Posyandu (Format Blangko ILP)</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select id="posLapIdPos" class="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold">
          <option value="ALL">Semua Posyandu</option>
          ${posOptions.map(p => `<option value="${escapeHtml(p.ID_POS)}">${escapeHtml(p.NAMA_POS || p.ID_POS)}</option>`).join('')}
        </select>
        <select id="posLapSasaran" class="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold">
          <option value="balita">2. Bayi & Balita</option>
          <option value="bumil">1. Bumil/Nifas/Busui</option>
          <option value="remaja">3. Sekolah & Remaja</option>
          <option value="produktif">4. Usia Produktif</option>
          <option value="lansia">5. Lansia</option>
          <option value="skrining">6. Deteksi Dini & TBC</option>
        </select>
        <select id="posLapModeWaktu" onchange="const isTgl=this.value==='TANGGAL'; document.getElementById('posLapPeriodeWrap').classList.toggle('hidden', isTgl); document.getElementById('posLapTanggalWrap').classList.toggle('hidden', !isTgl);"
          class="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold">
          <option value="PERIODE">Per Bulan / Periode</option>
          <option value="TANGGAL">Per Tanggal Tertentu</option>
        </select>
        <div id="posLapPeriodeWrap">
          <input id="posLapPeriode" type="month" value="${escapeHtml(st.periode)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold" />
        </div>
        <div id="posLapTanggalWrap" class="hidden">
          <input id="posLapTanggal" type="date" value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold" />
        </div>
        <button type="button" onclick="cetakLaporanPosyandu()" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold lg:col-span-5 sm:col-span-2">
          <i class="fa-solid fa-print mr-1"></i> Cetak Blangko Laporan
        </button>
      </div>
      <div class="text-[11px] text-slate-500">
        * Data diambil dari <strong>POSYANDU_RIWAYAT</strong> sehingga kunjungan yang dicetak benar-benar sesuai <strong>bulan/periode</strong> atau <strong>tanggal pelaksanaan</strong> yang dipilih (aman meski jadwal antar Posyandu berbeda).
      </div>
    </div>
  `;
}

function cetakLaporanPosyandu() {
  const idPos = document.getElementById('posLapIdPos')?.value || 'ALL';
  const sasaran = document.getElementById('posLapSasaran')?.value || 'balita';
  const modeWaktu = document.getElementById('posLapModeWaktu')?.value || 'PERIODE';
  const periodeVal = document.getElementById('posLapPeriode')?.value || window.posyanduState.periode;
  const tglVal = document.getElementById('posLapTanggal')?.value || new Date().toISOString().slice(0, 10);

  const data = getPosyanduData_();
  const catTarget = sasaran.toUpperCase();

  // Peta JK dari tab sasaran agar kolom JK tetap terisi pada blangko
  const jkMap = {};
  (data[sasaran] || []).forEach(r => {
    const cleanNik = String(r.NIK || '').replace(/^'/, '').trim();
    if (cleanNik) jkMap[cleanNik] = r.JK || '-';
  });

  // Ambil & filter dari POSYANDU_RIWAYAT sesuai Posyandu, Kategori, dan Periode/Tanggal
  const rows = (data.riwayat || []).filter(r => {
    if (String(r.KATEGORI || '').toUpperCase() !== catTarget) return false;
    if (idPos !== 'ALL' && String(r.ID_POS || '').toUpperCase() !== idPos.toUpperCase()) return false;
    const rPeriode = String(r.PERIODE || r.TGL_PERIKSA || '').slice(0, 7);
    const rTgl = String(r.TGL_PERIKSA || '').slice(0, 10);
    if (modeWaktu === 'TANGGAL') return rTgl === tglVal;
    return rPeriode === periodeVal;
  }).sort((a, b) => String(a.TGL_PERIKSA || '').localeCompare(String(b.TGL_PERIKSA || '')));

  let labelWaktu = `PERIODE : ${periodeVal}`;
  if (modeWaktu === 'TANGGAL') {
    const dt = new Date(tglVal + 'T00:00:00');
    const tglIndo = !isNaN(dt.getTime())
      ? dt.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
      : tglVal;
    labelWaktu = `HARI / TANGGAL : ${tglIndo}`;
  }

  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<html><head><title>Laporan Posyandu</title><style>
    body{font-family:Arial,sans-serif;padding:18px;font-size:10px;color:#000}
    table{width:100%;border-collapse:collapse;margin-top:10px}
    th,td{border:1px solid #000;padding:4px 3px;text-align:center;vertical-align:middle}
    th{font-size:9px;line-height:1.25;background:#f8fafc}
    td.l{text-align:left;padding-left:6px}
  </style></head><body>
    <h3 style="text-align:center;margin:2px 0;font-size:13px;">HASIL PENIMBANGAN/PENGUKURAN/DETEKSI DINI RISIKO</h3>
    <div style="text-align:center;margin-bottom:8px;font-size:10px;"><strong>SASARAN :</strong> ${catTarget} &nbsp; | &nbsp; <strong>POSYANDU ILP :</strong> ${escapeHtml(idPos)} &nbsp; | &nbsp; <strong>${escapeHtml(labelWaktu)}</strong></div>
    <table>
      <thead>
        <tr>
          <th style="width:4%;">NO</th>
          <th style="width:23%;">NAMA</th>
          <th style="width:4%;">JK</th>
          <th style="width:7%;">UMUR</th>
          <th style="width:7%;">BERAT<br>BADAN<br>(kg)</th>
          <th style="width:7%;">TINGGI<br>BADAN<br>(cm)</th>
          <th style="width:8%;">LINGKAR<br>LENGAN ATAS<br>(cm)</th>
          <th style="width:7%;">LINGKAR<br>KEPALA<br>(cm)</th>
          <th style="width:7%;">LINGKAR<br>PERUT<br>(cm)</th>
          <th style="width:8%;">TEKANAN<br>DARAH<br>(mmHg)</th>
          <th style="width:18%;">KETERANGAN</th>
        </tr>
      </thead>
      <tbody>
        ${rows.length === 0
          ? `<tr><td colspan="11" style="padding:14px;color:#666;">Tidak ada data kunjungan pada filter ${escapeHtml(labelWaktu)}.</td></tr>`
          : rows.map((r, i) => {
              const cleanNik = String(r.NIK || '').replace(/^'/, '').trim();
              return `<tr>
                <td>${i + 1}</td>
                <td class="l">${escapeHtml(r.NAMA || '-')}</td>
                <td>${escapeHtml(jkMap[cleanNik] || '-')}</td>
                <td>${escapeHtml(r.UMUR || '-')}</td>
                <td>${escapeHtml(r.BB_KG || '-')}</td>
                <td>${escapeHtml(r.TB_CM || '-')}</td>
                <td>${escapeHtml(r.LILA_CM || '-')}</td>
                <td>${escapeHtml(r.LK_CM || '-')}</td>
                <td>${escapeHtml(r.LINGKAR_PERUT || '-')}</td>
                <td>${escapeHtml(r.TD_TENSI || '-')}</td>
                <td class="l">${escapeHtml([r.STATUS_GIZI_HASIL, r.IMUNISASI_TINDAK, r.CATATAN].filter(Boolean).join(' • ') || '-')}</td>
              </tr>`;
            }).join('')}
      </tbody>
    </table>
    <script>window.print();<\/script></body></html>`);
  win.document.close();
}

/* ===== [SUB-8] JADWAL & MASTER POSYANDU ===== */
function posyanduHitungHadirJadwal_(idPos, tanggal, ket) {
  const riw = getPosyanduData_().riwayat || [];
  const targetPos = String(idPos || '').toUpperCase();
  const isRutin = String(ket || '').toLowerCase().includes('rutin');
  const tglKey = String(tanggal || '').trim();
  const perKey = tglKey.slice(0, 7);
  const nikSet = new Set();
  riw.forEach(r => {
    if (String(r.ID_POS || '').toUpperCase() !== targetPos) return;
    if (isRutin) {
      if (String(r.PERIODE || r.TGL_PERIKSA || '').slice(0, 7) === perKey) {
        nikSet.add(String(r.NIK || r.ID_RIWAYAT));
      }
    } else if (String(r.TGL_PERIKSA || '').slice(0, 10) === tglKey.slice(0, 10)) {
      nikSet.add(String(r.NIK || r.ID_RIWAYAT));
    }
  });
  return nikSet.size;
}

function renderPosyanduMaster_(data, canInput) {
  const canAdd = canImportPosyandu_();
  const canEdit = canEditPosyandu_();
  const canDel = canDeletePosyandu_();

  window.__posCurrentRows = window.__posCurrentRows || {};
  (data.master || []).forEach(m => { window.__posCurrentRows[String(m.ID_POS)] = m; });
  (data.jadwal || []).forEach(j => { window.__posCurrentRows[String(j.ID_JADWAL)] = j; });

  return `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-slate-900">Master Posyandu Desa</h3>
          ${canAdd ? `<button type="button" onclick="openPosyanduFormModal('master')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">+ Tambah Posyandu</button>` : ''}
        </div>
        ${(data.master || []).map(m => {
          const idPos = String(m.ID_POS || '');
          return `<div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2">
            <div>
              <div class="font-bold text-slate-900">${escapeHtml(m.NAMA_POS || idPos)}</div>
              <div class="text-slate-500 text-[11px]">ID: ${escapeHtml(idPos)} • Cakupan: ${escapeHtml(m.CAKUPAN_DUSUN || m.DUSUN || '-')} ${m.CAKUPAN_RTRW ? '(' + escapeHtml(m.CAKUPAN_RTRW) + ')' : ''}</div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${canEdit ? `<button type="button" onclick="openPosyanduFormModal('master','${escapeHtml(idPos)}','edit')" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-bold hover:bg-amber-100">Edit</button>` : ''}
              ${canDel ? `<button type="button" onclick="openPosyanduDeleteModal('master','${escapeHtml(idPos)}','${escapeHtml(m.NAMA_POS || idPos)}')" class="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[10px] font-bold hover:bg-rose-100">Hapus</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-extrabold text-slate-900">Jadwal Kegiatan Posyandu</h3>
          ${canAdd ? `<button type="button" onclick="openPosyanduFormModal('jadwal')" class="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white font-bold">+ Tambah Jadwal</button>` : ''}
        </div>
        ${(data.jadwal || []).map(j => {
          const idJadwal = String(j.ID_JADWAL || '');
          const isRutin = String(j.KETERANGAN || '').toLowerCase().includes('rutin');
          const hadirAuto = posyanduHitungHadirJadwal_(j.ID_POS, j.TANGGAL, j.KETERANGAN);
          return `<div class="p-3 rounded-xl bg-sky-50/50 border border-sky-200 flex items-start justify-between gap-2">
            <div>
              <div class="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                <span>${escapeHtml(j.TANGGAL || '-')} — ${escapeHtml(j.KEGIATAN || '-')}</span>
                <span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold ${isRutin ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-700'}">${isRutin ? 'RUTIN' : '1x'}</span>
              </div>
              <div class="text-slate-600 text-[11px]">Posyandu: ${escapeHtml(j.ID_POS || '-')} • Lokasi: ${escapeHtml(j.LOKASI || '-')} • Hadir: <strong>${hadirAuto}</strong>${j.TARGET_SASARAN ? ` / ${escapeHtml(j.TARGET_SASARAN)}` : ''}</div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${canEdit ? `<button type="button" onclick="openPosyanduFormModal('jadwal','${escapeHtml(idJadwal)}','edit')" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-bold hover:bg-amber-100">Edit</button>` : ''}
              ${canDel ? `<button type="button" onclick="openPosyanduDeleteModal('jadwal','${escapeHtml(idJadwal)}','${escapeHtml(j.KEGIATAN || idJadwal)}')" class="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[10px] font-bold hover:bg-rose-100">Hapus</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
  `;
}

window.renderPosyanduView = renderPosyanduView;