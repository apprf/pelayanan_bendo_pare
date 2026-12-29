/*************************************************************************
 * MODUL 12: REGISTER SURAT & ARSIP DESA
 * Sub-menu: Surat Pelayanan, Surat Keluar, Surat Masuk, SK, Waris, Custom
 * Penyimpanan: appData.registerArsip (disinkronkan ke tab APP_REGISTER_ARSIP)
 *************************************************************************/

const REGISTER_TABS = [
    {
        id: "pelayanan",
        label: "Surat Pelayanan",
        icon: "fa-file-signature",
        color: "emerald",
        hasNumbering: true,
        defaultKode: "470"
    },
    {
        id: "keluar",
        label: "Surat Keluar Desa",
        icon: "fa-paper-plane",
        color: "violet",
        hasNumbering: true,
        defaultKode: "005"
    },
    { id: "masuk", label: "Surat Masuk Desa", icon: "fa-inbox", color: "teal", hasNumbering: false, defaultKode: "" },
    { id: "sk", label: "Surat Keputusan", icon: "fa-gavel", color: "amber", hasNumbering: true, defaultKode: "188" },
    {
        id: "waris",
        label: "Register Waris",
        icon: "fa-people-roof",
        color: "sky",
        hasNumbering: true,
        defaultKode: "474"
    },
    {
        id: "nikah",
        label: "Register Nikah",
        icon: "fa-ring",
        color: "rose",
        hasNumbering: true,
        defaultKode: "474.2"
    }
];

let activeRegisterTab = "pelayanan";
let registerSearchQuery = "";
let registerPage = 1;
let registerPerPage = 25;
let isRegSubNomorActive = false;
let regPhotoBuffers = [];
let regCameraStream = null;

function getDefaultKodeSuratByTab(tabId) {
    const defaults = {
        pelayanan: [
            { kode: "470", nama: "Kependudukan / Pelayanan Umum" },
            { kode: "401", nama: "SKTM / Kesejahteraan Sosial" },
            { kode: "474", nama: "Kelahiran, Kematian & Nikah" },
            { kode: "500", nama: "Perekonomian / Usaha / SKU" },
            { kode: "000", nama: "Umum / Lainnya" }
        ],
        keluar: [
            { kode: "005", nama: "Undangan Rapat / Kegiatan" },
            { kode: "090", nama: "Perjalanan Dinas / Tugas" },
            { kode: "470", nama: "Kependudukan / Pemerintahan" },
            { kode: "000", nama: "Umum / Lainnya" }
        ],
        sk: [
            { kode: "188", nama: "Surat Keputusan Kepala Desa" },
            { kode: "141", nama: "Perangkat Desa / Lembaga" },
            { kode: "000", nama: "Keputusan Lainnya" }
        ],
        waris: [
            { kode: "474", nama: "Kelahiran, Kematian & Waris" },
            { kode: "470", nama: "Kependudukan / Ahli Waris" },
            { kode: "000", nama: "Umum / Lainnya" }
        ],
       nikah: [
            { kode: "474.2", nama: "Pengantar Nikah (N1 - N6)" },
            { kode: "474", nama: "Kependudukan / Pencatatan Nikah" }
        ]
    };
    return defaults[tabId] ? defaults[tabId].map(x => ({ ...x })) : [{ kode: "000", nama: "Umum / Lainnya" }];
}

function getKodeSuratListForTab(tabId) {
    ensureRegisterState();
    const key = tabId || activeRegisterTab;
    if (!appData.kodeSuratByTab[key] || !Array.isArray(appData.kodeSuratByTab[key]) || appData.kodeSuratByTab[key].length === 0) {
        appData.kodeSuratByTab[key] = getDefaultKodeSuratByTab(key);
    }
    return appData.kodeSuratByTab[key];
}

function ensureRegisterState() {
    if (!Array.isArray(appData.registerArsip)) {
        appData.registerArsip = [];
    }
    if (!appData.kodeSuratByTab || typeof appData.kodeSuratByTab !== "object") {
        appData.kodeSuratByTab = (appData?.config?.kodeSuratByTab && typeof appData.config.kodeSuratByTab === "object")
            ? appData.config.kodeSuratByTab
            : {};
    }
    if (!appData.modePenomoranByTab || typeof appData.modePenomoranByTab !== "object") {
        appData.modePenomoranByTab = (appData?.config?.modePenomoranByTab && typeof appData.config.modePenomoranByTab === "object")
            ? appData.config.modePenomoranByTab
            : {};
    }
    // Migrasi kompatibilitas jika sebelumnya memakai appData.kodeSuratList global
    if (Array.isArray(appData?.config?.kodeSuratList) && appData.config.kodeSuratList.length > 0 && !appData.kodeSuratByTab.pelayanan) {
        appData.kodeSuratByTab.pelayanan = appData.config.kodeSuratList.map(x => ({ ...x }));
    }
    ["pelayanan", "keluar", "sk", "waris", "nikah"].forEach(tabId => {
        if (!Array.isArray(appData.kodeSuratByTab[tabId]) || appData.kodeSuratByTab[tabId].length === 0) {
            appData.kodeSuratByTab[tabId] = getDefaultKodeSuratByTab(tabId);
        }
        if (!appData.modePenomoranByTab[tabId]) {
            appData.modePenomoranByTab[tabId] = "kode"; // Default: Sesuai Kode Surat
        }
    });
}

function getModePenomoranForTab(tabId) {
    ensureRegisterState();
    const key = tabId || activeRegisterTab;
    return appData.modePenomoranByTab[key] || "kode";
}

function onRegModePenomoranChange(mode) {
    ensureRegisterState();
    const tabId = document.getElementById("regJenis")?.value || activeRegisterTab;
    appData.modePenomoranByTab[tabId] = mode === "global" ? "global" : "kode";
    if (!appData.config) appData.config = {};
    appData.config.modePenomoranByTab = appData.modePenomoranByTab;
    if (typeof saveLocalCache === "function") saveLocalCache();
    onRegKodeOrDateChange();
}

function parseAllowedRegisters_(val) {
    if (Array.isArray(val)) return val;
    if (typeof val === "string" && val.trim()) {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return val.split(",").map(s => s.trim()).filter(Boolean);
        }
    }
    return [];
}

function getAllowedRegisterTabs() {
    if (!currentUser || currentUser.role === "admin_lengkap") return REGISTER_TABS;
    const allowed = parseAllowedRegisters_(currentUser.allowedRegisters);
    return REGISTER_TABS.filter((t) => allowed.includes(t.id));
}

function canDeleteRegisterItem() {
    if (!currentUser) return false;
    return currentUser.role === "admin_lengkap" || Boolean(currentUser.canDeleteRegister);
}

function canExportRegisterItem() {
    if (!currentUser) return false;
    return currentUser.role === "admin_lengkap" || Boolean(currentUser.canExportRegister);
}

function canEditKodeDesaItem() {
    if (!currentUser) return false;
    return currentUser.role === "admin_lengkap" || Boolean(currentUser.canEditKodeDesa);
}

function formatRegKodeDesa() {
    return (appData?.config?.kodeSuratDesa || "418.76.06").trim();
}

function getRomanMonth(month1Based) {
    const romans = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    return romans[Number(month1Based)] || "I";
}

function ubahKodeSuratDesa() {
    if (!canEditKodeDesaItem()) {
      if (typeof showToast === "function") showToast("Anda tidak memiliki hak akses untuk mengubah kode surat desa.", "error");
      return;
    }
    const current = formatRegKodeDesa();
    const baru = window.prompt("Masukkan Kode Desa untuk penomoran surat (sesuai spreadsheet):", current);
    if (!baru || !baru.trim()) return;
    if (!appData.config) appData.config = {};
    appData.config.kodeSuratDesa = baru.trim();
    saveLocalCache();
    if (typeof syncAppStateTabs === "function") {
        syncAppStateTabs({ APP_CONFIG: appData.config }).catch(() => {});
    }
    showToast(`Kode surat desa diperbarui menjadi ${baru.trim()}`, "success");
    renderApp();
}

function formatRegFullNo(item) {
    // Prioritaskan nomor surat utuh langsung dari Spreadsheet jika tersedia
    if (item && item.nomorUtuh && String(item.nomorUtuh).trim()) {
        return String(item.nomorUtuh).trim();
    }
    if (!item || !item.noUtama) return (item && item.nomorManual) || "-";
    const kodeDesa = formatRegKodeDesa();
    const dt = typeof parseRegDateToObj === "function" ? parseRegDateToObj(item.tglSurat) : null;
    const yr = dt ? dt.getFullYear() : new Date().getFullYear();
    const noUtamaPad = String(item.noUtama).padStart(3, "0");
    const noGabung = item.subNo && Number(item.subNo) > 0 ? `${noUtamaPad}.${item.subNo}` : noUtamaPad;
    return `${item.kodeSurat || "000"}/${noGabung}/${kodeDesa}/${yr}`;
}

function getNextRegNumber(jenis, kodeSurat = null, tglSurat = null) {
  ensureRegisterState();
  const mode = getModePenomoranForTab(jenis);
  const targetDt = typeof parseRegDateToObj === "function" ? parseRegDateToObj(tglSurat) : null;
  const targetYear = targetDt ? String(targetDt.getFullYear()) : String(new Date().getFullYear());

  const list = appData.registerArsip.filter(x => {
    if (x.jenis !== jenis) return false;
    const itemDt = typeof parseRegDateToObj === "function" ? parseRegDateToObj(x.tglSurat) : null;
    const itemYear = itemDt ? String(itemDt.getFullYear()) : targetYear;
    if (itemYear !== targetYear) return false;
    // Jika mode = 'kode', filter berdasarkan kode surat. Jika 'global', semua kode ikut dihitung.
    if (mode === 'kode' && kodeSurat && String(x.kodeSurat || '') !== String(kodeSurat)) {
      return false;
    }
    return true;
  });

  if (list.length === 0) return 1;
  return Math.max(...list.map(x => Number(x.noUtama) || 0)) + 1;
}

function getJenisSuratHistoryList() {
  ensureRegisterState();
  const defaults = [
    'SKTM',
    'Surat Keterangan Umum',
    'Surat Keterangan Domisili',
    'Surat Keterangan Usaha (SKU)',
    'Surat Keterangan Kematian',
    'Surat Keterangan Kelahiran',
    'Surat Pengantar KTP / KK'
  ];
  const fromHistory = appData.registerArsip
    .filter(x => x.jenis === 'pelayanan' && x.isiSurat)
    .map(x => String(x.isiSurat).trim());
  return [...new Set([...defaults, ...fromHistory])].filter(Boolean);
}

function normalizeDateToInput(rawDate) {
  if (!rawDate) return '';
  const s = String(rawDate).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parts = s.split(/[\/\-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }
    if (parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return '';
}

function autoFillPemohonByNik(nikInput) {
  const cleanNik = String(nikInput || '').replace(/\D/g, '');
  if (cleanNik.length < 16) return;
  const list = Array.isArray(appData?.pendudukAktif) ? appData.pendudukAktif : [];
  const found = list.find(p => String(p.NIK || '').replace(/\D/g, '') === cleanNik);
  if (!found) return;

  const namaEl = document.getElementById('regPihak');
  const jkEl = document.getElementById('regJenisKelamin');
  const tglLahirEl = document.getElementById('regTglLahir');
  const alamatEl = document.getElementById('regAlamat');

  if (namaEl && found.NAMA) namaEl.value = String(found.NAMA).trim();

  if (jkEl && found['JENIS KELAMIN']) {
    const jkRaw = String(found['JENIS KELAMIN']).trim().toUpperCase();
    if (jkRaw.startsWith('L')) jkEl.value = 'Laki-laki';
    else if (jkRaw.startsWith('P')) jkEl.value = 'Perempuan';
  }

  if (tglLahirEl && found['TANGGAL LAHIR']) {
    const iso = normalizeDateToInput(found['TANGGAL LAHIR']);
    if (iso) tglLahirEl.value = iso;
  }

  if (alamatEl) {
    const rtrw = String(found['RT/RW'] || '').trim();
    const dusun = String(found.DUSUN || '').trim();
    const combined = [rtrw ? `RT/RW ${rtrw}` : '', dusun ? `DSN. ${dusun}` : ''].filter(Boolean).join(' ');
    alamatEl.value = combined || String(found['ALAMAT LENGKAP ASAL'] || '').trim();
  }

  if (typeof saveRegisterDraftSnapshot === 'function') saveRegisterDraftSnapshot();
  if (typeof showToast === 'function') {
    showToast(`Data penduduk ditemukan: ${found.NAMA}`, 'success');
  }
}

function autoFillNikahByNik(role, nikInput) {
  const cleanNik = String(nikInput || '').replace(/\D/g, '');
  if (cleanNik.length < 16) return;
  const list = Array.isArray(appData?.pendudukAktif) ? appData.pendudukAktif : [];
  const found = list.find(p => String(p.NIK || '').replace(/\D/g, '') === cleanNik);
  if (!found) {
    if (typeof showToast === 'function') {
      showToast(`NIK ${role} tidak ditemukan di database. Silakan isi data secara manual.`, 'info');
    }
    return;
  }

  const isSuami = role === 'suami';
  const namaEl = document.getElementById(isSuami ? 'regIsiSurat' : 'regPihak');
  const tglEl = document.getElementById(isSuami ? 'regTglLahirSuami' : 'regTglLahirIstri');
  const ortuEl = document.getElementById(isSuami ? 'regOrtuSuami' : 'regOrtuIstri');
  const alamatEl = document.getElementById(isSuami ? 'regAlamatSuami' : 'regAlamatIstri');

  if (namaEl && found.NAMA) namaEl.value = String(found.NAMA).trim();
  if (tglEl && found['TANGGAL LAHIR']) {
    const iso = normalizeDateToInput(found['TANGGAL LAHIR']);
    if (iso) tglEl.value = iso;
  }
  if (ortuEl) {
    const ayah = String(found['NAMA AYAH'] || '').trim();
    const ibu = String(found['NAMA IBU'] || '').trim();
    ortuEl.value = [ayah, ibu].filter(Boolean).join(' & ');
  }
  if (alamatEl) {
    const cfg = (appData && appData.config) || {};
    const dusun = String(found.DUSUN || '').trim();
    const rtrw = String(found['RT/RW'] || '').trim();
    const desa = String(cfg.namaDesa || '').trim();
    const kec = String(cfg.kecamatan || '').trim();
    const kab = String(cfg.kabupaten || '').trim();
    const parts = [
      dusun ? `Dsn. ${dusun}` : '',
      rtrw ? `RT/RW ${rtrw}` : '',
      desa ? `Desa ${desa}` : '',
      kec ? `Kec. ${kec}` : '',
      kab ? `Kab. ${kab}` : ''
    ].filter(Boolean);
    alamatEl.value = parts.join(', ') || String(found['ALAMAT LENGKAP ASAL'] || '').trim();
  }

  if (typeof saveRegisterDraftSnapshot === 'function') saveRegisterDraftSnapshot();
  if (typeof showToast === 'function') {
    showToast(`Data ${role} ditemukan: ${found.NAMA}`, 'success');
  }
}

function onRegKodeOrDateChange() {
  const jenis = document.getElementById('regJenis')?.value || activeRegisterTab;
  const editId = document.getElementById('regEditId')?.value || '';
  if (!editId && !isRegSubNomorActive) {
    const kode = document.getElementById('regKodeSurat')?.value || '470';
    const tgl = document.getElementById('regTglSurat')?.value || new Date().toISOString().split('T')[0];
    const noUtamaInp = document.getElementById('regNoUtama');
    if (noUtamaInp) noUtamaInp.value = getNextRegNumber(jenis, kode, tgl);
  }
  updateRegPreviewNumber();
}

function switchRegisterSubTab(tabId) {
    stopRegLiveCamera();
    activeRegisterTab = tabId;
    registerPage = 1;
    registerSearchQuery = "";
    regPhotoBuffers = [];
    isRegSubNomorActive = false;
    renderApp();
}

function onRegisterSearchInput(val) {
    registerSearchQuery = val;
    registerPage = 1;
    const len = String(val || "").length;
    renderApp();
    const inp = document.getElementById("regSearchInput");
    if (inp) {
        inp.focus();
        try {
            inp.setSelectionRange(len, len);
        } catch (e) {}
    }
}

function renderRegisterArsipView() {
    ensureRegisterState();
    // Tarik otomatis dari sheet sesuai tab aktif (Pelayanan / Surat Keluar Desa)
    ensureActiveRegisterSyncedOnce();
    setTimeout(() => {
      if (typeof restoreRegisterDraftIfAny === 'function') restoreRegisterDraftIfAny();
    }, 0);
    const allowedTabs = getAllowedRegisterTabs();
    if (allowedTabs.length === 0) {
        return `<div class="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500">Anda belum memiliki hak akses ke kategori register mana pun. Hubungi Admin Desa.</div>`;
    }
    if (!allowedTabs.some((t) => t.id === activeRegisterTab)) {
        activeRegisterTab = allowedTabs[0].id;
    }

    const currentTabObj = allowedTabs.find((t) => t.id === activeRegisterTab) || allowedTabs[0];
    const allByTab = appData.registerArsip
        .filter((x) => x.jenis === currentTabObj.id)
        .sort((a, b) => {
            if (currentTabObj.hasNumbering && Number(b.noUtama) !== Number(a.noUtama)) {
                return (Number(b.noUtama) || 0) - (Number(a.noUtama) || 0);
            }
            if (currentTabObj.hasNumbering && (Number(b.subNo) || 0) !== (Number(a.subNo) || 0)) {
                return (Number(b.subNo) || 0) - (Number(a.subNo) || 0);
            }
            return String(b.tglSurat || b.tglTerima || "").localeCompare(String(a.tglSurat || a.tglTerima || ""));
        });

    const q = registerSearchQuery.toLowerCase();
    const filtered = allByTab.filter((item) => {
        if (!q) return true;
        const fullNo = formatRegFullNo(item).toLowerCase();
        return (
            fullNo.includes(q) ||
            String(item.isiSurat || "")
                .toLowerCase()
                .includes(q) ||
            String(item.pihak || "")
                .toLowerCase()
                .includes(q) ||
            String(item.disposisi || "")
                .toLowerCase()
                .includes(q) ||
            String(item.ket || "")
                .toLowerCase()
                .includes(q)
        );
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / registerPerPage));
    if (registerPage > totalPages) registerPage = totalPages;
    const startIdx = (registerPage - 1) * registerPerPage;
    const pageSlice = filtered.slice(startIdx, startIdx + registerPerPage);

    const today = new Date().toISOString().split('T')[0];
    const nextNo = getNextRegNumber(currentTabObj.id, currentTabObj.defaultKode, today);
    const kodeDesa = formatRegKodeDesa();
    const previewNo = `${currentTabObj.defaultKode || '000'}/${String(nextNo).padStart(3, '0')}/${kodeDesa}/${today.split('-')[0]}`;
    const isPelayanan = currentTabObj.id === 'pelayanan';
    const isSk = currentTabObj.id === 'sk';
    const isWaris = currentTabObj.id === 'waris';
    const isNikah = currentTabObj.id === 'nikah';
    const jenisSuratOptions = isPelayanan ? getJenisSuratHistoryList() : [];
    const kodeSuratListTab = getKodeSuratListForTab(currentTabObj.id);

    return `
    <div class="space-y-5">
      <!-- Header & Dropdown Pilih Register -->
      <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <i class="fa-solid fa-book-bookmark text-emerald-600"></i>
            <span>Register Surat & Arsip Desa</span>
          </h1>
          <p class="text-xs text-slate-500 mt-0.5">Kelola buku agenda penomoran otomatis, sub-nomor sisipan, dan arsip scan dokumen (tersinkron Google Drive).</p>
        </div>
        <div class="flex items-center gap-2.5 flex-wrap">
          <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <i class="fa-solid ${currentTabObj.icon} text-emerald-600 text-xs"></i>
            <label for="regTabDropdown" class="text-[11px] font-bold text-slate-500 uppercase whitespace-nowrap">Menu Register:</label>
            <select id="regTabDropdown" onchange="switchRegisterSubTab(this.value)"
              class="bg-transparent text-xs sm:text-sm font-extrabold text-slate-900 focus:outline-none cursor-pointer pr-2">
              ${allowedTabs.map(t => {
                const count = appData.registerArsip.filter(x => x.jenis === t.id).length;
                return `<option value="${t.id}" ${t.id === currentTabObj.id ? 'selected' : ''}>${escapeHtml(t.label)} (${count})</option>`;
              }).join('')}
            </select>
          </div>
        </div>
      </div>

      <!-- Form Input Register -->
      <form id="formRegisterArsip" onsubmit="saveRegisterItem(event)" class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
        <input type="hidden" id="regEditId" value="" />
        <input type="hidden" id="regJenis" value="${currentTabObj.id}" />

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 id="regFormTitle" class="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <i class="fa-solid ${currentTabObj.icon} text-violet-600"></i>
              <span>Input ${escapeHtml(currentTabObj.label)}</span>
            </h2>
            <p class="text-[11px] text-slate-500">Nomor urut otomatis melanjutkan nomor terakhir. Gunakan <strong>+ Sub Nomor</strong> untuk sisipan (misal 924.1, 924.2).</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            ${(currentTabObj.hasNumbering && canEditKodeDesaItem()) ? `
              <button type="button" onclick="ubahKodeSuratDesa()" title="Klik untuk mengubah kode surat desa" class="px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold transition">
                <i class="fa-solid fa-building-columns mr-1"></i> Kode Desa: <span class="font-mono">${escapeHtml(kodeDesa)}</span> <i class="fa-solid fa-pen ml-1 text-[10px]"></i>
              </button>
            ` : (currentTabObj.hasNumbering ? `
              <span class="px-3 py-1.5 rounded-xl bg-slate-50 text-slate-600 border border-slate-200 text-xs font-bold">
                <i class="fa-solid fa-building-columns mr-1"></i> Kode Desa: <span class="font-mono">${escapeHtml(kodeDesa)}</span>
              </span>
            ` : "")}
            <button type="button" onclick="resetRegisterForm()" class="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
              <i class="fa-solid fa-rotate-left mr-1"></i> Reset Form
            </button>
          </div>
        </div>

        ${currentTabObj.hasNumbering ? `
          <div class="p-4 rounded-2xl bg-violet-50/70 border border-violet-200/80 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div class="lg:col-span-4">
              <label class="block text-[11px] font-bold uppercase text-violet-900 mb-1">Nomor Urut & Sub Nomor *</label>
              <div class="flex items-center gap-1.5 flex-wrap">
                <input id="regNoUtama" type="number" min="1" required value="${nextNo}" oninput="updateRegPreviewNumber()" class="w-20 px-3 py-2 rounded-xl border border-violet-300 bg-white text-sm font-bold text-center" />
                <span id="regSubDot" class="hidden font-bold text-violet-700">.</span>
                <input id="regSubNo" type="number" min="1" oninput="updateRegPreviewNumber()" class="hidden w-16 px-2 py-2 rounded-xl border border-violet-300 bg-white text-sm font-bold text-center" />
                <button type="button" id="btnRegToggleSub" onclick="toggleRegSubNomor()" class="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold whitespace-nowrap transition">+ Sub Nomor</button>
              </div>
              <div class="mt-2 flex items-center gap-1.5">
                <span class="text-[10px] font-bold text-violet-800 uppercase">Mode:</span>
                <select id="regModePenomoran" onchange="onRegModePenomoranChange(this.value)" class="px-2 py-1 rounded-lg border border-violet-300 bg-white text-[11px] font-semibold text-violet-900">
                  <option value="kode" ${getModePenomoranForTab(currentTabObj.id) === 'kode' ? 'selected' : ''}>Sesuai Kode Surat</option>
                  <option value="global" ${getModePenomoranForTab(currentTabObj.id) === 'global' ? 'selected' : ''}>Urut Global (Semua Kode)</option>
                </select>
                ${isWaris ? `
                  <select id="regWarisFormatModel" onchange="onWarisFormatModelChange(this.value)" class="px-2 py-1 rounded-lg border border-sky-300 bg-white text-[11px] font-semibold text-sky-900">
                    <option value="wrs_romawi" ${getWarisFormatModel() === 'wrs_romawi' ? 'selected' : ''}>No/WRS.BENDO/Romawi/Thn</option>
                    <option value="kode_desa" ${getWarisFormatModel() === 'kode_desa' ? 'selected' : ''}>Kode/No/KodeDesa/Thn</option>
                  </select>
                ` : ''}                
              </div>
              <div class="text-[11px] text-violet-700 mt-1.5">Format Utuh: <strong id="regPreviewFullNo" class="font-mono">${escapeHtml(previewNo)}</strong></div>
            </div>
            <div class="${isPelayanan ? 'lg:col-span-5' : 'lg:col-span-4'} min-w-0">
              <label class="block text-[11px] font-bold uppercase text-violet-900 mb-1">Kode Surat (${escapeHtml(currentTabObj.label)}) *</label>
              <div class="flex items-center gap-1.5">
                <select id="regKodeSurat" onchange="onRegKodeOrDateChange()" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-violet-300 bg-white text-xs font-semibold">
                  ${kodeSuratListTab.map(k => `<option value="${escapeHtml(k.kode)}" ${k.kode === currentTabObj.defaultKode ? 'selected' : ''}>${escapeHtml(k.kode)} - ${escapeHtml(k.nama)}</option>`).join('')}
                </select>
                <button type="button" onclick="promptAddKodeSurat()" class="px-2.5 py-2 rounded-xl border border-violet-300 bg-white hover:bg-violet-100 text-violet-700 text-xs font-bold shrink-0">+ Baru</button>
              </div>
            </div>
            <div class="${(isPelayanan || isSk || isWaris || isNikah) ? 'lg:col-span-3' : 'lg:col-span-2'}">
              <label class="block text-[11px] font-bold uppercase text-violet-900 mb-1">${isSk ? 'Tgl SK *' : 'Tgl Surat *'}</label>
              <input id="regTglSurat" type="date" required value="${today}" onchange="onRegKodeOrDateChange()" class="w-full px-3 py-2 rounded-xl border border-violet-300 bg-white text-xs" />
            </div>
            ${(!isPelayanan && !isSk && !isWaris && !isNikah) ? `
              <div class="lg:col-span-2">
                <label class="block text-[11px] font-bold uppercase text-violet-900 mb-1">Tgl Diantar</label>
                <input id="regTglTerima" type="date" value="${today}" class="w-full px-3 py-2 rounded-xl border border-violet-300 bg-white text-xs" />
              </div>
            ` : ''}
          </div>
        ` : `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Tanggal Diterima *</label>
              <input id="regTglTerima" type="date" required value="${today}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Tanggal Surat *</label>
              <input id="regTglSurat" type="date" required value="${today}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase text-slate-600 mb-1">Nomor Surat (dari Pengirim)</label>
              <input id="regNomorManual" type="text" placeholder="Contoh: 005/123/418.01/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono" />
            </div>
          </div>
        `
        }

        ${isNikah ? `
          <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div class="md:col-span-2 p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2.5">
              <div class="text-[11px] font-extrabold text-blue-900 uppercase">Data Calon Suami</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">NIK Suami (Cari Otomatis / Manual)</label>
                  <input id="regNikSuami" type="text" maxlength="16" oninput="autoFillNikahByNik('suami', this.value)" placeholder="Ketik 16 digit NIK suami..." class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Nama Suami *</label>
                  <input id="regIsiSurat" type="text" required placeholder="Nama lengkap suami" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Lahir Suami</label>
                  <input id="regTglLahirSuami" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Ayah + Ibu Suami</label>
                  <input id="regOrtuSuami" type="text" placeholder="Nama Ayah & Ibu" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Alamat Suami</label>
                  <input id="regAlamatSuami" type="text" placeholder="Dusun, RT/RW, Desa, Kec., Kab." class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
              </div>
            </div>
            <div class="md:col-span-2 p-3 rounded-xl bg-rose-50/60 border border-rose-200 space-y-2.5">
              <div class="text-[11px] font-extrabold text-rose-900 uppercase">Data Calon Istri</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">NIK Istri (Cari Otomatis / Manual)</label>
                  <input id="regNikIstri" type="text" maxlength="16" oninput="autoFillNikahByNik('istri', this.value)" placeholder="Ketik 16 digit NIK istri..." class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Nama Istri *</label>
                  <input id="regPihak" type="text" required placeholder="Nama lengkap istri" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Lahir Istri</label>
                  <input id="regTglLahirIstri" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Ayah + Ibu Istri</label>
                  <input id="regOrtuIstri" type="text" placeholder="Nama Ayah & Ibu" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Alamat Istri</label>
                  <input id="regAlamatIstri" type="text" placeholder="Dusun, RT/RW, Desa, Kec., Kab." class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                </div>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Menikah / Akad</label>
              <input id="regTglMenikah" type="date" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tempat Akad</label>
              <input id="regTempatAkad" type="text" placeholder="Contoh: KUA Kec. Pare / Rumah Mempelai" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs" />
            </div>
          </div>
        ` : isWaris ? `
          <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Nama Almarhum / Almarhumah *</label>
              <input id="regIsiSurat" type="text" required placeholder="Nama almarhum/almarhumah" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Meninggal</label>
              <input id="regTglMeninggal" type="date" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Suami / Istri</label>
              <input id="regPihak" type="text" placeholder="Nama suami / istri yang hidup" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Jumlah Ahli Waris</label>
              <input id="regJumlahAnak" type="number" min="0" max="20" value="0" oninput="renderWarisAnakInputs(this.value)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
          </div>
          <div id="regWarisAnakContainer" class="hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3 rounded-xl bg-sky-50/70 border border-sky-200"></div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Harta Peninggalan</label>
              <input id="regHartaPeninggalan" type="text" placeholder="Contoh: Tanah pekarangan / tabungan" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Keperluan</label>
              <input id="regTujuan" type="text" placeholder="Contoh: Balik nama sertifikat / Bank" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
              <input id="regKet" type="text" placeholder="Opsional" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
          </div>
        ` : `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">${isPelayanan ? 'Jenis / Nama Surat *' : (isSk ? 'SK Tentang *' : 'Isi / Perihal Surat *')}</label>
            <input id="regIsiSurat" type="text" required ${isPelayanan ? 'list="regJenisSuratList"' : ''} placeholder="${isPelayanan ? 'Pilih riwayat atau ketik baru...' : (isSk ? 'Contoh: Pembentukan Panitia HUT RI' : 'Contoh: Surat Pengantar Laporan Mutasi')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
            ${isPelayanan ? `
              <datalist id="regJenisSuratList">
                ${jenisSuratOptions.map(opt => `<option value="${escapeHtml(opt)}"></option>`).join('')}
              </datalist>
            ` : ''}
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">${currentTabObj.id === 'masuk' ? 'Pengirim / Instansi *' : (isPelayanan ? 'Nama Pemohon *' : (isSk ? 'Yang Diberi SK *' : 'Tujuan Surat / Pemohon *'))}</label>
            <input id="regPihak" type="text" required placeholder="${currentTabObj.id === 'masuk' ? 'Contoh: Kecamatan Pare' : (isPelayanan ? 'Nama lengkap warga pemohon' : (isSk ? 'Nama / Jabatan / Lembaga penerima SK' : 'Contoh: Camat Pare / Nama Warga'))}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">${currentTabObj.id === 'masuk' ? 'Disposisi / Tindak Lanjut' : (isPelayanan ? 'Tujuan / Keperluan' : 'Keterangan')}</label>
            <input id="${isPelayanan ? 'regTujuan' : 'regKet'}" type="text" placeholder="Opsional" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
        </div>
        `}

        ${isPelayanan ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">NIK Pemohon (Cari Otomatis)</label>
              <input id="regNik" type="text" maxlength="16" oninput="autoFillPemohonByNik(this.value)" placeholder="Ketik 16 digit NIK..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Tanggal Lahir</label>
              <input id="regTglLahir" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Jenis Kelamin</label>
              <select id="regJenisKelamin" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">- Pilih -</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Alamat Domisili</label>
              <input id="regAlamat" type="text" placeholder="RT/RW Dusun..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Keterangan</label>
              <input id="regKet" type="text" placeholder="Catatan tambahan (opsional)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
          </div>
        ` : ''}

        <!-- 3 Mode Foto / Lampiran Dokumen -->
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <i class="fa-solid fa-camera text-violet-600"></i>
                <span>Lampiran / Scan Dokumen Arsip</span>
              </div>
              <div class="text-[11px] text-slate-500">Gunakan kamera langsung, kamera HP, atau impor file gambar.</div>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="startRegLiveCamera()" class="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition">
                <i class="fa-solid fa-video mr-1"></i> Kamera Langsung
              </button>
              <label class="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition">
                <i class="fa-solid fa-mobile-screen mr-1"></i> Kamera HP
                <input type="file" accept="image/*" capture="environment" onchange="handleRegImageFile(event)" class="hidden" />
              </label>
              <label class="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer transition">
                <i class="fa-solid fa-upload mr-1"></i> Impor Foto
                <input type="file" accept="image/*" multiple onchange="handleRegImageFile(event)" class="hidden" />
              </label>
            </div>
          </div>

          <div id="regCameraBox" class="hidden bg-slate-900 rounded-xl p-2 space-y-2">
            <video id="regCameraVideo" autoplay playsinline class="w-full max-h-64 rounded-lg object-contain mx-auto"></video>
            <div class="flex justify-center gap-2">
              <button type="button" onclick="captureRegLivePhoto()" class="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Jepret Foto</button>
              <button type="button" onclick="stopRegLiveCamera()" class="px-4 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-bold">Tutup Kamera</button>
            </div>
          </div>

          <div id="regPhotoPreviewBox" class="hidden flex flex-wrap items-center gap-2.5 pt-1"></div>
        </div>

        <div class="flex justify-end">
          <button type="submit" id="btnRegSubmit" class="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold shadow transition">
            <i class="fa-solid fa-floppy-disk mr-1.5"></i> Simpan ke ${escapeHtml(currentTabObj.label)}
          </button>
        </div>
      </form>

      <!-- Tabel Riwayat -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-extrabold text-slate-900">Riwayat ${escapeHtml(currentTabObj.label)}</h3>
            <p class="text-[11px] text-slate-500">Total: <strong>${filtered.length}</strong> data tersimpan.</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <input id="regSearchInput" type="text" value="${escapeHtml(registerSearchQuery)}" oninput="onRegisterSearchInput(this.value)" placeholder="Cari nomor, isi, pihak..." class="px-3 py-1.5 rounded-xl border border-slate-300 text-xs w-48 sm:w-60" />
            <input type="date" id="regExportFrom" title="Dari tanggal"
                class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 bg-white" />
            <span class="text-xs text-slate-400">s/d</span>
            <input type="date" id="regExportTo" title="Sampai tanggal"
                class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 bg-white" />
            <button type="button" onclick="syncActiveRegisterFromSheet(true)"
                class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm">
                <i class="fa-solid fa-rotate mr-1"></i> Tarik dari Sheet
            </button>
            ${canExportRegisterItem() ? `
            <button type="button" onclick="exportRegisterToExcel(activeRegisterTab)"
                class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm">
                <i class="fa-solid fa-file-excel mr-1"></i> Excel
            </button>
            <button type="button" onclick="printRegisterTable(activeRegisterTab)"
                class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition shadow-sm">
                <i class="fa-solid fa-print mr-1"></i> Cetak
            </button>
            ` : ''}
            ${canDeleteRegisterItem() ? `
            <button type="button" onclick="deleteRegisterByRange(activeRegisterTab)"
              class="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-sm">
              <i class="fa-solid fa-trash-can mr-1"></i> Hapus Rentang
            </button>
            ` : ''}
            </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-left">
            <thead class="bg-slate-900 text-white uppercase text-[11px]">
              <tr>
                ${isNikah
                  ? `<th class="py-3 px-3">No. Register</th><th class="py-3 px-3">Tgl Surat</th><th class="py-3 px-3">Calon Suami & Istri</th><th class="py-3 px-3">Tgl Menikah & Tempat Akad</th>`
                  : isWaris
                  ? `<th class="py-3 px-3">Nomor Surat</th><th class="py-3 px-3">Almarhum / Almarhumah & Suami / Istri</th><th class="py-3 px-3 text-center">Jumlah Ahli Waris</th>`
                  : isSk
                    ? `<th class="py-3 px-3">Nomor SK</th><th class="py-3 px-3">Tanggal SK</th><th class="py-3 px-3">SK Tentang</th>`
                    : `${currentTabObj.hasNumbering
                        ? `<th class="py-3 px-3">Nomor Surat Utuh</th><th class="py-3 px-3">Tgl Surat</th>${!isPelayanan ? '<th class="py-3 px-3">Tgl Diantar</th>' : ''}`
                        : `<th class="py-3 px-3">Nomor Surat</th><th class="py-3 px-3">Tgl Terima</th><th class="py-3 px-3">Tgl Surat</th>`
                      }
                      <th class="py-3 px-3">${isPelayanan ? 'Jenis / Nama Surat' : 'Isi / Perihal'}</th>
                      <th class="py-3 px-3">${currentTabObj.id === 'masuk' ? 'Pengirim' : (isPelayanan ? 'Pemohon' : 'Tujuan / Pemohon')}</th>`
                }
                <th class="py-3 px-3 text-center">Detail / Lampiran</th>
                <th class="py-3 px-3 text-right no-print">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${pageSlice.length === 0 ? `
                <tr><td colspan="${(isSk || isWaris) ? '5' : ((isPelayanan || isNikah) ? '6' : '7')}" class="text-center py-8 text-slate-400">Belum ada data pada ${escapeHtml(currentTabObj.label)}.</td></tr>
              ` : pageSlice.map(item => `
                <tr class="hover:bg-slate-50 transition">
                  ${isNikah
                    ? `<td class="py-3 px-3 font-mono font-bold text-rose-700 whitespace-nowrap">${escapeHtml(item.nomorUtuh || item.noRegister || item.noUrutTampil || String(item.noUtama || '-'))}</td>
                       <td class="py-3 px-3 whitespace-nowrap">${escapeHtml(item.tglSurat || '-')}</td>
                       <td class="py-3 px-3">
                         <div class="font-bold text-slate-900">${escapeHtml(item.namaSuami || item.isiSurat || '-')}</div>
                         <div class="text-[11px] text-rose-600 font-semibold">&amp; ${escapeHtml(item.namaIstri || item.pihak || '-')}</div>
                       </td>
                       <td class="py-3 px-3">
                         <div class="font-semibold text-slate-800">${escapeHtml(item.tglMenikah || '-')}</div>
                         <div class="text-[11px] text-slate-500">${escapeHtml(item.tempatAkad || '-')}</div>
                       </td>`
                    : isWaris
                    ? `<td class="py-3 px-3 font-mono font-bold text-sky-800 whitespace-nowrap">${escapeHtml(formatRegFullNo(item))}</td>
                       <td class="py-3 px-3">
                         <div class="font-bold text-slate-900">${escapeHtml(item.namaAlmarhum || item.isiSurat || '-')}</div>
                         <div class="text-[11px] text-slate-500">Suami/Istri: ${escapeHtml(item.pasangan || item.pihak || '-')}</div>
                       </td>
                       <td class="py-3 px-3 text-center font-bold text-slate-700">${escapeHtml(String(item.jumlahAnak ?? 0))}</td>`
                    : isSk
                      ? `<td class="py-3 px-3 font-mono font-bold text-amber-800 whitespace-nowrap">${escapeHtml(formatRegFullNo(item))}</td>
                         <td class="py-3 px-3 whitespace-nowrap">${escapeHtml(item.tglSurat || '-')}</td>
                         <td class="py-3 px-3 font-medium text-slate-900">${escapeHtml(item.isiSurat || '-')}</td>`
                      : `${currentTabObj.hasNumbering
                          ? `<td class="py-3 px-3 font-mono font-bold text-violet-800 whitespace-nowrap">${escapeHtml(formatRegFullNo(item))}</td>
                             <td class="py-3 px-3 whitespace-nowrap">${escapeHtml(item.tglSurat || '-')}</td>
                             ${!isPelayanan ? `<td class="py-3 px-3 whitespace-nowrap">${escapeHtml(item.tglTerima || '-')}</td>` : ''}`
                          : `<td class="py-3 px-3 font-mono font-bold text-teal-800 whitespace-nowrap">${escapeHtml(item.nomorUtuh || item.nomorManual || '-')}</td>
                             <td class="py-3 px-3 whitespace-nowrap">${escapeHtml(item.tglTerima || '-')}</td>
                             <td class="py-3 px-3 whitespace-nowrap">${escapeHtml(item.tglSurat || '-')}</td>`
                        }
                        <td class="py-3 px-3 font-medium text-slate-900">${escapeHtml(item.isiSurat || '-')}</td>
                        <td class="py-3 px-3 text-slate-700">${escapeHtml(item.pihak || '-')}</td>`
                  }
                  <td class="py-3 px-3 text-center">
                    ${(() => {
                      const files = Array.isArray(item.lampiran) && item.lampiran.length > 0
                        ? item.lampiran
                        : (item.foto ? [item.foto] : []);
                      return `
                        <button type="button" onclick="openRegAttachmentsModal('${item.id}')"
                          class="px-2.5 py-1 rounded-lg ${files.length > 0 ? 'bg-blue-50 text-blue-700 hover:bg-blue-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'} font-bold transition">
                          ${files.length > 0 ? `Detail & Lampiran (${files.length})` : 'Detail'}
                        </button>
                      `;
                    })()}
                  </td>
                  <td class="py-3 px-3 text-right whitespace-nowrap space-x-1 no-print">
                    <button type="button" onclick="editRegisterItem('${item.id}')" class="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                    ${canDeleteRegisterItem() ? `
                      <button type="button" onclick="deleteRegisterItem('${item.id}')" class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Hapus"><i class="fa-solid fa-trash-can"></i></button>
                    ` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="p-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <div class="flex items-center gap-3 flex-wrap">
            <span>Hal <strong>${registerPage}</strong> / ${totalPages}</span>
            <label class="inline-flex items-center gap-1.5">
              <span>Tampilkan</span>
              <select onchange="registerPerPage=parseInt(this.value,10)||10; registerPage=1; renderApp();"
                class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
                ${[10, 25, 50, 100].map(n => `<option value="${n}" ${registerPerPage === n ? 'selected' : ''}>${n}</option>`).join('')}
              </select>
              <span>baris</span>
            </label>
          </div>
          <div class="flex gap-1.5">
            <button type="button" ${registerPage <= 1 ? "disabled" : ""} onclick="registerPage--; renderApp();" class="px-3 py-1 rounded-lg border disabled:opacity-40">Sebelumnya</button>
            <button type="button" ${registerPage >= totalPages ? "disabled" : ""} onclick="registerPage++; renderApp();" class="px-3 py-1 rounded-lg border disabled:opacity-40">Berikutnya</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function toggleRegSubNomor(forceState = null) {
    isRegSubNomorActive = forceState !== null ? forceState : !isRegSubNomorActive;
    const dot = document.getElementById("regSubDot");
    const subInp = document.getElementById("regSubNo");
    const btn = document.getElementById("btnRegToggleSub");
    const noUtamaInp = document.getElementById("regNoUtama");
    if (!dot || !subInp || !btn || !noUtamaInp) return;

    if (isRegSubNomorActive) {
        dot.classList.remove("hidden");
        subInp.classList.remove("hidden");
        btn.textContent = "Hapus Sub";
        const jenis = document.getElementById("regJenis")?.value || activeRegisterTab;
        const list = appData.registerArsip.filter((x) => x.jenis === jenis);
        if (!document.getElementById("regEditId")?.value && list.length > 0) {
            const lastNo = Math.max(...list.map((x) => Number(x.noUtama) || 0));
            noUtamaInp.value = lastNo;
            const subs = list.filter((x) => Number(x.noUtama) === lastNo).map((x) => Number(x.subNo) || 0);
            subInp.value = Math.max(0, ...subs) + 1;
        } else if (!subInp.value) {
            subInp.value = 1;
        }
    } else {
        dot.classList.add("hidden");
        subInp.classList.add("hidden");
        subInp.value = "";
        btn.textContent = "+ Sub Nomor";
        if (!document.getElementById("regEditId")?.value) {
            noUtamaInp.value = getNextRegNumber(document.getElementById("regJenis")?.value || activeRegisterTab);
        }
    }
    updateRegPreviewNumber();
}

function updateRegPreviewNumber() {
    const prev = document.getElementById("regPreviewFullNo");
    if (!prev) return;
    const jenis = document.getElementById("regJenis")?.value || activeRegisterTab;
    const kode = document.getElementById("regKodeSurat")?.value || "000";
    const noUtama = String(document.getElementById("regNoUtama")?.value || "1").padStart(3, "0");
    const subNo = isRegSubNomorActive ? document.getElementById("regSubNo")?.value || "" : "";
    const noGabung = subNo ? `${noUtama}.${subNo}` : noUtama;
    const tgl = document.getElementById("regTglSurat")?.value || "";
    const yr = tgl ? tgl.split("-")[0] : String(new Date().getFullYear());
    const bln = tgl ? parseInt(tgl.split("-")[1], 10) : (new Date().getMonth() + 1);
    if (jenis === "waris" && getWarisFormatModel() === "wrs_romawi") {
        prev.textContent = `${noGabung}/WRS.BENDO/${getRomanMonth(bln)}/${yr}`;
        return;
    }
    prev.textContent = `${kode}/${noGabung}/${formatRegKodeDesa()}/${yr}`;
}

function promptAddKodeSurat() {
    const tabId = document.getElementById("regJenis")?.value || activeRegisterTab;
    const tabObj = REGISTER_TABS.find(t => t.id === tabId);
    const labelTab = tabObj ? tabObj.label : tabId;

    const kode = window.prompt(`Masukkan Kode Klasifikasi Baru khusus untuk ${labelTab} (contoh: 470):`);
    if (!kode || !kode.trim()) return;
    const nama = window.prompt("Masukkan Nama Klasifikasi (contoh: Kependudukan):");
    if (!nama || !nama.trim()) return;

    const list = getKodeSuratListForTab(tabId);
    list.push({ kode: kode.trim(), nama: nama.trim() });
    appData.kodeSuratByTab[tabId] = list;

    if (!appData.config) appData.config = {};
    appData.config.kodeSuratByTab = appData.kodeSuratByTab;

    saveLocalCache();
    if (typeof syncAppStateTabs === "function") {
        syncAppStateTabs({ APP_CONFIG: appData.config }).catch(() => {});
    }
    if (typeof showToast === "function") {
        showToast(`Kode surat ${kode.trim()} ditambahkan ke ${labelTab} & disinkronkan ke Cloud.`, "success");
    }
    renderApp();
}

function resetRegisterForm() {
    stopRegLiveCamera();
    regPhotoBuffer = "";
    isRegSubNomorActive = false;
    if (typeof clearRegisterDraftCurrent === 'function') clearRegisterDraftCurrent();
    renderApp();
}

async function saveRegisterItem(e) {
  e.preventDefault();
  ensureRegisterState();

  const editId = document.getElementById('regEditId')?.value || '';
  const jenis = document.getElementById('regJenis')?.value || activeRegisterTab;
  const noUtama = parseInt(document.getElementById('regNoUtama')?.value, 10) || 1;
  const subNo = isRegSubNomorActive ? (parseInt(document.getElementById('regSubNo')?.value, 10) || 1) : 0;
  const kodeSurat = document.getElementById('regKodeSurat')?.value || '470';
  const nomorManual = (document.getElementById('regNomorManual')?.value || '').trim();
  const tglSurat = document.getElementById('regTglSurat')?.value || new Date().toISOString().split('T')[0];
  const tglTerima = document.getElementById('regTglTerima')?.value || '';
  const isiSurat = (document.getElementById('regIsiSurat')?.value || '').trim();
  const pihak = (document.getElementById('regPihak')?.value || '').trim();
  const tujuan = (document.getElementById('regTujuan')?.value || '').trim();
  const ket = (document.getElementById('regKet')?.value || '').trim();
  const nik = (document.getElementById('regNik')?.value || '').trim();
  const tglLahir = document.getElementById('regTglLahir')?.value || '';
  const jenisKelamin = document.getElementById('regJenisKelamin')?.value || '';
  const alamat = (document.getElementById('regAlamat')?.value || '').trim();
  const nikSuami = (document.getElementById('regNikSuami')?.value || '').trim();
  const nikIstri = (document.getElementById('regNikIstri')?.value || '').trim();
  const tglLahirSuami = document.getElementById('regTglLahirSuami')?.value || '';
  const ortuSuami = (document.getElementById('regOrtuSuami')?.value || '').trim();
  const alamatSuami = (document.getElementById('regAlamatSuami')?.value || '').trim();
  const tglLahirIstri = document.getElementById('regTglLahirIstri')?.value || '';
  const ortuIstri = (document.getElementById('regOrtuIstri')?.value || '').trim();
  const alamatIstri = (document.getElementById('regAlamatIstri')?.value || '').trim();
  const tglMenikah = document.getElementById('regTglMenikah')?.value || '';
  const tempatAkad = (document.getElementById('regTempatAkad')?.value || '').trim();

  // Unggah lampiran baru (data URL) ke Google Drive jika tersedia
  const finalLampiran = [];
  for (let i = 0; i < regPhotoBuffers.length; i++) {
    const src = regPhotoBuffers[i];
    if (String(src).startsWith('data:') && typeof uploadFileToDriveGas === 'function') {
      try {
        const fname = `REG_${jenis.toUpperCase()}_${Date.now()}_${i + 1}.jpg`;
        const up = await uploadFileToDriveGas('BERKAS_PENDUKUNG', fname, src, 'image/jpeg');
        if (up && up.status === 'success' && (up.url || up.relativePath)) {
          finalLampiran.push(up.url || up.relativePath);
          continue;
        }
      } catch (err) {
        console.warn('Upload lampiran register gagal:', err);
      }
    }
    finalLampiran.push(src);
  }

  const yr = tglSurat.split('-')[0] || String(new Date().getFullYear());
  const bln = parseInt(tglSurat.split('-')[1], 10) || (new Date().getMonth() + 1);
  const noGabung = subNo ? `${String(noUtama).padStart(3, '0')}.${subNo}` : String(noUtama).padStart(3, '0');
  const nomorUtuh = (jenis === 'waris' && getWarisFormatModel() === 'wrs_romawi')
    ? `${noGabung}/WRS.BENDO/${getRomanMonth(bln)}/${yr}`
    : `${kodeSurat}/${noGabung}/${formatRegKodeDesa()}/${yr}`;
  const tglMeninggal = document.getElementById('regTglMeninggal')?.value || '';
  const hartaPeninggalan = (document.getElementById('regHartaPeninggalan')?.value || '').trim();
  const jumlahAnak = parseInt(document.getElementById('regJumlahAnak')?.value, 10) || 0;
  const namaAnakList = Array.from(document.querySelectorAll('input[name="regWarisNamaAnak"]'))
    .map(el => el.value.trim())
    .filter(Boolean);
  const namaAnakRaw = namaAnakList.join('; ');

  // Susun jejak riwayat akun pembuat / pengedit
  const actorName = (currentUser && (currentUser.nama || currentUser.username)) || 'Admin';
  const nowStamp = new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
  const prevItem = editId ? appData.registerArsip.find(x => x.id === editId) : null;
  const auditLog = editId && prevItem && prevItem.auditLog
    ? `${prevItem.auditLog} | Edit: ${actorName} (${nowStamp})`
    : `${editId ? 'Edit' : 'Buat'}: ${actorName} (${nowStamp})`;

  const rec = {
    id: editId || `reg_${jenis}_${Date.now()}`,
    jenis,
    noUtama,
    subNo,
    kodeSurat,
    nomorUtuh: (jenis === 'masuk' && nomorManual) ? nomorManual : nomorUtuh,
    nomorManual: jenis === 'masuk' ? nomorManual : '',
    tglSurat: formatRegDateDmy(tglSurat),
    tglTerima: formatRegDateDmy(tglTerima),
    isiSurat,
    pihak,
    tujuan,
    ket,
    nik,
    tglLahir: formatRegDateDmy(tglLahir),
    jenisKelamin,
    alamat,
    namaAlmarhum: jenis === 'waris' ? isiSurat : '',
    tglMeninggal: jenis === 'waris' ? formatRegDateDmy(tglMeninggal) : '',
    pasangan: jenis === 'waris' ? pihak : '',
    hartaPeninggalan,
    jumlahAnak,
    namaAnakRaw,
    namaSuami: jenis === 'nikah' ? isiSurat : '',
    nikSuami: jenis === 'nikah' ? nikSuami : '',
    tglLahirSuami: jenis === 'nikah' ? formatRegDateDmy(tglLahirSuami) : '',
    ortuSuami,
    alamatSuami,
    namaIstri: jenis === 'nikah' ? pihak : '',
    nikIstri: jenis === 'nikah' ? nikIstri : '',
    tglLahirIstri: jenis === 'nikah' ? formatRegDateDmy(tglLahirIstri) : '',
    ortuIstri,
    alamatIstri,
    tglMenikah: jenis === 'nikah' ? formatRegDateDmy(tglMenikah) : '',
    tempatAkad,
    foto: finalLampiran[0] || '',
    fotoUrl: finalLampiran.join('\n'),
    lampiran: finalLampiran,
    auditLog
  };

  if (editId) {
    const idx = appData.registerArsip.findIndex(x => x.id === editId);
    if (idx > -1) appData.registerArsip[idx] = rec;
  } else {
    appData.registerArsip.unshift(rec);
  }

  if (typeof saveLocalCache === 'function') saveLocalCache();
  clearRegPhoto();
  if (typeof clearRegisterDraftCurrent === 'function') clearRegisterDraftCurrent();
  renderApp();

  // Pemanggilan otomatis ke Kode.js agar langsung masuk ke tab RIWAYAT SURAT
  if (jenis === 'pelayanan' && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({ action: 'saveRegisterPelayanan', record: rec });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') showToast('Tersimpan ke aplikasi & tab RIWAYAT SURAT!', 'success');
        return;
      }
    } catch (err) {
      console.warn('Auto-sync RIWAYAT SURAT gagal:', err);
    }
  } else if (jenis === 'keluar' && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({
        action: 'saveSuratKeluarDesa',
        record: { ...rec, kodeDesa: formatRegKodeDesa() }
      });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') showToast('Tersimpan ke aplikasi & tab SURAT KELUAR DESA!', 'success');
        return;
      }
    } catch (err) {
      console.warn('Auto-sync SURAT KELUAR DESA gagal:', err);
    }
  } else if (jenis === 'masuk' && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({
        action: 'saveSuratMasukDesa',
        record: { ...rec, kodeDesa: '' }
      });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') showToast('Tersimpan ke aplikasi & tab SURAT MASUK DESA!', 'success');
        return;
      }
    } catch (err) {
      console.warn('Auto-sync SURAT MASUK DESA gagal:', err);
    }
  } else if (jenis === 'sk' && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({
        action: 'saveSuratKeputusan',
        record: { ...rec, kodeDesa: formatRegKodeDesa() }
      });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') showToast('Tersimpan ke aplikasi & tab SURAT KEPUTUSAN!', 'success');
        return;
      } else if (res && res.message && typeof showToast === 'function') {
        showToast('Gagal sync SK: ' + res.message, 'error');
      }
    } catch (err) {
      console.warn('Auto-sync SURAT KEPUTUSAN gagal:', err);
    }
  } else if (jenis === 'waris' && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({
        action: 'saveWaris',
        record: { ...rec, kodeDesa: formatRegKodeDesa() }
      });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') showToast('Tersimpan ke aplikasi & tab WARIS!', 'success');
        return;
      } else if (res && res.message && typeof showToast === 'function') {
        showToast('Gagal sync Waris: ' + res.message, 'error');
      }
    } catch (err) {
      console.warn('Auto-sync WARIS gagal:', err);
    }
  } else if (jenis === 'nikah' && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({ action: 'savePernikahan', record: rec });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') showToast('Tersimpan ke aplikasi & tab PERNIKAHAN!', 'success');
        return;
      } else if (res && res.message && typeof showToast === 'function') {
        showToast('Gagal sync Nikah: ' + res.message, 'error');
      }
    } catch (err) {
      console.warn('Auto-sync PERNIKAHAN gagal:', err);
    }
  } else if (typeof syncAppStateTabs === 'function') {
    syncAppStateTabs({ APP_REGISTER_ARSIP: appData.registerArsip }).catch(() => {});
  }
  if (typeof showToast === 'function') showToast('Data tersimpan di lokal (menunggu sinkron Cloud).', 'success');
}

function editRegisterItem(id) {
    const item = (appData.registerArsip || []).find((x) => x.id === id);
    if (!item) return;
    document.getElementById("regEditId").value = item.id;
    if (document.getElementById("regNoUtama")) document.getElementById("regNoUtama").value = item.noUtama || 1;
    if (document.getElementById("regKodeSurat") && item.kodeSurat)
        document.getElementById("regKodeSurat").value = item.kodeSurat;
    if (document.getElementById("regTglSurat")) document.getElementById("regTglSurat").value = item.tglSurat || "";
    if (document.getElementById("regTglTerima")) document.getElementById("regTglTerima").value = item.tglTerima || "";
    if (document.getElementById("regNomorManual")) document.getElementById("regNomorManual").value = item.nomorManual || item.nomorUtuh || "";
    if (document.getElementById("regIsiSurat")) document.getElementById("regIsiSurat").value = item.isiSurat || "";
    if (document.getElementById("regPihak")) document.getElementById("regPihak").value = item.pihak || "";
    if (document.getElementById("regTujuan")) document.getElementById("regTujuan").value = item.tujuan || "";
    if (document.getElementById("regKet")) document.getElementById("regKet").value = item.ket || "";
    if (document.getElementById("regNik")) document.getElementById("regNik").value = item.nik || "";
    if (document.getElementById("regNikSuami")) document.getElementById("regNikSuami").value = item.nikSuami || "";
    if (document.getElementById("regNikIstri")) document.getElementById("regNikIstri").value = item.nikIstri || "";
    if (document.getElementById("regTglLahirSuami")) document.getElementById("regTglLahirSuami").value = normalizeDateToInput(item.tglLahirSuami);
    if (document.getElementById("regOrtuSuami")) document.getElementById("regOrtuSuami").value = item.ortuSuami || "";
    if (document.getElementById("regAlamatSuami")) document.getElementById("regAlamatSuami").value = item.alamatSuami || "";
    if (document.getElementById("regTglLahirIstri")) document.getElementById("regTglLahirIstri").value = normalizeDateToInput(item.tglLahirIstri);
    if (document.getElementById("regOrtuIstri")) document.getElementById("regOrtuIstri").value = item.ortuIstri || "";
    if (document.getElementById("regAlamatIstri")) document.getElementById("regAlamatIstri").value = item.alamatIstri || "";
    if (document.getElementById("regTglMenikah")) document.getElementById("regTglMenikah").value = normalizeDateToInput(item.tglMenikah);
    if (document.getElementById("regTempatAkad")) document.getElementById("regTempatAkad").value = item.tempatAkad || "";
    if (item.subNo && Number(item.subNo) > 0) {
        toggleRegSubNomor(true);
        if (document.getElementById("regSubNo")) document.getElementById("regSubNo").value = item.subNo;
    } else {
        toggleRegSubNomor(false);
    }
    regPhotoBuffer = item.foto || "";
    if (regPhotoBuffer) {
        document.getElementById("regPhotoPreviewImg").src = resolveDriveImageUrl(regPhotoBuffer);
        document.getElementById("regPhotoPreviewBox").classList.remove("hidden");
    }
    updateRegPreviewNumber();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteRegisterItem(id) {
  if (!canDeleteRegisterItem()) {
    if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menghapus riwayat register.', 'error');
    return;
  }
  const target = (appData.registerArsip || []).find(x => x.id === id);
  if (!target) return;

  appData.registerArsip = (appData.registerArsip || []).filter(x => x.id !== id);
  saveLocalCache();
  renderApp();

  if (['pelayanan', 'keluar', 'masuk', 'sk', 'waris', 'nikah'].includes(target.jenis) && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({
        action: 'deleteRegisterItem',
        jenis: target.jenis,
        nomorUtuh: target.nomorUtuh || target.noRegister || target.nomorManual || '',
        tglSurat: target.tglSurat || '',
        isiSurat: target.namaSuami || target.isiSurat || ''
      });
      if (res && res.status === 'success') {
        showToast('Data register dihapus dari aplikasi & Google Sheets.', 'success');
        return;
      }
    } catch (err) {
      console.warn('Gagal hapus baris di sheet:', err);
    }
  } else if (typeof syncAppStateTabs === 'function') {
    syncAppStateTabs({ APP_REGISTER_ARSIP: appData.registerArsip }).catch(() => {});
  }
  showToast('Data register dihapus di lokal (gagal sinkron hapus ke Sheet).', 'warning');
}

function getWarisFormatModel() {
    ensureRegisterState();
    return appData?.config?.warisFormatModel || "wrs_romawi";
}

function onWarisFormatModelChange(model) {
    if (!appData.config) appData.config = {};
    appData.config.warisFormatModel = model;
    if (typeof saveLocalCache === "function") saveLocalCache();
    updateRegPreviewNumber();
}

function renderWarisAnakInputs(count, existingList = []) {
    const wrap = document.getElementById("regWarisAnakContainer");
    if (!wrap) return;
    const n = Math.max(0, Math.min(20, parseInt(count, 10) || 0));
    if (n === 0) {
        wrap.innerHTML = "";
        wrap.classList.add("hidden");
        return;
    }
    wrap.classList.remove("hidden");
    wrap.innerHTML = Array.from({ length: n }).map((_, i) => `
      <div>
        <label class="block text-[10px] font-bold uppercase text-sky-800 mb-1">Nama Ahli Waris ${i + 1} (Opsional)</label>
        <input type="text" name="regWarisNamaAnak" value="${escapeHtml(existingList[i] || '')}" placeholder="Nama Ahli Waris ke-${i + 1}" class="w-full px-3 py-1.5 rounded-xl border border-sky-200 bg-white text-xs" />
      </div>
    `).join("");
}

// Ambil nomor urut utama berikutnya secara otomatis berdasarkan data terakhir (sheet + lokal)
function getNextNoUtamaRegister(jenis, kodeSurat = '') {
  const list = (appData.registerArsip || []).filter(item => item.jenis === jenis);
  const filtered = kodeSurat
    ? list.filter(item => String(item.kodeSurat || '').trim() === String(kodeSurat).trim())
    : list;

  let maxNo = 0;
  filtered.forEach(item => {
    const n = parseInt(item.noUtama, 10) || 0;
    if (n > maxNo) maxNo = n;
  });
  return maxNo + 1;
}

// Format tanggal YYYY-MM-DD / DD/MM/YYYY ke Date object untuk filter rentang
function parseRegDateToObj(str) {
  if (!str) return null;
  const s = String(str).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? null : dt;
}

// Helper format tanggal standar dd-mm-yyyy untuk tampilan & penyimpanan lokal (sesuai Kode.js)
function formatRegDateDmy(val) {
  if (!val) return '';
  const s = String(val).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[3].padStart(2, '0')}-${m[2].padStart(2, '0')}-${m[1]}`;
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}-${m[3]}`;
  return s;
}

// Cetak tabel riwayat dengan halaman HTML lengkap (tidak kosong)
function printRegisterTable(jenis) {
  if (!canExportRegisterItem()) {
    if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk mencetak register.', 'error');
    return;
  }
  const fromVal = document.getElementById('regExportFrom')?.value || '';
  const toVal = document.getElementById('regExportTo')?.value || '';
  const fromDate = parseRegDateToObj(fromVal);
  const toDate = parseRegDateToObj(toVal);
  if (toDate) toDate.setHours(23, 59, 59, 999);

  const list = (appData.registerArsip || []).filter(item => {
    if (item.jenis !== jenis) return false;
    if (!fromDate && !toDate) return true;
    const itemDate = parseRegDateToObj(item.tglSurat || item.tglTerima);
    if (!itemDate) return false;
    if (fromDate && itemDate < fromDate) return false;
    if (toDate && itemDate > toDate) return false;
    return true;
  });

  const cfg = (appData && appData.config) || {};
  const tabObj = REGISTER_TABS.find(t => t.id === jenis);
  const judul = tabObj ? tabObj.label.toUpperCase() : `REGISTER ${String(jenis || '').toUpperCase()}`;
  const isPelayanan = jenis === 'pelayanan';
  const isKeluar = jenis === 'keluar';

  let headHtml = '';
  let rowsHtml = '';
  let colSpan = 7;

  if (isPelayanan) {
    colSpan = 8;
    headHtml = `
      <tr>
        <th style="width:36px;">No</th>
        <th>Nomor Surat Utuh</th>
        <th style="width:88px;">Tgl Surat</th>
        <th>Jenis / Nama Surat</th>
        <th>Nama Pemohon</th>
        <th>NIK</th>
        <th>Tujuan / Keperluan</th>
        <th>Keterangan</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td style="text-align:center;">${escapeHtml(item.tglSurat || '-')}</td>
        <td>${escapeHtml(item.isiSurat || '-')}</td>
        <td>${escapeHtml(item.pihak || '-')}</td>
        <td>${escapeHtml(item.nik || '-')}</td>
        <td>${escapeHtml(item.tujuan || '-')}</td>
        <td>${escapeHtml(item.ket || '-')}</td>
      </tr>
    `).join('');
  } else if (isKeluar) {
    colSpan = 7;
    headHtml = `
      <tr>
        <th style="width:36px;">No</th>
        <th>Nomor Surat Lengkap</th>
        <th style="width:88px;">Tgl Surat</th>
        <th style="width:88px;">Tgl Dikirim</th>
        <th>Isi Surat / Perihal</th>
        <th>Tujuan</th>
        <th>Keterangan</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td style="text-align:center;">${escapeHtml(item.tglSurat || '-')}</td>
        <td style="text-align:center;">${escapeHtml(item.tglTerima || '-')}</td>
        <td>${escapeHtml(item.isiSurat || '-')}</td>
        <td>${escapeHtml(item.pihak || '-')}</td>
        <td>${escapeHtml(item.ket || '-')}</td>
      </tr>
    `).join('');
  } else if (jenis === 'sk') {
    colSpan = 6;
    headHtml = `
      <tr>
        <th style="width:36px;">No</th>
        <th>Nomor SK</th>
        <th style="width:92px;">Tanggal SK</th>
        <th>SK Tentang</th>
        <th>Yang Menerima SK</th>
        <th>Keterangan</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td style="text-align:center;">${escapeHtml(item.tglSurat || '-')}</td>
        <td>${escapeHtml(item.isiSurat || '-')}</td>
        <td>${escapeHtml(item.pihak || '-')}</td>
        <td>${escapeHtml(item.ket || '-')}</td>
      </tr>
    `).join('');
    } else if (jenis === 'waris') {
    colSpan = 7;
    headHtml = `
      <tr>
        <th style="width:36px;">No</th>
        <th>Nomor Surat</th>
        <th style="width:88px;">Tgl Surat</th>
        <th>Almarhum / Almarhumah</th>
        <th>Suami / Istri</th>
        <th style="width:64px;">Jml Ahli Waris</th>
        <th>Harta Peninggalan</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td style="text-align:center;">${escapeHtml(item.tglSurat || '-')}</td>
        <td>${escapeHtml(item.namaAlmarhum || item.isiSurat || '-')}</td>
        <td>${escapeHtml(item.pasangan || item.pihak || '-')}</td>
        <td style="text-align:center;">${escapeHtml(String(item.jumlahAnak ?? 0))}</td>
        <td>${escapeHtml(item.hartaPeninggalan || '-')}</td>
      </tr>
    `).join('');
  } else if (jenis === 'nikah') {
    colSpan = 7;
    headHtml = `
      <tr>
        <th style="width:42px;">No</th>
        <th style="width:88px;">Tgl Surat</th>
        <th>Nama Suami</th>
        <th>Nama Istri</th>
        <th>Tgl Menikah</th>
        <th>Tempat Akad</th>
        <th>Alamat Suami / Istri</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td style="text-align:center;">${escapeHtml(item.noUrutTampil || String(idx + 1))}</td>
        <td style="text-align:center;">${escapeHtml(item.tglSurat || '-')}</td>
        <td>${escapeHtml(item.namaSuami || item.isiSurat || '-')}</td>
        <td>${escapeHtml(item.namaIstri || item.pihak || '-')}</td>
        <td style="text-align:center;">${escapeHtml(item.tglMenikah || '-')}</td>
        <td>${escapeHtml(item.tempatAkad || '-')}</td>
        <td>${escapeHtml(item.alamatSuami || '-')} / ${escapeHtml(item.alamatIstri || '-')}</td>
      </tr>
    `).join('');
  } else {
    colSpan = 6;
    headHtml = `
      <tr>
        <th style="width:36px;">No</th>
        <th>Nomor Surat</th>
        <th style="width:88px;">Tgl Surat</th>
        <th style="width:88px;">${jenis === 'masuk' ? 'Tgl Terima' : 'Tgl Diantar'}</th>
        <th>Isi / Perihal</th>
        <th>${jenis === 'masuk' ? 'Pengirim' : 'Tujuan / Pemohon'}</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td style="text-align:center;">${escapeHtml(item.tglSurat || '-')}</td>
        <td style="text-align:center;">${escapeHtml(item.tglTerima || '-')}</td>
        <td>${escapeHtml(item.isiSurat || '-')}</td>
        <td>${escapeHtml(item.pihak || '-')}</td>
      </tr>
    `).join('');
  }

  const printWin = window.open('', '_blank', 'width=1024,height=720');
  if (!printWin) {
    if (typeof showToast === 'function') showToast('Pop-up cetak diblokir browser. Izinkan pop-up lalu coba lagi.', 'warning');
    return;
  }

  printWin.document.open();
  printWin.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <title>${judul}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #0f172a; margin: 20px; font-size: 12px; }
        h2, h4 { margin: 2px 0; text-align: center; }
        .meta { text-align: center; margin-bottom: 14px; font-size: 11px; color: #475569; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #334155; padding: 6px 8px; vertical-align: top; }
        th { background: #e2e8f0; font-weight: bold; }
        @media print { body { margin: 10px; } }
      </style>
    </head>
    <body>
      <h2>PEMERINTAH DESA ${escapeHtml(String(cfg.namaDesa || 'DESA').toUpperCase())}</h2>
      <h4>REGISTER ${judul}</h4>
      <div class="meta">Kec. ${escapeHtml(cfg.kecamatan || '-')} • Kab. ${escapeHtml(cfg.kabupaten || '-')} • Total: ${list.length} data</div>
      <table>
        <thead>${headHtml}</thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="${colSpan}" style="text-align:center;">Belum ada data register.</td></tr>`}
        </tbody>
      </table>
      <script>
        window.onload = function() {
          window.focus();
          window.print();
        };
      <\/script>
    </body>
    </html>
  `);
  printWin.document.close();
}

// Export langsung ke format tabel Excel (.xls) dengan filter rentang tanggal & kolom lampiran berupa hyperlink
function exportRegisterToExcel(jenis) {
  if (!canExportRegisterItem()) {
    if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk export Excel register.', 'error');
    return;
  }
  const fromVal = document.getElementById('regExportFrom')?.value || '';
  const toVal = document.getElementById('regExportTo')?.value || '';
  const fromDate = parseRegDateToObj(fromVal);
  const toDate = parseRegDateToObj(toVal);
  if (toDate) toDate.setHours(23, 59, 59, 999);

  const list = (appData.registerArsip || []).filter(item => {
    if (item.jenis !== jenis) return false;
    if (!fromDate && !toDate) return true;
    const itemDate = parseRegDateToObj(item.tglSurat || item.tglTerima);
    if (!itemDate) return false;
    if (fromDate && itemDate < fromDate) return false;
    if (toDate && itemDate > toDate) return false;
    return true;
  });

  if (!list.length) {
    if (typeof showToast === 'function') showToast('Tidak ada data pada rentang tanggal tersebut untuk diexport.', 'warning');
    return;
  }

  const getLampiranHtml = (item) => {
    const links = Array.isArray(item.lampiran) && item.lampiran.length
      ? item.lampiran
      : (item.fotoUrl ? String(item.fotoUrl).split(/\r?\n/).filter(Boolean) : (item.foto ? [item.foto] : []));
    return links.length
      ? links.map((u, i) => `<a href="${escapeHtml(u)}">Lampiran ${i + 1}</a>`).join('<br/>')
      : '-';
  };

  let headHtml = '';
  let rowsHtml = '';

  if (jenis === 'pelayanan') {
    headHtml = `
      <tr style="background:#059669;color:#ffffff;font-weight:bold;">
        <th>No</th>
        <th>Tanggal Surat</th>
        <th>Jenis Surat</th>
        <th>Kode</th>
        <th>Nomor Surat Lengkap</th>
        <th>Nama Pemohon</th>
        <th>NIK</th>
        <th>Tanggal Lahir</th>
        <th>Jenis Kelamin</th>
        <th>Alamat</th>
        <th>Tujuan / Keperluan</th>
        <th>Keterangan</th>
        <th>Link Lampiran</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(item.tglSurat || '')}</td>
        <td>${escapeHtml(item.isiSurat || '')}</td>
        <td>${escapeHtml(item.kodeSurat || '')}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td>${escapeHtml(item.pihak || '')}</td>
        <td style="mso-number-format:'\\@';">${escapeHtml(String(item.nik || '').replace(/^'/, ''))}</td>
        <td>${escapeHtml(item.tglLahir || '')}</td>
        <td>${escapeHtml(item.jenisKelamin || '')}</td>
        <td>${escapeHtml(item.alamat || '')}</td>
        <td>${escapeHtml(item.tujuan || '')}</td>
        <td>${escapeHtml(item.ket || '')}</td>
        <td>${getLampiranHtml(item)}</td>
      </tr>
    `).join('');
  } else if (jenis === 'keluar') {
    headHtml = `
      <tr style="background:#059669;color:#ffffff;font-weight:bold;">
        <th>No</th>
        <th>Kode Surat</th>
        <th>No. Urut</th>
        <th>Kode Desa</th>
        <th>Tahun</th>
        <th>Nomor Surat Lengkap</th>
        <th>Tanggal Surat</th>
        <th>Tanggal Dikirim</th>
        <th>Isi Surat / Perihal</th>
        <th>Tujuan</th>
        <th>Keterangan</th>
        <th>Link Lampiran</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => {
      const noUrut = item.noUtama ? (String(item.noUtama).padStart(3, '0') + (item.subNo ? '.' + item.subNo : '')) : '';
      const dt = parseRegDateToObj(item.tglSurat);
      const yr = item.tahun || (dt ? dt.getFullYear() : '');
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(item.kodeSurat || '')}</td>
          <td style="mso-number-format:'\\@';">${escapeHtml(noUrut)}</td>
          <td>${escapeHtml(item.kodeDesa || formatRegKodeDesa())}</td>
          <td>${escapeHtml(String(yr))}</td>
          <td>${escapeHtml(formatRegFullNo(item))}</td>
          <td>${escapeHtml(item.tglSurat || '')}</td>
          <td>${escapeHtml(item.tglTerima || '')}</td>
          <td>${escapeHtml(item.isiSurat || '')}</td>
          <td>${escapeHtml(item.pihak || '')}</td>
          <td>${escapeHtml(item.ket || '')}</td>
          <td>${getLampiranHtml(item)}</td>
        </tr>
      `;
    }).join('');
  } else if (jenis === 'sk') {
    headHtml = `
      <tr style="background:#d97706;color:#ffffff;font-weight:bold;">
        <th>No</th>
        <th>Kode Surat</th>
        <th>No. Urut</th>
        <th>Kode Desa</th>
        <th>Tahun</th>
        <th>Nomor SK Lengkap</th>
        <th>Tanggal SK</th>
        <th>SK Tentang</th>
        <th>Yang Menerima SK</th>
        <th>Keterangan</th>
        <th>Link Lampiran</th>
        <th>Riwayat Akun (Dibuat / Diedit Oleh)</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => {
      const noUrut = item.noUtama ? (String(item.noUtama).padStart(3, '0') + (item.subNo ? '.' + item.subNo : '')) : '';
      const dt = parseRegDateToObj(item.tglSurat);
      const yr = item.tahun || (dt ? dt.getFullYear() : '');
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(item.kodeSurat || '188')}</td>
          <td style="mso-number-format:'\\@';">${escapeHtml(noUrut)}</td>
          <td>${escapeHtml(item.kodeDesa || formatRegKodeDesa())}</td>
          <td>${escapeHtml(String(yr))}</td>
          <td>${escapeHtml(formatRegFullNo(item))}</td>
          <td>${escapeHtml(item.tglSurat || '')}</td>
          <td>${escapeHtml(item.isiSurat || '')}</td>
          <td>${escapeHtml(item.pihak || '')}</td>
          <td>${escapeHtml(item.ket || '')}</td>
          <td>${getLampiranHtml(item)}</td>
          <td>${escapeHtml(item.auditLog || '')}</td>
        </tr>
      `;
    }).join('');
    } else if (jenis === 'waris') {
    headHtml = `
      <tr style="background:#0284c7;color:#ffffff;font-weight:bold;">
        <th>No</th>
        <th>Kode Surat</th>
        <th>No. Urut</th>
        <th>Tahun</th>
        <th>Nomor Surat Lengkap</th>
        <th>Tanggal Surat</th>
        <th>Nama Almarhum/Almarhumah</th>
        <th>Suami/Istri</th>
        <th>Harta Peninggalan</th>
        <th>Jumlah Ahli Waris</th>
        <th>Nama Ahli Waris</th>
        <th>Keperluan</th>
        <th>Keterangan</th>
        <th>Link Lampiran</th>
        <th>Akun (Riwayat)</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => {
      const noUrut = item.noUtama ? (String(item.noUtama).padStart(3, '0') + (item.subNo ? '.' + item.subNo : '')) : '';
      const dt = parseRegDateToObj(item.tglSurat);
      const yr = item.tahun || (dt ? dt.getFullYear() : '');
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(item.kodeSurat || '474')}</td>
          <td style="mso-number-format:'\\@';">${escapeHtml(noUrut)}</td>
          <td>${escapeHtml(String(yr))}</td>
          <td>${escapeHtml(formatRegFullNo(item))}</td>
          <td>${escapeHtml(item.tglSurat || '')}</td>
          <td>${escapeHtml(item.namaAlmarhum || item.isiSurat || '')}</td>
          <td>${escapeHtml(item.pasangan || item.pihak || '')}</td>
          <td>${escapeHtml(item.hartaPeninggalan || '')}</td>
          <td>${escapeHtml(String(item.jumlahAnak ?? 0))}</td>
          <td>${escapeHtml(item.namaAnakRaw || '')}</td>
          <td>${escapeHtml(item.tujuan || '')}</td>
          <td>${escapeHtml(item.ket || '')}</td>
          <td>${getLampiranHtml(item)}</td>
          <td>${escapeHtml(item.auditLog || '')}</td>
        </tr>
      `;
    }).join('');
  } else if (jenis === 'nikah') {
    headHtml = `
      <tr style="background:#0f766e;color:#ffffff;font-weight:bold;">
        <th>No Urut</th>
        <th>Tanggal Surat</th>
        <th>Nama Suami</th>
        <th>Tanggal Lahir Suami</th>
        <th>Ayah + Ibu Suami</th>
        <th>Alamat Suami</th>
        <th>Nama Istri</th>
        <th>Tanggal Lahir Istri</th>
        <th>Ayah + Ibu Istri</th>
        <th>Alamat Istri</th>
        <th>Tanggal Menikah</th>
        <th>Tempat Akad</th>
        <th>Link Dokumen / PDF</th>
        <th>Akun (Riwayat)</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td>${escapeHtml(item.noUrutTampil || String(idx + 1))}</td>
        <td>${escapeHtml(item.tglSurat || '')}</td>
        <td>${escapeHtml(item.namaSuami || item.isiSurat || '')}</td>
        <td>${escapeHtml(item.tglLahirSuami || '')}</td>
        <td>${escapeHtml(item.ortuSuami || '')}</td>
        <td>${escapeHtml(item.alamatSuami || '')}</td>
        <td>${escapeHtml(item.namaIstri || item.pihak || '')}</td>
        <td>${escapeHtml(item.tglLahirIstri || '')}</td>
        <td>${escapeHtml(item.ortuIstri || '')}</td>
        <td>${escapeHtml(item.alamatIstri || '')}</td>
        <td>${escapeHtml(item.tglMenikah || '')}</td>
        <td>${escapeHtml(item.tempatAkad || '')}</td>
        <td>${getLampiranHtml(item)}</td>
        <td>${escapeHtml(item.auditLog || '')}</td>
      </tr>
    `).join('');
  } else {
    headHtml = `
      <tr style="background:#059669;color:#ffffff;font-weight:bold;">
        <th>No</th>
        <th>Nomor Surat</th>
        <th>Tanggal Surat</th>
        <th>${jenis === 'masuk' ? 'Tanggal Diterima' : 'Tanggal Diantar'}</th>
        <th>Isi / Perihal</th>
        <th>${jenis === 'masuk' ? 'Pengirim' : 'Tujuan / Pemohon'}</th>
        <th>Keterangan</th>
        <th>Link Lampiran</th>
      </tr>`;
    rowsHtml = list.map((item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(formatRegFullNo(item))}</td>
        <td>${escapeHtml(item.tglSurat || '')}</td>
        <td>${escapeHtml(item.tglTerima || '')}</td>
        <td>${escapeHtml(item.isiSurat || '')}</td>
        <td>${escapeHtml(item.pihak || '')}</td>
        <td>${escapeHtml(item.ket || '')}</td>
        <td>${getLampiranHtml(item)}</td>
      </tr>
    `).join('');
  }

  const tableHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8" /></head>
    <body>
      <table border="1" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:11pt;">
        <thead>${headHtml}</thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff' + tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `register_${jenis}_${fromVal || 'awal'}_sd_${toVal || 'akhir'}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Hapus riwayat dalam rentang tanggal (khusus akun berhak verifikasi penduduk / admin lengkap)
async function deleteRegisterByRange(jenis) {
  if (!canDeleteRegisterItem()) {
    if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menghapus riwayat register.', 'error');
    return;
  }
  const fromVal = document.getElementById('regExportFrom')?.value || '';
  const toVal = document.getElementById('regExportTo')?.value || '';
  if (!fromVal && !toVal) {
    if (typeof showToast === 'function') showToast('Pilih tanggal Dari / Sampai terlebih dahulu untuk hapus rentang.', 'warning');
    return;
  }

  const fromDate = parseRegDateToObj(fromVal);
  const toDate = parseRegDateToObj(toVal);
  if (toDate) toDate.setHours(23, 59, 59, 999);

  const before = (appData.registerArsip || []).length;
  appData.registerArsip = (appData.registerArsip || []).filter(item => {
    if (item.jenis !== jenis) return true;
    const itemDate = parseRegDateToObj(item.tglSurat);
    if (!itemDate) return true;
    const inRange = (!fromDate || itemDate >= fromDate) && (!toDate || itemDate <= toDate);
    return !inRange;
  });
  const deleted = before - appData.registerArsip.length;

  if (typeof saveLocalCache === 'function') saveLocalCache();
  renderApp();

  // Hapus juga baris yang sesuai di Google Sheets agar tidak muncul kembali saat Tarik dari Sheet
    if ((jenis === 'pelayanan' || jenis === 'keluar' || jenis === 'masuk' || jenis === 'sk' || jenis === 'waris' || jenis === 'nikah') && typeof postToGasDirect === 'function') {
    try {
      const res = await postToGasDirect({
        action: 'deleteRegisterByRange',
        jenis,
        from: fromVal,
        to: toVal
      });
      if (res && res.status === 'success') {
        if (typeof showToast === 'function') {
          showToast(`${res.deletedCount ?? deleted} data register dihapus dari aplikasi & Google Sheets.`, 'success');
        }
        return;
      }
    } catch (err) {
      console.warn('Gagal hapus rentang di sheet:', err);
    }
  } else if (typeof syncAppStateTabs === 'function') {
    syncAppStateTabs({ APP_REGISTER_ARSIP: appData.registerArsip }).catch(() => {});
  }

  if (typeof showToast === 'function') {
    showToast(deleted > 0 ? `${deleted} data register dihapus di lokal (gagal sinkron hapus ke Sheet).` : 'Tidak ada data pada rentang tersebut.', deleted > 0 ? 'warning' : 'info');
  }
}

function syncFromArsipSuratTerbit() {
    ensureRegisterState();
    const arsipSurat = Array.isArray(appData.arsipSurat) ? appData.arsipSurat : [];
    let added = 0;
    arsipSurat.forEach((s) => {
        const exists = appData.registerArsip.some((r) => r.refSuratId && r.refSuratId === s.id);
        if (!exists) {
            appData.registerArsip.unshift({
                id: `reg_s_${s.id || Date.now()}`,
                refSuratId: s.id,
                jenis: "pelayanan",
                noUtama: getNextRegNumber("pelayanan") + added,
                subNo: 0,
                kodeSurat: "470",
                tglSurat: (s.tanggal || new Date().toISOString().split("T")[0]).slice(0, 10),
                tglTerima: (s.tanggal || new Date().toISOString().split("T")[0]).slice(0, 10),
                isiSurat: s.jenisSurat || s.judul || "Surat Pelayanan",
                pihak: s.namaPemohon || s.nama || "-",
                ket: s.nomorSurat || "Dari Arsip Surat Terbit",
                foto: ""
            });
            added++;
        }
    });
    saveLocalCache();
    showToast(
        added > 0 ? `${added} surat pelayanan ditarik ke register!` : "Semua surat terbit sudah ada di register.",
        "success"
    );
    renderApp();
}

async function syncRiwayatSuratFromSheet(showFeedback = false) {
  if (window.__isSyncingRiwayatSurat) return;
  const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
  if (!gasUrl) return;

  window.__isSyncingRiwayatSurat = true;
  try {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getRiwayatSurat&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      ensureRegisterState();
      const nonPelayanan = appData.registerArsip.filter(x => x.jenis !== 'pelayanan');
      // Gabungkan semua data dari sheet sebagai sumber utama riwayat pelayanan
      const fromSheet = json.data;
      // Pertahankan data lokal yang mungkin belum tersinkron ke sheet (berdasarkan nomorUtuh)
      const sheetNomorSet = new Set(fromSheet.map(x => String(x.nomorUtuh || '').trim().toLowerCase()).filter(Boolean));
      const localOnly = appData.registerArsip.filter(x =>
        x.jenis === 'pelayanan' &&
        x.source !== 'sheet' &&
        !sheetNomorSet.has(String(x.nomorUtuh || '').trim().toLowerCase())
      );

      appData.registerArsip = [...localOnly, ...fromSheet, ...nonPelayanan];
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      if (showFeedback && typeof showToast === 'function') {
        showToast(`Berhasil memuat ${fromSheet.length} riwayat dari tab RIWAYAT SURAT!`, 'success');
      }
    }
  } catch (err) {
    console.warn('Gagal memuat RIWAYAT SURAT dari sheet:', err);
  } finally {
    window.__isSyncingRiwayatSurat = false;
  }
}

async function syncSuratKeluarFromSheet(showFeedback = false) {
  if (window.__isSyncingSuratKeluar) return;
  const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
  if (!gasUrl) return;

  window.__isSyncingSuratKeluar = true;
  try {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getSuratKeluarDesa&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      ensureRegisterState();
      const nonKeluar = appData.registerArsip.filter(x => x.jenis !== 'keluar');
      const fromSheet = json.data;
      const sheetNomorSet = new Set(fromSheet.map(x => String(x.nomorUtuh || '').trim().toLowerCase()).filter(Boolean));
      const localOnly = appData.registerArsip.filter(x =>
        x.jenis === 'keluar' &&
        x.source !== 'sheet' &&
        !sheetNomorSet.has(String(x.nomorUtuh || '').trim().toLowerCase())
      );

      appData.registerArsip = [...localOnly, ...fromSheet, ...nonKeluar];
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      if (showFeedback && typeof showToast === 'function') {
        showToast(`Berhasil memuat ${fromSheet.length} data dari tab SURAT KELUAR DESA!`, 'success');
      }
    }
  } catch (err) {
    console.warn('Gagal memuat SURAT KELUAR DESA dari sheet:', err);
    if (showFeedback && typeof showToast === 'function') {
      showToast('Gagal menarik data SURAT KELUAR DESA dari sheet.', 'error');
    }
  } finally {
    window.__isSyncingSuratKeluar = false;
  }
}

async function syncSuratMasukFromSheet(showFeedback = false) {
  if (window.__isSyncingSuratMasuk) return;
  const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
  if (!gasUrl) return;

  window.__isSyncingSuratMasuk = true;
  try {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getSuratMasukDesa&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      ensureRegisterState();
      const nonMasuk = appData.registerArsip.filter(x => x.jenis !== 'masuk');
      const fromSheet = json.data.map(x => ({
        ...x,
        tglSurat: formatRegDateDmy(x.tglSurat),
        tglTerima: formatRegDateDmy(x.tglTerima)
      }));
      const sheetNomorSet = new Set(fromSheet.map(x => String(x.nomorUtuh || '').trim().toLowerCase()).filter(Boolean));
      const sheetKeySet = new Set(fromSheet.map(x => `${formatRegDateDmy(x.tglSurat)}|${x.isiSurat}|${x.pihak}`.toLowerCase()));
      const localOnly = appData.registerArsip.filter(x => {
        if (x.jenis !== 'masuk' || x.source === 'sheet') return false;
        const n = String(x.nomorUtuh || '').trim().toLowerCase();
        if (n && sheetNomorSet.has(n)) return false;
        const k = `${formatRegDateDmy(x.tglSurat)}|${x.isiSurat}|${x.pihak}`.toLowerCase();
        return !sheetKeySet.has(k);
      });

      appData.registerArsip = [...localOnly, ...fromSheet, ...nonMasuk];
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      if (showFeedback && typeof showToast === 'function') {
        showToast(`Berhasil memuat ${fromSheet.length} data dari tab SURAT MASUK DESA!`, 'success');
      }
    }
  } catch (err) {
    console.warn('Gagal memuat SURAT MASUK DESA dari sheet:', err);
    if (showFeedback && typeof showToast === 'function') {
      showToast('Gagal menarik data SURAT MASUK DESA dari sheet.', 'error');
    }
  } finally {
    window.__isSyncingSuratMasuk = false;
  }
}

async function syncSuratKeputusanFromSheet(showFeedback = false) {
  if (window.__isSyncingSk) return;
  const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
  if (!gasUrl) return;

  window.__isSyncingSk = true;
  try {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getSuratKeputusan&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      ensureRegisterState();
      const nonSk = appData.registerArsip.filter(x => x.jenis !== 'sk');
      const fromSheet = json.data;
      const sheetNomorSet = new Set(fromSheet.map(x => String(x.nomorUtuh || '').trim().toLowerCase()).filter(Boolean));
      const localOnly = appData.registerArsip.filter(x =>
        x.jenis === 'sk' &&
        x.source !== 'sheet' &&
        !sheetNomorSet.has(String(x.nomorUtuh || '').trim().toLowerCase())
      );

      appData.registerArsip = [...localOnly, ...fromSheet, ...nonSk];
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      if (showFeedback && typeof showToast === 'function') {
        showToast(`Berhasil memuat ${fromSheet.length} data dari tab SURAT KEPUTUSAN!`, 'success');
      }
    }
  } catch (err) {
    console.warn('Gagal memuat SURAT KEPUTUSAN dari sheet:', err);
    if (showFeedback && typeof showToast === 'function') {
      showToast('Gagal menarik data SURAT KEPUTUSAN dari sheet.', 'error');
    }
  } finally {
    window.__isSyncingSk = false;
  }
}

async function syncWarisFromSheet(showFeedback = false) {
  if (window.__isSyncingWaris) return;
  const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
  if (!gasUrl) return;

  window.__isSyncingWaris = true;
  try {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getWaris&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      ensureRegisterState();
      const nonWaris = appData.registerArsip.filter(x => x.jenis !== 'waris');
      const fromSheet = json.data;
      const sheetNomorSet = new Set(fromSheet.map(x => String(x.nomorUtuh || '').trim().toLowerCase()).filter(Boolean));
      const localOnly = appData.registerArsip.filter(x =>
        x.jenis === 'waris' &&
        x.source !== 'sheet' &&
        !sheetNomorSet.has(String(x.nomorUtuh || '').trim().toLowerCase())
      );

      appData.registerArsip = [...localOnly, ...fromSheet, ...nonWaris];
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      if (showFeedback && typeof showToast === 'function') {
        showToast(`Berhasil memuat ${fromSheet.length} data dari tab WARIS!`, 'success');
      }
    }
  } catch (err) {
    console.warn('Gagal memuat WARIS dari sheet:', err);
    if (showFeedback && typeof showToast === 'function') {
      showToast('Gagal menarik data WARIS dari sheet.', 'error');
    }
  } finally {
    window.__isSyncingWaris = false;
  }
}

async function syncNikahFromSheet(showFeedback = false) {
  if (window.__isSyncingNikah) return;
  const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
  if (!gasUrl) return;

  window.__isSyncingNikah = true;
  try {
    const sep = gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${gasUrl}${sep}action=getPernikahan&t=${Date.now()}`);
    const json = await res.json();
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      ensureRegisterState();
      const nonNikah = appData.registerArsip.filter(x => x.jenis !== 'nikah');
      const fromSheet = json.data;
      const sheetKeySet = new Set(fromSheet.map(x => `${x.namaSuami}|${x.namaIstri}`.toLowerCase()));
      const localOnly = appData.registerArsip.filter(x =>
        x.jenis === 'nikah' &&
        x.source !== 'sheet' &&
        !sheetKeySet.has(`${x.namaSuami || x.isiSurat}|${x.namaIstri || x.pihak}`.toLowerCase())
      );

      appData.registerArsip = [...localOnly, ...fromSheet, ...nonNikah];
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      if (showFeedback && typeof showToast === 'function') {
        showToast(`Berhasil memuat ${fromSheet.length} data dari tab PERNIKAHAN!`, 'success');
      }
    }
  } catch (err) {
    console.warn('Gagal memuat PERNIKAHAN dari sheet:', err);
    if (showFeedback && typeof showToast === 'function') {
      showToast('Gagal menarik data PERNIKAHAN dari sheet.', 'error');
    }
  } finally {
    window.__isSyncingNikah = false;
  }
}

function ensureRiwayatSuratSyncedOnce() {
  if (window.__hasAutoSyncedRiwayatSurat) return;
  window.__hasAutoSyncedRiwayatSurat = true;
  if (typeof syncRiwayatSuratFromSheet === 'function') {
    setTimeout(() => syncRiwayatSuratFromSheet(false), 150);
  }
}

function syncActiveRegisterFromSheet(showFeedback = true) {
  if (activeRegisterTab === 'pelayanan') {
    return syncRiwayatSuratFromSheet(showFeedback);
  }
  if (activeRegisterTab === 'keluar') {
    return syncSuratKeluarFromSheet(showFeedback);
  }
  if (activeRegisterTab === 'masuk' && typeof syncSuratMasukFromSheet === 'function') {
    return syncSuratMasukFromSheet(showFeedback);
  }
  if (activeRegisterTab === 'sk') {
    return syncSuratKeputusanFromSheet(showFeedback);
  }
  if (activeRegisterTab === 'waris') {
    return syncWarisFromSheet(showFeedback);
  }
  if (activeRegisterTab === 'nikah') {
    return syncNikahFromSheet(showFeedback);
  }
  if (showFeedback && typeof showToast === 'function') {
    showToast('Kategori ini tersinkron lewat APP_REGISTER_ARSIP.', 'info');
  }
}

function ensureActiveRegisterSyncedOnce() {
  if (activeRegisterTab === 'pelayanan') {
    ensureRiwayatSuratSyncedOnce();
  } else if (activeRegisterTab === 'keluar' && !window.__hasAutoSyncedSuratKeluar) {
    window.__hasAutoSyncedSuratKeluar = true;
    setTimeout(() => syncSuratKeluarFromSheet(false), 150);
  } else if (activeRegisterTab === 'masuk' && !window.__hasAutoSyncedSuratMasuk) {
    window.__hasAutoSyncedSuratMasuk = true;
    setTimeout(() => syncSuratMasukFromSheet(false), 150);
  } else if (activeRegisterTab === 'sk' && !window.__hasAutoSyncedSk) {
    window.__hasAutoSyncedSk = true;
    setTimeout(() => syncSuratKeputusanFromSheet(false), 150);
  } else if (activeRegisterTab === 'waris' && !window.__hasAutoSyncedWaris) {
    window.__hasAutoSyncedWaris = true;
    setTimeout(() => syncWarisFromSheet(false), 150);
  } else if (activeRegisterTab === 'nikah' && !window.__hasAutoSyncedNikah) {
    window.__hasAutoSyncedNikah = true;
    setTimeout(() => syncNikahFromSheet(false), 150);
  }
}

function renderRegPhotoPreviews() {
  const box = document.getElementById('regPhotoPreviewBox');
  if (!box) return;
  if (!Array.isArray(regPhotoBuffers) || regPhotoBuffers.length === 0) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = regPhotoBuffers.map((src, idx) => `
    <div class="relative group w-20 h-20 rounded-xl overflow-hidden border border-slate-300 bg-white shrink-0">
      <img src="${escapeHtml(typeof resolveDriveImageUrl === 'function' ? resolveDriveImageUrl(src) : src)}" alt="Lampiran ${idx + 1}" class="w-full h-full object-cover" />
      <button type="button" onclick="removeRegPhotoAt(${idx})" title="Hapus lampiran ini"
        class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow hover:bg-rose-700">
        &times;
      </button>
    </div>
  `).join('');
}

function addRegPhotoToBuffer(src) {
  if (!src) return;
  if (!Array.isArray(regPhotoBuffers)) regPhotoBuffers = [];
  regPhotoBuffers.push(src);
  renderRegPhotoPreviews();
}

function removeRegPhotoAt(idx) {
  if (!Array.isArray(regPhotoBuffers)) return;
  regPhotoBuffers.splice(idx, 1);
  renderRegPhotoPreviews();
}

function clearRegPhoto() {
  regPhotoBuffers = [];
  renderRegPhotoPreviews();
}

function handleRegImageFile(e) {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = function(evt) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas');
        const maxW = 1024;
        const scale = img.width > maxW ? (maxW / img.width) : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        addRegPhotoToBuffer(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  });
  e.target.value = '';
  if (typeof showToast === 'function') showToast(`${files.length} lampiran ditambahkan`, 'success');
}

function captureRegLivePhoto() {
  const video = document.getElementById('regCameraVideo');
  if (!video || !video.videoWidth) return;
  const canvas = document.createElement('canvas');
  const maxW = 1024;
  const scale = video.videoWidth > maxW ? (maxW / video.videoWidth) : 1;
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  addRegPhotoToBuffer(canvas.toDataURL('image/jpeg', 0.8));
  stopRegLiveCamera();
  if (typeof showToast === 'function') showToast('Foto berhasil dijepret & ditambahkan ke lampiran', 'success');
}

function openRegAttachmentsModal(itemId) {
  ensureRegisterState();
  const item = appData.registerArsip.find(x => x.id === itemId);
  if (!item) return;
  const list = Array.isArray(item.lampiran) && item.lampiran.length > 0
    ? item.lampiran
    : (item.fotoUrl ? String(item.fotoUrl).split(/\r?\n/).map(s => s.trim()).filter(Boolean) : (item.foto ? [item.foto] : []));

  const auditRowHtml = `
    <div class="sm:col-span-2 pt-1.5 border-t border-slate-200">
      <span class="text-slate-500 block text-[10px] uppercase font-bold">Riwayat Akun (Dibuat / Diedit Oleh)</span>
      <strong class="text-amber-800">${escapeHtml(item.auditLog || '-')}</strong>
    </div>
  `;

  const detailHtml = item.jenis === 'nikah' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Surat</span><strong>${escapeHtml(item.tglSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Menikah</span><strong>${escapeHtml(item.tglMenikah || '-')}</strong></div>
      <div class="sm:col-span-2"><span class="text-slate-500 block text-[10px] uppercase font-bold">Tempat Akad</span><strong>${escapeHtml(item.tempatAkad || '-')}</strong></div>
      <div class="pt-1 border-t border-slate-200">
        <span class="text-blue-700 block text-[10px] uppercase font-bold">Calon Suami</span>
        <strong>${escapeHtml(item.namaSuami || item.isiSurat || '-')}</strong>
        ${item.nikSuami ? `<div class="text-[11px] font-mono text-slate-700">NIK: ${escapeHtml(item.nikSuami)}</div>` : ''}
        <div class="text-[11px] text-slate-600">Lahir: ${escapeHtml(item.tglLahirSuami || '-')}</div>
        <div class="text-[11px] text-slate-600">Ortu: ${escapeHtml(item.ortuSuami || '-')}</div>
        <div class="text-[11px] text-slate-600">Alamat: ${escapeHtml(item.alamatSuami || '-')}</div>
      </div>
      <div class="pt-1 border-t border-slate-200">
        <span class="text-rose-700 block text-[10px] uppercase font-bold">Calon Istri</span>
        <strong>${escapeHtml(item.namaIstri || item.pihak || '-')}</strong>
        ${item.nikIstri ? `<div class="text-[11px] font-mono text-slate-700">NIK: ${escapeHtml(item.nikIstri)}</div>` : ''}
        <div class="text-[11px] text-slate-600">Lahir: ${escapeHtml(item.tglLahirIstri || '-')}</div>
        <div class="text-[11px] text-slate-600">Ortu: ${escapeHtml(item.ortuIstri || '-')}</div>
        <div class="text-[11px] text-slate-600">Alamat: ${escapeHtml(item.alamatIstri || '-')}</div>
      </div>
      ${auditRowHtml}
    </div>
  ` : item.jenis === 'waris' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Surat</span><strong>${escapeHtml(item.tglSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Meninggal</span><strong>${escapeHtml(item.tglMeninggal || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Nama Almarhum / Almarhumah</span><strong>${escapeHtml(item.namaAlmarhum || item.isiSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Suami / Istri</span><strong>${escapeHtml(item.pasangan || item.pihak || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Jumlah Ahli Waris</span><strong>${escapeHtml(String(item.jumlahAnak ?? 0))}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Harta Peninggalan</span><strong>${escapeHtml(item.hartaPeninggalan || '-')}</strong></div>
      <div class="sm:col-span-2"><span class="text-slate-500 block text-[10px] uppercase font-bold">Nama Ahli Waris</span><strong>${escapeHtml(item.namaAnakRaw || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Keperluan</span><strong>${escapeHtml(item.tujuan || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Keterangan</span><strong>${escapeHtml(item.ket || '-')}</strong></div>
      ${auditRowHtml}
    </div>
  ` : item.jenis === 'sk' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal SK</span><strong>${escapeHtml(item.tglSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">SK Tentang</span><strong>${escapeHtml(item.isiSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Yang Diberi SK</span><strong>${escapeHtml(item.pihak || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Keterangan</span><strong>${escapeHtml(item.ket || '-')}</strong></div>
      ${auditRowHtml}
    </div>
  ` : item.jenis === 'keluar' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Surat</span><strong>${escapeHtml(item.tglSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Dikirim</span><strong>${escapeHtml(item.tglTerima || '-')}</strong></div>
      <div class="sm:col-span-2"><span class="text-slate-500 block text-[10px] uppercase font-bold">Isi Surat / Perihal</span><strong>${escapeHtml(item.isiSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tujuan</span><strong>${escapeHtml(item.pihak || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Keterangan</span><strong>${escapeHtml(item.ket || '-')}</strong></div>
      ${auditRowHtml}
    </div>
  ` : item.jenis === 'masuk' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Surat</span><strong>${escapeHtml(item.tglSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Diterima</span><strong>${escapeHtml(item.tglTerima || '-')}</strong></div>
      <div class="sm:col-span-2"><span class="text-slate-500 block text-[10px] uppercase font-bold">Isi Surat / Perihal</span><strong>${escapeHtml(item.isiSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Pengirim / Instansi</span><strong>${escapeHtml(item.pihak || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Disposisi / Tindak Lanjut</span><strong>${escapeHtml(item.disposisi || item.ket || '-')}</strong></div>
      ${auditRowHtml}
    </div>
  ` : `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tanggal Surat</span><strong>${escapeHtml(item.tglSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Jenis / Nama Surat</span><strong>${escapeHtml(item.isiSurat || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Nama Pemohon</span><strong>${escapeHtml(item.pihak || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">NIK</span><strong class="font-mono">${escapeHtml(item.nik || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Tgl Lahir / JK</span><strong>${escapeHtml(item.tglLahir || '-')} / ${escapeHtml(item.jenisKelamin || '-')}</strong></div>
      <div><span class="text-slate-500 block text-[10px] uppercase font-bold">Alamat</span><strong>${escapeHtml(item.alamat || '-')}</strong></div>
      <div class="sm:col-span-2"><span class="text-slate-500 block text-[10px] uppercase font-bold">Tujuan / Keperluan</span><strong>${escapeHtml(item.tujuan || item.ket || '-')}</strong></div>
      <div class="sm:col-span-2"><span class="text-slate-500 block text-[10px] uppercase font-bold">Keterangan</span><strong>${escapeHtml(item.ket || '-')}</strong></div>
      ${auditRowHtml}
    </div>
  `;

  const html = `
    <div class="p-4 sm:p-5 space-y-4">
      <div class="flex justify-between items-center border-b pb-2.5">
        <div>
          <h3 class="font-extrabold text-sm sm:text-base text-slate-900">Detail Register & Lampiran</h3>
          <p class="text-[11px] font-mono font-bold text-violet-700 mt-0.5">${escapeHtml(formatRegFullNo(item))}</p>
        </div>
        <button type="button" onclick="closeGlobalModal()" class="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      ${detailHtml}

      <div>
        <div class="text-xs font-extrabold text-slate-800 mb-2">Lampiran Arsip (${list.length} Berkas)</div>
        ${list.length === 0 ? `
          <div class="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">Tidak ada file lampiran pada arsip ini.</div>
        ` : `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto">
            ${list.map((src, i) => {
              const resolved = typeof resolveDriveImageUrl === 'function' ? resolveDriveImageUrl(src) : src;
              return `
                <div class="bg-slate-900 rounded-xl p-2 text-center space-y-1.5">
                  <img src="${escapeHtml(resolved)}" alt="Lampiran ${i + 1}" class="max-h-56 mx-auto rounded-lg object-contain" />
                  <div class="flex items-center justify-between px-1 text-[11px] text-slate-300">
                    <span>Lampiran ${i + 1}</span>
                    <a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:text-emerald-300 font-bold">Buka &nearr;</a>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    </div>
  `;
  openGlobalModal(html);
}

async function startRegLiveCamera() {
    const box = document.getElementById("regCameraBox");
    const video = document.getElementById("regCameraVideo");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast("Browser tidak mendukung kamera langsung, gunakan Kamera HP.", "warning");
        return;
    }
    try {
        stopRegLiveCamera();
        regCameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } },
            audio: false
        });
        video.srcObject = regCameraStream;
        box.classList.remove("hidden");
    } catch (e) {
        showToast("Gagal mengakses kamera. Pastikan izin kamera aktif.", "error");
    }
}

function stopRegLiveCamera() {
    if (regCameraStream) {
        regCameraStream.getTracks().forEach((t) => t.stop());
        regCameraStream = null;
    }
    const box = document.getElementById("regCameraBox");
    if (box) box.classList.add("hidden");
}

// ===== AUTO-DRAFT GLOBAL UNTUK SEMUA TAB REGISTER SURAT =====
window.__draftRegister = window.__draftRegister || {};

function saveRegisterDraftSnapshot() {
    const tabKey = typeof activeRegisterTab !== "undefined" ? activeRegisterTab : "pelayanan";
    window.__draftRegister[tabKey] = window.__draftRegister[tabKey] || {};
    const draft = window.__draftRegister[tabKey];
    document.querySelectorAll('[id^="reg"]').forEach((el) => {
        if (el.type === "file" || el.id === "regSearchInput" || el.id === "regTabDropdown") return;
        draft[el.id] = el.type === "checkbox" ? el.checked : el.value;
    });
    const anakInputs = document.querySelectorAll('input[name="regWarisNamaAnak"]');
    if (anakInputs.length > 0) {
        draft.__warisAnakList = Array.from(anakInputs).map((el) => el.value);
    }
}

(function initRegisterAutoDraftListener() {
    if (window.__regAutoDraftBound) return;
    window.__regAutoDraftBound = true;
    const saveDraft = (e) => {
        const el = e.target;
        if (!el) return;
        const tabKey = typeof activeRegisterTab !== "undefined" ? activeRegisterTab : "pelayanan";
        window.__draftRegister[tabKey] = window.__draftRegister[tabKey] || {};
        if (el.name === "regWarisNamaAnak") {
            const anakInputs = document.querySelectorAll('input[name="regWarisNamaAnak"]');
            window.__draftRegister[tabKey].__warisAnakList = Array.from(anakInputs).map((inp) => inp.value);
            return;
        }
        if (!el.id || !el.id.startsWith("reg")) return;
        if (el.type === "file" || el.id === "regSearchInput" || el.id === "regTabDropdown") return;
        window.__draftRegister[tabKey][el.id] = el.type === "checkbox" ? el.checked : el.value;
    };
    document.addEventListener("input", saveDraft, true);
    document.addEventListener("change", saveDraft, true);
})();

function restoreRegisterDraftIfAny() {
    const tabKey = typeof activeRegisterTab !== "undefined" ? activeRegisterTab : "pelayanan";
    const draft = window.__draftRegister && window.__draftRegister[tabKey];
    if (!draft) return;
    Object.entries(draft).forEach(([id, val]) => {
        if (id === "__warisAnakList") return;
        const el = document.getElementById(id);
        if (!el || el.type === "file" || id === "regSearchInput" || id === "regTabDropdown") return;
        if (el.type === "checkbox") el.checked = Boolean(val);
        else if (val !== undefined && val !== null) el.value = val;
    });
    if (tabKey === "waris" && typeof renderWarisAnakInputs === "function") {
        const jml = draft.regJumlahAnak || 0;
        const list = Array.isArray(draft.__warisAnakList) ? draft.__warisAnakList : [];
        if (Number(jml) > 0) renderWarisAnakInputs(jml, list);
    }
    if (typeof updateRegPreviewNumber === "function") updateRegPreviewNumber();
}

function clearRegisterDraftCurrent() {
    const tabKey = typeof activeRegisterTab !== "undefined" ? activeRegisterTab : "pelayanan";
    if (window.__draftRegister) delete window.__draftRegister[tabKey];
}