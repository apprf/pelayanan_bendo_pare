/*************************************************************************
 * 13. MODUL PAJAK BUMI & BANGUNAN (PBB) DESA
 *     Terhubung dengan: 01_config_state.js, 02_storage_cloud.js,
 *     11_pengaturan_desa.js, dan handler pbb_* di kode.gs
 *************************************************************************/

(function () {
  // State lokal antarmuka modul PBB
  const pbbUi = {
    subTab: 'objek', // 'objek' | 'split' | 'bayar' | 'rekap'
    mutasiMode: 'tambah', // 'tambah' | 'edit' | 'pecah' | 'hapus' | 'import'
    mutasiCariNop: '35.06.130.006.',
    mutasiDraft: null,
    jumlahPecah: 2,
    importRows: [],
    importFileName: '',
    importTahun: '',
    search: '35.06.130.006.',
    filterBlok: '',
    filterStatusBayar: '',
    filterPenarik: '',
    page: 1,
    pageSize: 25,
    mutasiPage: 1,
    mutasiPageSize: 25,
    gpsCoords: '',
    gpsAcc: '',
    isLoading: false
  };

  const NOP_PREFIX = '35.06.130.006.';

  function fmtRp_(n) {
    const num = Number(String(n || 0).replace(/[^\d.-]/g, '')) || 0;
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function esc_(val) {
    if (typeof escapeHtml === 'function') return escapeHtml(val === undefined || val === null ? '' : String(val));
    return String(val === undefined || val === null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function notify_(msg, type = 'info') {
    if (typeof showToast === 'function') {
      showToast(msg, type);
    } else {
      console.log(`[PBB ${type}]`, msg);
    }
  }

  function parseCoordsFromInput_(raw) {
    const s = String(raw || '').trim();
    const m = s.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    return m ? `${m[1]}, ${m[2]}` : s;
  }

  function formatNopDots_(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    // Format baku: 35.06.130.006.001.0001.0 (2.2.3.3.3.4.1)
    const parts = [
      digits.slice(0, 2),
      digits.slice(2, 4),
      digits.slice(4, 7),
      digits.slice(7, 10),
      digits.slice(10, 13),
      digits.slice(13, 17),
      digits.slice(17, 18)
    ].filter(Boolean);
    return parts.join('.');
  }

  function getBlokFromNop_(nop) {
    const clean = formatNopDots_(nop);
    const segs = clean.split('.');
    return segs.length >= 5 ? segs[4] : '';
  }

  function isPenarikOnly_() {
    if (typeof currentUser === 'undefined' || !currentUser) return false;
    const scope = String(currentUser.pbbScope || '').trim().toLowerCase();
    return scope === 'penarik' || scope === 'penarik_only';
  }

  function getPbbPermForUser_() {
    if (typeof currentUser === 'undefined' || !currentUser) return {};
    if (String(currentUser.role || '').toLowerCase() === 'admin_lengkap') {
      return { inputEdit: true, splitNop: true, bayar: true, lihatRekap: true };
    }
    let raw = currentUser.pbbPermissions;
    if (typeof raw === 'string') {
      try {
        raw = JSON.parse(raw);
      } catch (e) {
        raw = {};
      }
    }
    return (raw && typeof raw === 'object') ? raw : {};
  }

  function canAccessPbb_(key) {
    const perms = getPbbPermForUser_();
    // Samakan nama kunci lama (jika masih ada pemanggilan 'laporBayar') ke nama baru di Sheet ('bayar')
    const mapKey = {
      inputObjek: 'inputEdit',
      laporBayar: 'bayar'
    };
    const finalKey = mapKey[key] || key;
    return Boolean(perms[finalKey]);
  }

  function ensurePbbState_() {
    if (!window.pbbState) {
      window.pbbState = {
        tahun: (appData && appData.config && appData.config.pbbTahunAktif) || String(new Date().getFullYear()),
        objek: [],
        lastSync: null
      };
    }
    return window.pbbState;
  }

  function getTahunOptions_() {
    const st = ensurePbbState_();
    const set = new Set();
    if (st.tahun) set.add(String(st.tahun).trim());
    (st.tahunList || []).forEach(y => {
      if (y) set.add(String(y).trim());
    });
    (st.objek || []).forEach(o => {
      if (o.TAHUN_PAJAK) set.add(String(o.TAHUN_PAJAK).trim());
    });
    if (set.size === 0) set.add(String(new Date().getFullYear()));
    return [...set].filter(Boolean).sort();
  }

  function getScopedObjek_() {
    const st = ensurePbbState_();
    const list = st.objek || [];
    if (isPenarikOnly_() && currentUser.nama) {
      const me = String(currentUser.nama).trim().toLowerCase();
      return list.filter(r => String(r.NAMA_PENARIK || '').trim().toLowerCase() === me);
    }
    return list;
  }

  function getFilteredObjek_() {
    const baseList = getScopedObjek_();
    const rawQ = String(pbbUi.search || '').trim();
    const isDefaultPrefix = rawQ === NOP_PREFIX || rawQ === '';
    const qLower = rawQ.toLowerCase();
    const fBlok = String(pbbUi.filterBlok || '').trim();
    const fBayar = String(pbbUi.filterStatusBayar || '').trim().toUpperCase();
    const fPenarik = String(pbbUi.filterPenarik || '').trim().toLowerCase();

    return baseList.filter(r => {
      const nopFormatted = formatNopDots_(r.NOP);
      const nopRaw = String(r.NOP || '').replace(/^'/, '').trim().toLowerCase();
      const blok = getBlokFromNop_(r.NOP);
      const nama = String(r.NAMA_WP || '').toLowerCase();
      const alamatOp = String(r.ALAMAT_OP || '').toLowerCase();
      const penarik = String(r.NAMA_PENARIK || '').toLowerCase();
      const stBayar = String(r.STATUS_BAYAR || 'BELUM_LUNAS').toUpperCase();

      if (!isDefaultPrefix) {
        const matchNop = nopFormatted.toLowerCase().includes(qLower) || nopRaw.includes(qLower.replace(/\./g, ''));
        const matchNama = nama.includes(qLower);
        const matchAlamat = alamatOp.includes(qLower);
        if (!matchNop && !matchNama && !matchAlamat) return false;
      }
      if (fBlok && blok !== fBlok) return false;
      if (fBayar && stBayar !== fBayar) return false;
      if (fPenarik && !penarik.includes(fPenarik)) return false;
      return true;
    });
  }

  function renderPbbStats_() {
    const st = ensurePbbState_();
    // Gunakan hasil filter aktif (Penarik/Blok/Status/Cari) jika sedang di Sub Menu 1 (Objek Pajak)
    const scoped = (pbbUi.subTab === 'objek' && typeof getFilteredObjek_ === 'function')
      ? getFilteredObjek_()
      : getScopedObjek_();
    const objekAktif = scoped.filter(o => String(o.STATUS_OBJEK || 'AKTIF').toUpperCase() === 'AKTIF');

    let totalTagihan = 0;
    let totalLunasNominal = 0;
    let jmlLunas = 0;

    objekAktif.forEach(o => {
      const tagihan = Number(o.PBB_TERHUTANG || 0) || 0;
      totalTagihan += tagihan;
      if (String(o.STATUS_BAYAR || '').toUpperCase() === 'LUNAS') {
        jmlLunas++;
        totalLunasNominal += Number(o.NOMINAL_BAYAR || tagihan) || 0;
      }
    });

    const sisaTagihan = Math.max(0, totalTagihan - totalLunasNominal);
    const persen = totalTagihan > 0 ? ((totalLunasNominal / totalTagihan) * 100).toFixed(1) : '0.0';

    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Objek Pajak Aktif</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">${objekAktif.length} <span class="text-xs font-semibold text-slate-500">NOP</span></div>
          <div class="text-[11px] text-slate-400 mt-0.5">Total baris tahun ${esc_(st.tahun)}: ${scoped.length}</div>
        </div>
        <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Ketetapan</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">${fmtRp_(totalTagihan)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Sisa: ${fmtRp_(sisaTagihan)}</div>
        </div>
        <div class="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs bg-emerald-50/40">
          <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Realisasi Lunas</div>
          <div class="text-2xl font-extrabold text-emerald-700 mt-1">${fmtRp_(totalLunasNominal)}</div>
          <div class="text-[11px] text-emerald-600 mt-0.5">${jmlLunas} dari ${objekAktif.length} NOP lunas</div>
        </div>
        <div class="bg-white border border-sky-200 rounded-2xl p-4 shadow-xs bg-sky-50/40">
          <div class="text-[11px] font-bold uppercase tracking-wider text-sky-700">Capaian Realisasi</div>
          <div class="text-2xl font-extrabold text-sky-700 mt-1">${persen}%</div>
          <div class="w-full h-2 bg-sky-100 rounded-full mt-2 overflow-hidden">
            <div class="h-full bg-sky-600 rounded-full transition-all" style="width:${Math.min(100, Number(persen) || 0)}%;"></div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // SUB MENU 1: OBJEK PAJAK (SPPT) — TABEL, FILTER BLOK/PENARIK & MODAL
  // =========================================================================
  function showPbbModal_(title, bodyHtml) {
    let modal = document.getElementById('pbbGlobalModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pbbGlobalModal';
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4';
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 class="text-sm font-extrabold text-slate-900 truncate">${esc_(title)}</h3>
          <button type="button" onclick="pbbCloseModal()"
            class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="p-5 overflow-y-auto text-xs">${bodyHtml}</div>
      </div>
    `;
    modal.classList.remove('hidden');
  }

  window.pbbCloseModal = function () {
    const modal = document.getElementById('pbbGlobalModal');
    if (modal) modal.classList.add('hidden');
  };
    
  let pbbEditLampiranList = []; // { id, nama, tipe, dataUrl, isExisting, rawPath }

  function parsePbbLampiranPaths_(rawVal) {
    return String(rawVal || '')
      .split('|')
      .map(s => s.trim())
      .filter(s => s && s !== '-');
  }

  window.pbbRenderEditLampiranPreview = function () {
    const container = document.getElementById('pbbLampiranPreviewList');
    if (!container) return;

    if (!pbbEditLampiranList.length) {
      container.innerHTML = `<p class="text-[11px] text-slate-400 italic">Belum ada foto / lampiran (bisa lebih dari 1 berkas).</p>`;
      return;
    }

    container.innerHTML = `
      <div class="flex flex-wrap gap-2 mt-2">
        ${pbbEditLampiranList.map((item, idx) => {
          const isGambar = String(item.tipe || '').startsWith('image/') ||
                           String(item.dataUrl || '').startsWith('data:image/') ||
                           (!/\.pdf(\?|$)/i.test(String(item.rawPath || item.nama || '')));
          const thumbSrc = item.dataUrl || (item.rawPath && typeof resolveDriveImageUrl === 'function' ? resolveDriveImageUrl(item.rawPath, 'file') : item.rawPath) || '';
          return `
            <div class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs text-slate-700">
              ${isGambar && thumbSrc
                ? `<img src="${esc_(thumbSrc)}" alt="${esc_(item.nama)}" class="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0" />`
                : `<span class="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 inline-flex items-center justify-center text-[11px] font-bold shrink-0"><i class="fa-solid fa-file"></i></span>`
              }
              <div class="max-w-[150px] truncate">
                <div class="font-semibold truncate" title="${esc_(item.nama)}">${idx + 1}. ${esc_(item.nama)}</div>
                <div class="text-[10px] ${item.isExisting ? 'text-sky-600' : 'text-emerald-600'}">${item.isExisting ? 'Tersimpan' : 'Siap diunggah'}</div>
              </div>
              <button type="button" onclick="pbbHapusItemLampiran('${esc_(item.id)}')"
                title="Hapus berkas ini"
                class="w-5 h-5 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white inline-flex items-center justify-center text-xs font-bold transition shrink-0">
                &times;
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  window.pbbHapusItemLampiran = function (id) {
    pbbEditLampiranList = pbbEditLampiranList.filter(item => String(item.id) !== String(id));
    window.pbbRenderEditLampiranPreview();
  };

  window.pbbHandleFilesSelect = async function (event) {
    const files = event?.target?.files ? Array.from(event.target.files) : [];
    if (!files.length) return;

    for (const file of files) {
      let base64 = '';
      if (file.type && file.type.startsWith('image/') && typeof compressImageFile === 'function') {
        base64 = await compressImageFile(file, 900, 0.8);
      } else {
        base64 = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = ev => res(ev.target.result);
          r.onerror = rej;
          r.readAsDataURL(file);
        });
      }
      pbbEditLampiranList.push({
        id: `pbb_lamp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        nama: file.name || `Foto_PBB_${pbbEditLampiranList.length + 1}.jpg`,
        tipe: file.type || 'image/jpeg',
        dataUrl: base64,
        isExisting: false
      });
    }
    window.pbbRenderEditLampiranPreview();
    if (event?.target) event.target.value = '';
  };

  window.pbbOpenLiveCamera = function () {
    const html = `
      <div class="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
        <h3 class="text-sm font-extrabold"><i class="fa-solid fa-camera mr-2 text-emerald-400"></i> Live Foto Objek PBB (Auto-Focus Aktif)</h3>
        <button type="button" onclick="if(typeof stopLiveCamera==='function') stopLiveCamera(); closeGlobalModal();" class="p-1.5 rounded-lg hover:bg-slate-800"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="p-4 bg-slate-950 flex flex-col items-center">
        <video id="pbbWebrtcVideoPreview" autoplay playsinline class="w-full max-h-[60vh] rounded-xl bg-black object-contain"></video>
        <div class="mt-4 flex items-center gap-3">
          <button type="button" onclick="pbbCaptureLivePhoto()" class="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-500 shadow-lg flex items-center gap-2">
            <i class="fa-solid fa-camera-retro"></i> Jepret Foto Objek
          </button>
          <button type="button" onclick="if(typeof stopLiveCamera==='function') stopLiveCamera(); closeGlobalModal();" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm">Batal</button>
        </div>
      </div>
    `;
    if (typeof openGlobalModal === 'function') openGlobalModal(html);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, advanced: [{ focusMode: 'continuous' }] }
      }).then(stream => {
        window.activeMediaStream = stream;
        if (typeof activeMediaStream !== 'undefined') activeMediaStream = stream;
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.applyConstraints === 'function') {
          track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
        }
        const video = document.getElementById('pbbWebrtcVideoPreview');
        if (video) video.srcObject = stream;
      }).catch(() => {
        notify_('Kamera Live tidak tersedia. Gunakan tombol Kamera HP atau Pilih File.', 'warning');
      });
    }
  };

  window.pbbCaptureLivePhoto = function () {
    const video = document.getElementById('pbbWebrtcVideoPreview');
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const maxW = 900;
    const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

    if (typeof stopLiveCamera === 'function') stopLiveCamera();
    if (typeof closeGlobalModal === 'function') closeGlobalModal();

    pbbEditLampiranList.push({
      id: `pbb_live_${Date.now()}`,
      nama: `LIVE_PBB_${Date.now()}.jpg`,
      tipe: 'image/jpeg',
      dataUrl,
      isExisting: false
    });
    window.pbbRenderEditLampiranPreview();
    notify_('Foto objek PBB berhasil dijepret!', 'success');
  };

  window.pbbOpenEditModal = function (encodedNop) {
    const nopTarget = formatNopDots_(decodeURIComponent(encodedNop || ''));
    const st = ensurePbbState_();
    const r = (st.objek || []).find(o => formatNopDots_(o.NOP) === nopTarget) || {};

    // Muat lampiran lama yang sudah tersimpan
    pbbEditLampiranList = parsePbbLampiranPaths_(r.FOTO_OBJEK_ATAU_LAMPIRAN).map((p, idx) => ({
      id: `pbb_old_${idx}_${Date.now()}`,
      nama: p.split('/').pop() || `Lampiran_${idx + 1}`,
      tipe: /\.pdf(\?|$)/i.test(p) ? 'application/pdf' : 'image/jpeg',
      rawPath: p,
      dataUrl: p.startsWith('http') ? p : '',
      isExisting: true
    }));

    const html = `
      <form onsubmit="pbbSubmitEditLapangan(event, '${encodeURIComponent(nopTarget)}')" class="space-y-3">
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div class="font-mono font-bold text-slate-900">${esc_(nopTarget)}</div>
          <div class="text-[11px] text-slate-500">${esc_(r.NAMA_WP)} • Tahun ${esc_(r.TAHUN_PAJAK)}</div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-600 mb-1">NIK WP</label>
            <input name="NIK_WP" maxlength="16" value="${esc_(r.NIK_WP || '')}" placeholder="16 digit NIK" class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono" />
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-1">No. HP</label>
            <input name="NO_HP" value="${esc_(r.NO_HP || '')}" placeholder="08xxxxxxxxxx" class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-600 mb-1">Nama Yang Diserahi</label>
            <input name="NAMA_YANG_DISERAHI" value="${esc_(r.NAMA_YANG_DISERAHI || '')}" placeholder="Nama penerima SPPT" class="w-full border border-slate-300 rounded-xl px-3 py-2" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-600 mb-1">Koordinat GPS / Link Google Maps</label>
            <input id="pbbEditGpsInput" name="KOORDINAT_GPS" value="${esc_(r.KOORDINAT_GPS || '')}" placeholder="-7.756120, 112.198450 atau tempel link Maps" class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono" />
            <div class="flex flex-wrap gap-2 mt-2">
              <button type="button" onclick="pbbToggleLeafletPicker()"
                class="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[11px] inline-flex items-center gap-1.5">
                <i class="fa-solid fa-map-pin"></i> Pilih di Peta
              </button>
              <button type="button" onclick="pbbBukaMapsUntukEdit()"
                class="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-[11px] inline-flex items-center gap-1.5">
                <i class="fa-solid fa-map-location-dot"></i> Buka Google Maps
              </button>
              <button type="button" onclick="pbbAmbilGpsKeEdit()"
                class="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1.5">
                <i class="fa-solid fa-location-crosshairs"></i> Ambil GPS Saat Ini
              </button>
            </div>
            <div id="pbbLeafletWrap" class="hidden mt-2.5 rounded-xl overflow-hidden border border-slate-200">
              <div id="pbbLeafletMap" style="height:260px;width:100%;"></div>
              <div class="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500">
                Klik lokasi mana saja atau geser pin pada peta — koordinat otomatis masuk ke kolom di atas.
              </div>
            </div>
            <p class="text-[10px] text-slate-400 mt-1">Gunakan <strong>Pilih di Peta</strong> agar koordinat otomatis terisi saat Anda klik/geser pin, atau <strong>Buka Google Maps</strong> untuk melihat di aplikasi Maps eksternal.</p>
          </div>

          <!-- Lampiran Foto Objek / SPPT (Sama seperti Pengantar RT/RW) -->
          <div class="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label class="block text-xs font-extrabold text-slate-800">Foto Objek Pajak / Lampiran</label>
                <p class="text-[11px] text-slate-500">Gunakan Kamera Live (Auto-Focus), Kamera HP, atau Pilih File (folder Drive: PBB).</p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button type="button" onclick="pbbOpenLiveCamera()"
                  class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 inline-flex items-center gap-1.5 shadow-xs">
                  <i class="fa-solid fa-camera"></i> Live Foto (AF Aktif)
                </button>
                <label class="cursor-pointer px-3 py-1.5 rounded-xl bg-sky-600 text-white text-[11px] font-bold hover:bg-sky-700 inline-flex items-center gap-1.5 shadow-xs">
                  <i class="fa-solid fa-mobile-screen-button"></i> Kamera HP
                  <input type="file" accept="image/*" capture="environment" onchange="pbbHandleFilesSelect(event)" class="hidden" />
                </label>
                <label class="cursor-pointer px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-[11px] font-bold hover:bg-slate-100 inline-flex items-center gap-1.5">
                  <i class="fa-solid fa-folder-open text-amber-600"></i> Pilih File
                  <input type="file" accept="image/*,.pdf" multiple onchange="pbbHandleFilesSelect(event)" class="hidden" />
                </label>
              </div>
            </div>
            <div id="pbbLampiranPreviewList"></div>
          </div>
        </div>
        <div class="pt-3 flex justify-end gap-2 border-t border-slate-100">
          <button type="button" onclick="pbbCloseModal()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
            <i class="fa-solid fa-floppy-disk mr-1"></i> Simpan Perubahan
          </button>
        </div>
      </form>
    `;
    showPbbModal_(`Edit Info Lapangan — ${nopTarget}`, html);
    window.pbbRenderEditLampiranPreview();
  };

  window.pbbSubmitEditLapangan = async function (e, encodedNop) {
    e.preventDefault();
    const nopTarget = formatNopDots_(decodeURIComponent(encodedNop || ''));
    const st = ensurePbbState_();
    const fd = new FormData(e.target);
    const btn = e.target.querySelector('button[type="submit"]');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengunggah & menyimpan...';
    }

    try {
      const savedPaths = [];
      for (let i = 0; i < pbbEditLampiranList.length; i++) {
        const item = pbbEditLampiranList[i];
        if (item.isExisting) {
          savedPaths.push(item.rawPath);
          continue;
        }
        const ext = (String(item.nama || 'jpg').split('.').pop() || 'jpg').toLowerCase();
        const fileName = `PBB_${nopTarget.replace(/\D/g, '')}_${Date.now()}_${i + 1}.${ext}`;
        const up = await uploadFileToDriveGas('PBB', fileName, item.dataUrl, item.tipe || 'image/jpeg');
        if (up && (up.url || up.relativePath)) {
          savedPaths.push(up.url || up.relativePath);
        }
      }

      const data = {
        NOP: nopTarget,
        TAHUN_PAJAK: st.tahun,
        NIK_WP: String(fd.get('NIK_WP') || '').trim(),
        NO_HP: String(fd.get('NO_HP') || '').trim(),
        NAMA_YANG_DISERAHI: String(fd.get('NAMA_YANG_DISERAHI') || '').trim(),
        KOORDINAT_GPS: parseCoordsFromInput_(fd.get('KOORDINAT_GPS') || ''),
        FOTO_OBJEK_ATAU_LAMPIRAN: savedPaths.join(' | ')
      };

      await pbbPostCloud('pbb_save_objek', { data });
      pbbCloseModal();
      notify_(`Info lapangan & foto NOP ${nopTarget} berhasil diperbarui.`, 'success');
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal menyimpan perubahan.', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  };

  window.pbbOpenDetailModal = function (encodedNop, customJson = '') {
    let r = {};
    if (customJson) {
      try { r = JSON.parse(decodeURIComponent(customJson)); } catch (e) { r = {}; }
    } else {
      const nopTarget = formatNopDots_(decodeURIComponent(encodedNop || ''));
      const st = ensurePbbState_();
      r = (st.objek || []).find(o => formatNopDots_(o.NOP) === nopTarget) || {};
    }

    const fields = [
      ['NOP', formatNopDots_(r.NOP || '-')],
      ['TAHUN PAJAK', r.TAHUN_PAJAK || '-'],
      ['NAMA WP', r.NAMA_WP || '-'],
      ['ALAMAT OP', r.ALAMAT_OP || '-'],
      ['ALAMAT WP', r.ALAMAT_WP || '-'],
      ['PBB TERHUTANG', fmtRp_(r.PBB_TERHUTANG || 0)],
      ['NOMINAL BAYAR', fmtRp_(r.NOMINAL_BAYAR || 0)],
      ['STATUS BAYAR', r.STATUS_BAYAR || 'BELUM_LUNAS'],
      ['TANGGAL BAYAR', r.TANGGAL_BAYAR || '-'],
      ['NAMA PENARIK', r.NAMA_PENARIK || '-'],
      ['LUAS TANAH (M²)', r.LUAS_TANAH_M2 || '-'],
      ['LUAS BANGUNAN (M²)', r.LUAS_BANGUNAN_M2 || '-'],
      ['KELAS TANAH', r.KELAS_TANAH || '-'],
      ['KELAS BANGUNAN', r.KELAS_BANGUNAN || '-'],
      ['NIK WP', r.NIK_WP || '-'],
      ['NO. HP', r.NO_HP || '-'],
      ['NAMA YANG DISERAHI', r.NAMA_YANG_DISERAHI || '-'],
      ['KOORDINAT GPS', r.KOORDINAT_GPS || '-'],
      ['STATUS OBJEK', r.STATUS_OBJEK || 'AKTIF'],
      ['JENIS MUTASI', r.JENIS_MUTASI_OP || '-'],
      ['NOP INDUK', r.NOP_INDUK ? formatNopDots_(r.NOP_INDUK) : '-'],
      ['NO. DASAR MUTASI', r.NO_DASAR_MUTASI || '-'],
      ['TANGGAL EFEKTIF', r.TANGGAL_EFEKTIF || '-'],
      ['KETERANGAN', r.KETERANGAN_CATATAN || '-']
    ];

    const detailGridHtml = fields.map(([label, val]) => `
      <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
        <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">${esc_(label)}</div>
        <div class="text-xs font-bold text-slate-900 mt-0.5 break-words">${esc_(val)}</div>
      </div>
    `).join('');

    const lampiranPaths = parsePbbLampiranPaths_(r.FOTO_OBJEK_ATAU_LAMPIRAN);
    const lampiranHtml = lampiranPaths.length === 0
      ? `<p class="text-xs text-slate-400 italic">Belum ada foto / lampiran untuk objek pajak ini.</p>`
      : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${lampiranPaths.map((rawPath, idx) => {
            const isPdf = /\.pdf(\?|$)/i.test(rawPath) || String(rawPath).startsWith('data:application/pdf');
            const resolvedUrl = typeof resolveDriveImageUrl === 'function'
              ? resolveDriveImageUrl(rawPath, 'file')
              : rawPath;
            const namaPendek = rawPath.split('/').pop() || `Lampiran_${idx + 1}`;

            if (isPdf) {
              return `
                <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-slate-800 truncate" title="${esc_(namaPendek)}">
                      <i class="fa-solid fa-file-pdf text-rose-600 mr-1.5"></i>${idx + 1}. ${esc_(namaPendek)}
                    </div>
                    <div class="text-[11px] text-slate-500">Dokumen PDF</div>
                  </div>
                  <a href="${esc_(resolvedUrl)}" target="_blank" rel="noopener noreferrer"
                    class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0">
                    Buka PDF
                  </a>
                </div>
              `;
            }

            return `
              <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div class="text-xs font-bold text-slate-800 truncate" title="${esc_(namaPendek)}">
                  ${idx + 1}. ${esc_(namaPendek)}
                </div>
                <img src="${esc_(resolvedUrl)}" alt="${esc_(namaPendek)}"
                  onclick="if(typeof bukaZoomFotoLampiran==='function'){bukaZoomFotoLampiran(this.src,'${esc_(namaPendek)}')}else{window.open(this.src,'_blank')}"
                  title="Klik untuk memperbesar / fullscreen"
                  class="w-full h-36 object-cover rounded-lg border border-slate-200 bg-white cursor-zoom-in hover:opacity-95 transition" />
                <div class="flex justify-end">
                  <button type="button"
                    onclick="const img=this.closest('.space-y-2')?.querySelector('img'); const src=img?img.src:'${esc_(resolvedUrl)}'; if(typeof bukaZoomFotoLampiran==='function'){bukaZoomFotoLampiran(src,'${esc_(namaPendek)}')}else{window.open(src,'_blank')}"
                    class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold">
                    <i class="fa-solid fa-magnifying-glass-plus mr-1"></i>Zoom / Fullscreen
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>`;

    const mapsBtn = r.KOORDINAT_GPS
      ? `<a href="https://www.google.com/maps?q=${encodeURIComponent(String(r.KOORDINAT_GPS).trim())}" target="_blank" rel="noopener noreferrer"
           class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold inline-flex items-center gap-1.5">
           <i class="fa-solid fa-map-location-dot"></i> Lihat di Google Maps
         </a>`
      : '<div></div>';

    const html = `
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          ${detailGridHtml}
        </div>

        <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          ${mapsBtn}
          <button type="button" onclick="pbbCloseModal()"
            class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">
            Tutup
          </button>
        </div>

        <div class="pt-3 border-t border-slate-100 space-y-2">
          <div class="text-xs font-extrabold uppercase tracking-wide text-slate-700">
            Foto Objek Pajak / Lampiran (${lampiranPaths.length})
          </div>
          ${lampiranHtml}
        </div>
      </div>
    `;
    showPbbModal_(`Detail Objek Pajak — ${formatNopDots_(r.NOP || '')}`, html);
  };  

  window.pbbOpenRiwayatModal = async function (encodedNop) {
    const nopTarget = formatNopDots_(decodeURIComponent(encodedNop || ''));
    showPbbModal_(`Riwayat NOP — ${nopTarget}`, `
      <div class="p-6 text-center text-slate-500">
        <i class="fa-solid fa-spinner fa-spin mr-1"></i> Memuat riwayat dari PBB_RIWAYAT...
      </div>
    `);

    try {
      let riwayat = [];
      if (typeof pbbFetchRiwayat === 'function') {
        riwayat = await pbbFetchRiwayat(nopTarget);
      }
      if (!riwayat.length) {
        showPbbModal_(`Riwayat NOP — ${nopTarget}`, `
          <div class="p-6 text-center text-slate-500">Belum ada arsip riwayat untuk NOP ini di tab <strong>PBB_RIWAYAT</strong>.</div>
          <div class="pt-3 flex justify-end"><button type="button" onclick="pbbCloseModal()" class="px-4 py-2 rounded-xl bg-slate-100 font-bold">Tutup</button></div>
        `);
        return;
      }

      const bodyHtml = `
        <div class="space-y-2">
          ${riwayat.map(item => {
            const payload = encodeURIComponent(JSON.stringify(item));
            return `
              <button type="button" onclick="pbbOpenDetailModal('', '${payload}')"
                class="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition flex items-center justify-between gap-3">
                <div>
                  <div class="font-bold text-slate-900">Tahun ${esc_(item.TAHUN_PAJAK)} • ${esc_(item.ALASAN_ARSIP || item.JENIS_MUTASI_OP || 'RIWAYAT')}</div>
                  <div class="text-[11px] text-slate-500">${esc_(item.NAMA_WP)} • ${fmtRp_(item.PBB_TERHUTANG)} • Status: ${esc_(item.STATUS_BAYAR || '-')}</div>
                </div>
                <span class="text-[10px] font-bold text-slate-400 shrink-0">${esc_(item.TANGGAL_ARSIP || '')} <i class="fa-solid fa-chevron-right ml-1"></i></span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="mt-4 pt-3 border-t border-slate-100 flex justify-end">
          <button type="button" onclick="pbbCloseModal()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">Tutup</button>
        </div>
      `;
      showPbbModal_(`Riwayat NOP — ${nopTarget}`, bodyHtml);
    } catch (err) {
      showPbbModal_(`Riwayat NOP — ${nopTarget}`, `
        <div class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">${esc_(err.message || 'Gagal memuat riwayat.')}</div>
      `);
    }
  };

  function renderObjekTab_() {
    const scoped = getScopedObjek_();
    const filtered = getFilteredObjek_();
    const pageSize = Number(pbbUi.pageSize) || 25;
    const totalRows = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
    if (pbbUi.page > totalPages) pbbUi.page = totalPages;
    if (pbbUi.page < 1) pbbUi.page = 1;
    const startIdx = (pbbUi.page - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);

    // Kumpulkan daftar Blok unik & Nama Penarik unik dari data aktif
    const blokSet = new Set();
    const penarikSet = new Set();
    scoped.forEach(r => {
      const b = getBlokFromNop_(r.NOP);
      if (b) blokSet.add(b);
      const p = String(r.NAMA_PENARIK || '').trim();
      if (p) penarikSet.add(p);
    });
    const blokList = [...blokSet].sort();
    const penarikList = [...penarikSet].sort();

    return `
      <div class="space-y-4">
        <!-- Bar Pencarian & Filter -->
        <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-2.5">
          <div class="relative flex-1 min-w-[240px]">
            <input id="pbbSearchNopInput" type="text"
              value="${esc_(pbbUi.search)}"
              oninput="pbbHandleSearchInput(this)"
              placeholder="Ketik Blok/No. Urut atau Nama WP..."
              class="w-full border border-slate-300 rounded-xl pl-3.5 pr-9 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
            <button type="button" onclick="pbbResetSearch()" title="Reset ke prefix desa"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <select onchange="pbbUpdateFilter('filterBlok', this.value)"
            class="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white font-semibold">
            <option value="">Semua Blok</option>
            ${blokList.map(b => `<option value="${esc_(b)}" ${pbbUi.filterBlok === b ? 'selected' : ''}>Blok ${esc_(b)}</option>`).join('')}
          </select>

          <select onchange="pbbUpdateFilter('filterStatusBayar', this.value)"
            class="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white font-semibold">
            <option value="">Semua Status Bayar</option>
            <option value="LUNAS" ${pbbUi.filterStatusBayar === 'LUNAS' ? 'selected' : ''}>LUNAS</option>
            <option value="BELUM_LUNAS" ${pbbUi.filterStatusBayar === 'BELUM_LUNAS' ? 'selected' : ''}>BELUM_LUNAS</option>
          </select>

          <input type="text" list="pbbPenarikDatalist"
            value="${esc_(pbbUi.filterPenarik)}"
            onchange="pbbUpdateFilter('filterPenarik', this.value)"
            placeholder="Pilih / cari penarik..."
            class="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white min-w-[180px]" />
          <datalist id="pbbPenarikDatalist">
            ${penarikList.map(p => `<option value="${esc_(p)}"></option>`).join('')}
          </datalist>
        </div>

        <!-- Tabel Objek Pajak (SPPT) -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left border-collapse">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th class="p-3">NOP</th>
                  <th class="p-3">Nama WP</th>
                  <th class="p-3 text-right">Tagihan</th>
                  <th class="p-3 text-center">Status Bayar</th>
                  <th class="p-3 text-center">Status OP</th>
                  <th class="p-3">Penarik</th>
                  <th class="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${pageRows.length ? pageRows.map(r => {
                  const nopFmt = formatNopDots_(r.NOP);
                  const encNop = encodeURIComponent(nopFmt);
                  const stBayar = String(r.STATUS_BAYAR || 'BELUM_LUNAS').toUpperCase();
                  const stOp = String(r.STATUS_OBJEK || 'AKTIF').toUpperCase();
                  const isLunas = stBayar === 'LUNAS';
                  return `
                    <tr class="border-b border-slate-100 hover:bg-slate-50">
                      <td class="p-3 align-top">
                        <div class="font-mono font-bold text-slate-900">${esc_(nopFmt)}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">${esc_(r.ALAMAT_OP || '-')}</div>
                      </td>
                      <td class="p-3 align-top">
                        <div class="font-bold text-slate-900">${esc_(r.NAMA_WP || '-')}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">${esc_(r.ALAMAT_WP || '-')}</div>
                      </td>
                      <td class="p-3 text-right font-bold text-slate-900 align-top whitespace-nowrap">${fmtRp_(r.PBB_TERHUTANG)}</td>
                      <td class="p-3 text-center align-top">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isLunas ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
                          ${esc_(stBayar)}
                        </span>
                      </td>
                      <td class="p-3 text-center align-top">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${stOp === 'AKTIF' ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-700'}">
                          ${esc_(stOp)}
                        </span>
                      </td>
                      <td class="p-3 text-slate-700 align-top">${esc_(r.NAMA_PENARIK || '-')}</td>
                      <td class="p-3 text-center align-top whitespace-nowrap">
                        <div class="inline-flex items-center gap-1">
                          <button type="button" onclick="pbbOpenDetailModal('${encNop}')"
                            class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]">
                            <i class="fa-solid fa-eye mr-0.5"></i>Detail
                          </button>
                          <button type="button" onclick="pbbOpenRiwayatModal('${encNop}')"
                            class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-[11px]">
                            <i class="fa-solid fa-clock-rotate-left mr-0.5"></i>Riwayat
                          </button>
                          <button type="button" onclick="pbbOpenEditModal('${encNop}')"
                            class="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                            <i class="fa-solid fa-pen-to-square mr-0.5"></i>Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') : `
                  <tr><td colspan="7" class="p-8 text-center text-slate-400">Tidak ada data objek pajak yang sesuai filter.</td></tr>
                `}
              </tbody>
            </table>
          </div>

          <!-- Bar Pagination Objek Pajak (SPPT) -->
          <div class="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 text-slate-600">
              <span>Tampilkan</span>
              <select onchange="pbbSetPageSize(this.value)" class="border border-slate-300 rounded-lg px-2 py-1 bg-white font-bold">
                ${[25, 50, 100].map(sz => `<option value="${sz}" ${pageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
              </select>
              <span>per halaman • <strong>${totalRows ? startIdx + 1 : 0}–${Math.min(startIdx + pageSize, totalRows)}</strong> dari <strong>${totalRows}</strong> data</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="pbbGoPage(${pbbUi.page - 1})" ${pbbUi.page <= 1 ? 'disabled' : ''}
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">
                <i class="fa-solid fa-chevron-left mr-1"></i>Sebelumnya
              </button>
              <span class="px-2.5 font-bold text-slate-700">Hal ${pbbUi.page} / ${totalPages}</span>
              <button type="button" onclick="pbbGoPage(${pbbUi.page + 1})" ${pbbUi.page >= totalPages ? 'disabled' : ''}
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">
                Berikutnya<i class="fa-solid fa-chevron-right ml-1"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // SUB MENU 2: MUTASI OP (TAMBAH, EDIT, PECAH, HAPUS, IMPORT TAHUNAN)
  // =========================================================================
  function fmtDateId_(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '-') return '-';
    // Tangani format yyyy-mm-dd atau yyyy-mm-dd HH:mm:ss
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    // Jika sudah dd-mm-yyyy, biarkan apa adanya
    const m2 = s.match(/^(\d{2})-(\d{2})-(\d{4})/);
    if (m2) return `${m2[1]}-${m2[2]}-${m2[3]}`;
    return s;
  }

  window.pbbSwitchMutasiMode = function (mode) {
    pbbUi.mutasiMode = mode;
    pbbUi.mutasiDraft = null;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbSetJumlahPecah = function (val) {
    pbbUi.jumlahPecah = Math.max(2, Math.min(10, parseInt(val, 10) || 2));
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbSetMutasiCariNop = function (val) {
    pbbUi.mutasiCariNop = val;
  };

  window.pbbFormatMutasiNopInput = function (el, syncState = false) {
    const val = el.value;
    // Jika user mengetik hanya angka/titik, format otomatis dengan titik NOP
    if (/^[\d.]+$/.test(val) && val.length > 0) {
      const formatted = formatNopDots_(val);
      el.value = formatted;
      if (syncState) pbbUi.mutasiCariNop = formatted;
    } else if (syncState) {
      pbbUi.mutasiCariNop = val;
    }
  };

  window.pbbResetMutasiNopInput = function (inputId, syncState = false) {
    const el = document.getElementById(inputId);
    if (el) {
      el.value = NOP_PREFIX;
      el.focus();
    }
    if (syncState) pbbUi.mutasiCariNop = NOP_PREFIX;
  };

  window.pbbMuatDraftMutasi = function () {
    const target = formatNopDots_(pbbUi.mutasiCariNop);
    const st = ensurePbbState_();
    const found = (st.objek || []).find(r => formatNopDots_(r.NOP) === target);
    if (!found) {
      notify_(`NOP ${target} tidak ditemukan di tahun ${st.tahun}.`, 'warning');
      return;
    }
    pbbUi.mutasiDraft = { ...found, NOP: target };
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbHandleMutasiTambahEdit = async function (e, mode) {
    e.preventDefault();
    const st = ensurePbbState_();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    data.TAHUN_PAJAK = st.tahun;
    data.NOP = formatNopDots_(data.NOP);
    data.JENIS_MUTASI_OP = mode === 'edit' ? 'EDIT_OP' : 'TAMBAH_OP';
    data.INPUT_OLEH = (typeof currentUser !== 'undefined' && currentUser && currentUser.nama) ? currentUser.nama : 'ADMIN';
    try {
      await pbbPostCloud('pbb_save_objek', { data });
      notify_(`Mutasi ${mode === 'edit' ? 'Edit' : 'Tambah'} NOP ${data.NOP} berhasil disimpan.`, 'success');
      pbbUi.mutasiDraft = null;
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal menyimpan mutasi.', 'error');
    }
  };

  // Loader SheetJS (XLSX) CDN — hanya dimuat 1x saat user upload file .xlsx / .xls
  function loadXlsxAssets_() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((resolve, reject) => {
      if (document.getElementById('sheetjs-xlsx-cdn')) {
        const wait = setInterval(() => {
          if (window.XLSX) { clearInterval(wait); resolve(); }
        }, 100);
        return;
      }
      const script = document.createElement('script');
      script.id = 'sheetjs-xlsx-cdn';
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Gagal memuat library pembaca Excel (SheetJS).'));
      document.head.appendChild(script);
    });
  }

  window.pbbHandleImportFile = async function (input) {
    const file = input && input.files && input.files[0];
    if (!file) return;

    const ext = String(file.name || '').split('.').pop().toLowerCase();
    if (ext === 'xlsx' || ext === 'xls') {
      try {
        notify_('Membaca file Excel...', 'info');
        await loadXlsxAssets_();
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(buf, { type: 'array' });
        const firstSheet = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheet];
        const jsonRows = window.XLSX.utils.sheet_to_json(ws, { defval: '' });

        const parsed = [];
        jsonRows.forEach(rawRow => {
          const obj = {};
          Object.keys(rawRow).forEach(k => {
            const key = String(k || '').trim().toUpperCase();
            if (key) obj[key] = rawRow[k] !== undefined && rawRow[k] !== null ? String(rawRow[k]).trim() : '';
          });
          if (obj.NOP) {
            obj.NOP = formatNopDots_(obj.NOP);
            parsed.push(obj);
          }
        });

        pbbUi.importRows = parsed;
        pbbUi.importFileName = file.name;
        if (parsed[0] && parsed[0].TAHUN_PAJAK && !pbbUi.importTahun) {
          pbbUi.importTahun = String(parsed[0].TAHUN_PAJAK).trim();
        }
        notify_(`Berhasil membaca ${parsed.length} baris dari Excel "${file.name}".`, 'success');
        if (typeof renderApp === 'function') renderApp();
      } catch (err) {
        notify_(err.message || 'Gagal membaca file Excel.', 'error');
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = function (ev) {
      pbbUi.importFileName = file.name;
      window.pbbParseImportText(ev.target.result || '');
      notify_(`Berhasil membaca ${pbbUi.importRows.length} baris dari file ${file.name}.`, 'success');
      if (typeof renderApp === 'function') renderApp();
    };
    reader.readAsText(file);
  };

  window.pbbSubmitImportTahunan = async function () {
    const st = ensurePbbState_();
    const tahunBaru = String(pbbUi.importTahun || st.tahun || '').trim();
    const rows = Array.isArray(pbbUi.importRows) ? pbbUi.importRows : [];
    if (!tahunBaru || rows.length === 0) {
      notify_('Pilih file CSV atau paste data Excel terlebih dahulu.', 'warning');
      return;
    }
    try {
      const res = await pbbPostCloud('pbb_import_tahunan', {
        tahun_pajak: tahunBaru,
        input_oleh: (typeof currentUser !== 'undefined' && currentUser && currentUser.nama) ? currentUser.nama : 'ADMIN',
        rows
      });
      pbbUi.importRows = [];
      pbbUi.importFileName = '';
      st.tahun = tahunBaru;
      notify_(res.message || `Import tahun ${tahunBaru} selesai.`, 'success');
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal memproses import tahunan.', 'error');
    }
  };

  window.pbbParseImportText = function (text) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      pbbUi.importRows = [];
      return;
    }
    const sep = lines[0].includes('\t') ? '\t' : (lines[0].includes(';') ? ';' : ',');
    const headers = lines[0].split(sep).map(h => h.replace(/^"|"$/g, '').trim().toUpperCase());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep).map(c => c.replace(/^"|"$/g, '').trim());
      const obj = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = cols[idx] !== undefined ? cols[idx] : '';
      });
      if (obj.NOP) {
        obj.NOP = formatNopDots_(obj.NOP);
        rows.push(obj);
      }
    }
    pbbUi.importRows = rows;
    if (rows[0] && rows[0].TAHUN_PAJAK && !pbbUi.importTahun) {
      pbbUi.importTahun = String(rows[0].TAHUN_PAJAK).trim();
    }
  };

  window.pbbHandleDeleteOp = async function (e) {
    e.preventDefault();
    const st = ensurePbbState_();
    const fd = new FormData(e.target);
    const d = Object.fromEntries(fd.entries());
    const nop = formatNopDots_(d.nop);
    if (!nop) {
      notify_('NOP wajib diisi.', 'warning');
      return;
    }
    try {
      const res = await pbbPostCloud('pbb_delete_objek', {
        tahun_pajak: st.tahun,
        nop,
        alasan: d.alasan || 'HAPUS_OP',
        no_dasar_mutasi: d.no_dasar_mutasi || '',
        keterangan: d.keterangan || ''
      });
      notify_(res.message || `NOP ${nop} berhasil dihapus & diarsipkan.`, 'success');
      pbbUi.mutasiDraft = null;
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal menghapus objek pajak.', 'error');
    }
  };

  function renderSplitTab_() {
    const canSplit = canAccessPbb_('splitNop');
    if (!canSplit) {
      return `
        <div class="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-5 text-xs font-semibold">
          <i class="fa-solid fa-lock mr-1"></i> Akun Anda tidak memiliki izin untuk mengakses menu Mutasi OP (Pecah/Tambah/Hapus NOP).
        </div>
      `;
    }
    const st = ensurePbbState_();
    const scoped = getScopedObjek_();
    const penarikSet = new Set();
    scoped.forEach(r => {
      const p = String(r.NAMA_PENARIK || '').trim();
      if (p) penarikSet.add(p);
    });
    const penarikList = [...penarikSet].sort();

    const mode = pbbUi.mutasiMode || 'tambah';
    const draft = pbbUi.mutasiDraft || {};
    const jmlPecah = Math.max(2, Math.min(10, Number(pbbUi.jumlahPecah) || 2));

    const tabBtn_ = (id, label, icon) => `
      <button type="button" onclick="pbbSwitchMutasiMode('${id}')"
        class="px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
          mode === id
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        }">
        <i class="fa-solid ${icon}"></i> ${label}
      </button>
    `;

    let formHtml = '';

    if (mode === 'tambah' || mode === 'edit') {
      const isEdit = mode === 'edit';
      formHtml = `
        ${isEdit ? `
          <div class="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div class="relative flex-1 min-w-[220px]">
              <input id="pbbMutasiEditCariInput" type="text" list="pbbMutasiNopDatalist"
                value="${esc_(pbbUi.mutasiCariNop)}"
                oninput="pbbFormatMutasiNopInput(this, true)"
                placeholder="Ketik Blok/No. Urut atau pilih NOP..."
                class="w-full border border-slate-300 rounded-xl pl-3.5 pr-9 py-2 text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              <button type="button" onclick="pbbResetMutasiNopInput('pbbMutasiEditCariInput', true)" title="Reset ke prefix desa"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
            <button type="button" onclick="pbbMuatDraftMutasi()"
              class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold">
              <i class="fa-solid fa-magnifying-glass mr-1"></i> Muat Data NOP
            </button>
          </div>
        ` : ''}

        <form onsubmit="pbbHandleMutasiTambahEdit(event, '${mode}')" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <label class="block font-bold text-slate-600 mb-1">NOP *</label>
              <input name="NOP" value="${esc_(draft.NOP || NOP_PREFIX)}" required
                class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Nama Wajib Pajak *</label>
              <input name="NAMA_WP" value="${esc_(draft.NAMA_WP || '')}" required
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">PBB Terhutang (Rp) *</label>
              <input name="PBB_TERHUTANG" type="number" min="0" value="${esc_(draft.PBB_TERHUTANG || '')}" required
                class="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Alamat OP</label>
              <input name="ALAMAT_OP" value="${esc_(draft.ALAMAT_OP || '')}"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Alamat WP</label>
              <input name="ALAMAT_WP" value="${esc_(draft.ALAMAT_WP || '')}"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Nama Penarik</label>
              <input name="NAMA_PENARIK" list="pbbMutasiPenarikList" value="${esc_(draft.NAMA_PENARIK || '')}"
                placeholder="Pilih / ketik penarik..."
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">NIK WP</label>
              <input name="NIK_WP" value="${esc_(draft.NIK_WP || '')}" placeholder="16 digit NIK"
                class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Nama Yang Diserahi</label>
              <input name="NAMA_YANG_DISERAHI" value="${esc_(draft.NAMA_YANG_DISERAHI || '')}"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">No. HP</label>
              <input name="NO_HP" value="${esc_(draft.NO_HP || '')}" placeholder="08xxxxxxxxxx"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div class="sm:col-span-2 lg:col-span-3">
              <label class="block font-bold text-slate-600 mb-1">Koordinat GPS</label>
              <input id="pbbEditGpsInput" name="KOORDINAT_GPS" value="${esc_(draft.KOORDINAT_GPS || '')}"
                placeholder="-7.756120, 112.198450"
                class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono" />
              <div class="flex flex-wrap gap-2 mt-2">
                <button type="button" onclick="pbbToggleLeafletPicker()"
                  class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold">
                  <i class="fa-solid fa-location-dot mr-1"></i> Pilih di Peta
                </button>
                <button type="button" onclick="pbbBukaMapsUntukEdit()"
                  class="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold">
                  <i class="fa-solid fa-map-location-dot mr-1"></i> Buka Google Maps
                </button>
                <button type="button" onclick="pbbAmbilGpsKeEdit()"
                  class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <i class="fa-solid fa-crosshairs mr-1"></i> Ambil GPS Saat Ini
                </button>
              </div>
              <div id="pbbLeafletWrap" class="hidden mt-3 rounded-xl overflow-hidden border border-slate-300">
                <div id="pbbLeafletMap" style="height:260px;width:100%;"></div>
              </div>
            </div>
          </div>

          <div class="flex justify-end">
            <button type="submit"
              class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow">
              <i class="fa-solid fa-floppy-disk mr-1"></i> ${isEdit ? 'Simpan Perubahan OP' : 'Simpan OP Baru'}
            </button>
          </div>
        </form>
      `;
    } else if (mode === 'pecah') {
      const cards = [];
      for (let i = 1; i <= jmlPecah; i++) {
        cards.push(`
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div class="font-extrabold text-slate-800">Pecahan ${i}</div>
            <input name="p${i}_nop" placeholder="NOP Pecahan ${i} *" required
              class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white" />
            <input name="p${i}_nama" placeholder="Nama WP Pecahan ${i} *" required
              class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" />
            <input name="p${i}_alamat_op" placeholder="Alamat OP Pecahan ${i}"
              class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" />
            <input name="p${i}_alamat_wp" placeholder="Alamat WP Pecahan ${i}"
              class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" />
            <input name="p${i}_tagihan" type="number" min="0" placeholder="PBB Terhutang ${i} (Rp) *" required
              class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold bg-white" />
            <input name="p${i}_penarik" list="pbbMutasiPenarikList" placeholder="Nama Penarik ${i}"
              class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" />
          </div>
        `);
      }

      formHtml = `
        <form onsubmit="pbbHandleSplitNop(event)" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label class="block font-bold text-slate-600 mb-1">NOP Induk *</label>
              <div class="relative">
                <input id="pbbMutasiPecahNopInput" name="nop_induk" list="pbbMutasiNopDatalist"
                  value="${esc_(NOP_PREFIX)}" required
                  oninput="pbbFormatMutasiNopInput(this, false)"
                  placeholder="35.06.130.006..."
                  class="w-full border border-slate-300 rounded-xl pl-3 pr-8 py-2 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
                <button type="button" onclick="pbbResetMutasiNopInput('pbbMutasiPecahNopInput', false)" title="Reset ke prefix desa"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Jumlah Pecah</label>
              <select name="jumlah_pecah" onchange="pbbSetJumlahPecah(this.value)"
                class="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-bold">
                ${[2,3,4,5,6,7,8,9,10].map(n => `<option value="${n}" ${jmlPecah === n ? 'selected' : ''}>${n} Pecahan</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">No. Dasar Mutasi / SK</label>
              <input name="no_dasar_mutasi" placeholder="No. BA / SK / Akta"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Tanggal Efektif</label>
              <input name="tanggal_efektif" type="date" value="${new Date().toISOString().slice(0, 10)}"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${cards.join('')}</div>

          <div class="flex justify-end">
            <button type="submit"
              class="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow">
              <i class="fa-solid fa-code-branch mr-1"></i> Proses Pemecahan NOP
            </button>
          </div>
        </form>
      `;
    } else if (mode === 'hapus') {
      formHtml = `
        <form onsubmit="pbbHandleDeleteOp(event)" class="space-y-4">
          <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            <i class="fa-solid fa-triangle-exclamation mr-1"></i>
            Objek yang dihapus dari <strong>PBB_AKTIF</strong> akan <strong>otomatis diarsipkan ke PBB_RIWAYAT</strong>.
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label class="block font-bold text-slate-600 mb-1">NOP yang Dihapus *</label>
              <div class="relative">
                <input id="pbbMutasiHapusNopInput" name="nop" list="pbbMutasiNopDatalist"
                  value="${esc_(NOP_PREFIX)}" required
                  oninput="pbbFormatMutasiNopInput(this, false)"
                  placeholder="35.06.130.006..."
                  class="w-full border border-slate-300 rounded-xl pl-3 pr-8 py-2 font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/30" />
                <button type="button" onclick="pbbResetMutasiNopInput('pbbMutasiHapusNopInput', false)" title="Reset ke prefix desa"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Alasan Arsip</label>
              <input name="alasan" value="HAPUS_OP"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">No. Dasar / SK</label>
              <input name="no_dasar_mutasi" placeholder="Opsional"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Keterangan</label>
              <input name="keterangan" placeholder="Alasan penghapusan"
                class="w-full border border-slate-300 rounded-xl px-3 py-2" />
            </div>
          </div>
          <div class="flex justify-end">
            <button type="submit"
              class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow">
              <i class="fa-solid fa-trash mr-1"></i> Hapus & Arsipkan OP
            </button>
          </div>
        </form>
      `;
    } else if (mode === 'import') {
      const importCount = Array.isArray(pbbUi.importRows) ? pbbUi.importRows.length : 0;
      const thImport = pbbUi.importTahun || st.tahun;
      formHtml = `
        <div class="space-y-4 text-xs">
          <div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900">
            <div class="font-bold mb-1"><i class="fa-solid fa-circle-info mr-1"></i> Catatan Import Ketetapan Tahunan</div>
            Seluruh data lama di <strong>PBB_AKTIF</strong> otomatis diarsipkan ke <strong>PBB_RIWAYAT</strong>.
            Kolom <strong>Luas Tanah/Bangunan, Kelas, NIK WP, Nama Yang Diserahi, No. HP, Koordinat GPS, dan Foto</strong>
            otomatis diwariskan dari data lama berdasarkan <strong>NOP</strong>.
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-600 mb-1">Tahun Pajak Baru *</label>
              <input type="text" value="${esc_(thImport)}"
                oninput="pbbUi.importTahun = this.value"
                class="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold" />
            </div>
            <div>
              <label class="block font-bold text-slate-600 mb-1">Upload File Excel (.xlsx / .xls) atau CSV</label>
              <input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt"
                onchange="pbbHandleImportFile(this)"
                class="w-full border border-slate-300 rounded-xl px-3 py-1.5 bg-white" />
              ${pbbUi.importFileName ? `<div class="text-[11px] font-semibold text-emerald-700 mt-1"><i class="fa-solid fa-file-excel mr-1"></i>File terpilih: ${esc_(pbbUi.importFileName)}</div>` : ''}
            </div>
          </div>

          <div>
            <label class="block font-bold text-slate-600 mb-1">Atau Paste Langsung dari Excel (termasuk baris header)</label>
            <textarea rows="5" oninput="pbbParseImportText(this.value)"
              placeholder="NOP\tNAMA_WP\tALAMAT_OP\tALAMAT_WP\tPBB_TERHUTANG\tTAHUN_PAJAK\tNAMA_PENARIK"
              class="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono text-[11px]"></textarea>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div class="text-slate-600">
              Terbaca: <strong class="text-emerald-700">${importCount}</strong> baris siap diimport ke tahun <strong>${esc_(thImport)}</strong>.
            </div>
            <button type="button" onclick="pbbSubmitImportTahunan()"
              class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow">
              <i class="fa-solid fa-file-import mr-1"></i> Proses Import Tahunan
            </button>
          </div>
        </div>
      `;
    }

    // Riwayat khusus mutasi yang diproses di menu 2
    const mutasiRows = scoped.filter(r => String(r.JENIS_MUTASI_OP || '').trim() !== '');
    const mPageSize = Number(pbbUi.mutasiPageSize) || 25;
    const mTotalRows = mutasiRows.length;
    const mTotalPages = Math.max(1, Math.ceil(mTotalRows / mPageSize));
    if (pbbUi.mutasiPage > mTotalPages) pbbUi.mutasiPage = mTotalPages;
    if (pbbUi.mutasiPage < 1) pbbUi.mutasiPage = 1;
    const mStartIdx = (pbbUi.mutasiPage - 1) * mPageSize;
    const mPageRows = mutasiRows.slice(mStartIdx, mStartIdx + mPageSize);

    return `
      <div class="space-y-4">
        <datalist id="pbbMutasiPenarikList">
          ${penarikList.map(p => `<option value="${esc_(p)}"></option>`).join('')}
        </datalist>
        <datalist id="pbbMutasiNopDatalist">
          ${scoped.map(r => `<option value="${esc_(formatNopDots_(r.NOP))}">${esc_(r.NAMA_WP || '')}</option>`).join('')}
        </datalist>

        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Mutasi Objek Pajak (OP) — Tahun ${esc_(st.tahun)}</h3>
              <p class="text-[11px] text-slate-500">Pilih jenis mutasi: Tambah, Edit, Pecah, Hapus, atau Import Tahunan.</p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${tabBtn_('tambah', 'Tambah', 'fa-plus')}
              ${tabBtn_('edit', 'Edit', 'fa-pen-to-square')}
              ${tabBtn_('pecah', 'Pecah', 'fa-code-branch')}
              ${tabBtn_('hapus', 'Hapus', 'fa-trash')}
              ${tabBtn_('import', 'Import Tahunan', 'fa-file-import')}
            </div>
          </div>

          ${formHtml}
        </div>

        <div class="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div class="px-4 py-3 border-b border-slate-100">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Riwayat Mutasi OP (Diproses di Menu Ini)</h4>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left border-collapse">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th class="p-3">NOP</th>
                  <th class="p-3">Nama WP</th>
                  <th class="p-3">Jenis Mutasi</th>
                  <th class="p-3">NOP Induk / Dasar</th>
                  <th class="p-3">Tgl Efektif</th>
                  <th class="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                ${mPageRows.length ? mPageRows.map(r => `
                  <tr class="border-b border-slate-100 hover:bg-slate-50">
                    <td class="p-3 font-mono font-bold text-slate-900">${esc_(formatNopDots_(r.NOP))}</td>
                    <td class="p-3">${esc_(r.NAMA_WP)}</td>
                    <td class="p-3 font-semibold text-sky-700">${esc_(r.JENIS_MUTASI_OP)}</td>
                    <td class="p-3 text-slate-600">${esc_(r.NOP_INDUK || r.NO_DASAR_MUTASI || '-')}</td>
                    <td class="p-3 whitespace-nowrap">${esc_(fmtDateId_(r.TANGGAL_EFEKTIF || r.TANGGAL_INPUT))}</td>
                    <td class="p-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">${esc_(r.STATUS_OBJEK || 'AKTIF')}</span></td>
                  </tr>
                `).join('') : `
                  <tr><td colspan="6" class="p-6 text-center text-slate-400">Belum ada riwayat mutasi pada tahun ${esc_(st.tahun)}.</td></tr>
                `}
              </tbody>
            </table>
          </div>

          <!-- Bar Pagination Riwayat Mutasi OP -->
          <div class="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 text-slate-600">
              <span>Tampilkan</span>
              <select onchange="pbbSetMutasiPageSize(this.value)" class="border border-slate-300 rounded-lg px-2 py-1 bg-white font-bold">
                ${[25, 50, 100].map(sz => `<option value="${sz}" ${mPageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
              </select>
              <span>per halaman • <strong>${mTotalRows ? mStartIdx + 1 : 0}–${Math.min(mStartIdx + mPageSize, mTotalRows)}</strong> dari <strong>${mTotalRows}</strong> data</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="pbbGoMutasiPage(${pbbUi.mutasiPage - 1})" ${pbbUi.mutasiPage <= 1 ? 'disabled' : ''}
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">
                <i class="fa-solid fa-chevron-left mr-1"></i>Sebelumnya
              </button>
              <span class="px-2.5 font-bold text-slate-700">Hal ${pbbUi.mutasiPage} / ${mTotalPages}</span>
              <button type="button" onclick="pbbGoMutasiPage(${pbbUi.mutasiPage + 1})" ${pbbUi.mutasiPage >= mTotalPages ? 'disabled' : ''}
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">
                Berikutnya<i class="fa-solid fa-chevron-right ml-1"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  window.pbbBukaMapsUntukEdit = function () {
    const inp = document.getElementById('pbbEditGpsInput');
    const coords = parseCoordsFromInput_(inp ? inp.value : '');
    const url = coords
      ? `https://www.google.com/maps?q=${encodeURIComponent(coords)}`
      : 'https://www.google.com/maps?q=-7.756,112.198';
    window.open(url, '_blank', 'noopener');
  };

  // Loader Leaflet CDN (otomatis hanya dimuat 1x saat tombol "Pilih di Peta" diklik)
  let __pbbLeafletMap = null;
  let __pbbLeafletMarker = null;

  function loadLeafletAssets_() {
    if (window.L) return Promise.resolve();
    return new Promise((resolve, reject) => {
      if (!document.getElementById('leaflet-css-cdn')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css-cdn';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }
      if (document.getElementById('leaflet-js-cdn')) {
        const wait = setInterval(() => {
          if (window.L) { clearInterval(wait); resolve(); }
        }, 100);
        return;
      }
      const script = document.createElement('script');
      script.id = 'leaflet-js-cdn';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Gagal memuat library peta Leaflet.'));
      document.head.appendChild(script);
    });
  }

  function parseLatLngPair_(raw) {
    const m = String(raw || '').match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (!m) return [-7.75612, 112.19845]; // Default area Kediri
    return [parseFloat(m[1]), parseFloat(m[2])];
  }

  window.pbbToggleLeafletPicker = async function () {
    const wrap = document.getElementById('pbbLeafletWrap');
    const mapEl = document.getElementById('pbbLeafletMap');
    if (!wrap || !mapEl) return;

    const willShow = wrap.classList.contains('hidden');
    wrap.classList.toggle('hidden');
    if (!willShow) return;

    try {
      await loadLeafletAssets_();
      const inp = document.getElementById('pbbEditGpsInput');
      const [lat, lng] = parseLatLngPair_(inp ? inp.value : '');

      if (__pbbLeafletMap) {
        __pbbLeafletMap.remove();
        __pbbLeafletMap = null;
      }

      __pbbLeafletMap = window.L.map(mapEl).setView([lat, lng], 16);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(__pbbLeafletMap);

      const updateInput_ = (la, ln) => {
        const txt = `${la.toFixed(6)}, ${ln.toFixed(6)}`;
        if (inp) inp.value = txt;
      };

      __pbbLeafletMarker = window.L.marker([lat, lng], { draggable: true }).addTo(__pbbLeafletMap);
      __pbbLeafletMarker.on('dragend', () => {
        const pos = __pbbLeafletMarker.getLatLng();
        updateInput_(pos.lat, pos.lng);
      });

      __pbbLeafletMap.on('click', (ev) => {
        __pbbLeafletMarker.setLatLng(ev.latlng);
        updateInput_(ev.latlng.lat, ev.latlng.lng);
      });

      setTimeout(() => { if (__pbbLeafletMap) __pbbLeafletMap.invalidateSize(); }, 200);
    } catch (err) {
      notify_(err.message || 'Gagal membuka peta interaktif.', 'error');
    }
  };

  window.pbbAmbilGpsKeEdit = function () {
    if (!navigator.geolocation) {
      notify_('Browser tidak mendukung pengambilan GPS.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(pos => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const coords = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      const inp = document.getElementById('pbbEditGpsInput');
      if (inp) inp.value = coords;
      if (__pbbLeafletMap && __pbbLeafletMarker) {
        __pbbLeafletMarker.setLatLng([lat, lng]);
        __pbbLeafletMap.setView([lat, lng], 18);
      }
      notify_(`Koordinat GPS berhasil diambil: ${coords}`, 'success');
    }, err => {
      notify_('Gagal mengambil GPS: ' + err.message, 'error');
    }, { enableHighAccuracy: true, timeout: 10000 });
  };

  window.pbbHandleSearchInput = function (el) {
    const val = el.value;
    // Jika user mengetik hanya angka/titik, format otomatis dengan titik NOP
    if (/^[\d.]+$/.test(val) && val.length > 0) {
      const formatted = formatNopDots_(val);
      pbbUi.search = formatted;
      el.value = formatted;
    } else {
      pbbUi.search = val;
    }
    pbbUi.page = 1;
    if (typeof renderApp === 'function') renderApp();
    // Kembalikan fokus & kursor ke akhir input setelah render ulang
    setTimeout(() => {
      const next = document.getElementById('pbbSearchNopInput');
      if (next) {
        next.focus();
        const len = next.value.length;
        try { next.setSelectionRange(len, len); } catch (_) {}
      }
    }, 0);
  };

  window.pbbResetSearch = function () {
    pbbUi.search = NOP_PREFIX;
    if (typeof renderApp === 'function') renderApp();
  };

  // =========================================================================
  // SUB MENU 3: PEMBAYARAN (KOLEKTIF, IMPORT EXCEL BAPENDA, & RIWAYAT)
  // =========================================================================
  function parseBapendaDateToDdMmYyyy_(raw) {
    if (raw === undefined || raw === null || raw === '') return '';
    // Jika angka serial tanggal Excel
    if (typeof raw === 'number' && raw > 20000) {
      const utcDays = Math.floor(raw - 25569);
      const d = new Date(utcDays * 86400 * 1000);
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const yyyy = d.getUTCFullYear();
      return `${dd}-${mm}-${yyyy}`;
    }
    const s = String(raw).trim();
    if (!s) return '';
    // Format 17-Apr-26 / 08-MAY-26 / 17-Apr-2026
    const mEng = s.match(/^(\d{1,2})[-\/\s]([A-Za-z]{3})[-\/\s](\d{2,4})$/);
    if (mEng) {
      const monthMap = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
      const dd = String(mEng[1]).padStart(2, '0');
      const mm = monthMap[mEng[2].toLowerCase()] || '01';
      let yyyy = mEng[3];
      if (yyyy.length === 2) yyyy = '20' + yyyy;
      return `${dd}-${mm}-${yyyy}`;
    }
    // Format yyyy-mm-dd
    const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (mIso) return `${mIso[3]}-${mIso[2]}-${mIso[1]}`;
    // Format dd-mm-yyyy
    const mId = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (mId) return `${String(mId[1]).padStart(2, '0')}-${String(mId[2]).padStart(2, '0')}-${mId[3]}`;
    return s;
  }

  function cleanRupiahNumber_(raw) {
    if (raw === undefined || raw === null || raw === '') return 0;
    if (typeof raw === 'number') {
      // Jika Excel membaca "37.033" atau "135.059" sebagai desimal (<= 3 digit di belakang koma),
      // hapus titiknya agar kembali menjadi bilangan bulat Rupiah (37033 / 135059).
      const sNum = String(raw);
      if (sNum.includes('.') && !Number.isInteger(raw)) {
        const parts = sNum.split('.');
        if (parts[1].length <= 3) {
          return Number(parts[0] + parts[1].padEnd(3, '0')) || 0;
        }
      }
      return Math.round(raw);
    }
    const s = String(raw || '').trim();
    if (!s) return 0;
    // Hapus titik ribuan (37.033 -> 37033, 1.039.518 -> 1039518) dan ubah koma desimal jika ada
    const cleaned = s.replace(/\./g, '').replace(/,/g, '.').replace(/[^\d.-]/g, '');
    return Math.round(Number(cleaned) || 0);
  }

  window.pbbSwitchBayarMode = function (mode) {
    pbbUi.bayarMode = mode;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbFormatBayarNopInput = function (el) {
    const val = el.value;
    if (/^[\d.]+$/.test(val) && val.length > 0) {
      const formatted = formatNopDots_(val);
      el.value = formatted;
      pbbUi.bayarCariNop = formatted;
    } else {
      pbbUi.bayarCariNop = val;
    }
  };

  window.pbbResetBayarNopInput = function () {
    const el = document.getElementById('pbbBayarCariNopInput');
    if (el) { el.value = NOP_PREFIX; el.focus(); }
    pbbUi.bayarCariNop = NOP_PREFIX;
  };

  window.pbbTambahNopKeDaftarBayar = function () {
    const target = formatNopDots_(pbbUi.bayarCariNop);
    const st = ensurePbbState_();
    const found = (st.objek || []).find(r => formatNopDots_(r.NOP) === target);
    if (!found) {
      notify_(`NOP ${target} tidak ditemukan di tahun ${st.tahun}.`, 'warning');
      return;
    }
    if (pbbUi.bayarList.some(item => formatNopDots_(item.NOP) === target)) {
      notify_(`NOP ${target} sudah ada di daftar pembayaran.`, 'warning');
      return;
    }
    const todayId = fmtDateId_(new Date().toISOString().slice(0, 10));
    pbbUi.bayarList.push({
      NOP: target,
      NAMA_WP: found.NAMA_WP || '-',
      PBB_TERHUTANG: Number(found.PBB_TERHUTANG || 0) || 0,
      NOMINAL_BAYAR: Number(found.PBB_TERHUTANG || 0) || 0,
      STATUS_BAYAR: 'LUNAS',
      TANGGAL_BAYAR: todayId,
      NAMA_PENARIK: found.NAMA_PENARIK || '-'
    });
    pbbUi.bayarCariNop = NOP_PREFIX;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbHapusItemDaftarBayar = function (idx) {
    pbbUi.bayarList.splice(idx, 1);
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbUpdateItemDaftarBayar = function (idx, field, val) {
    if (!pbbUi.bayarList[idx]) return;
    if (field === 'NOMINAL_BAYAR') {
      pbbUi.bayarList[idx].NOMINAL_BAYAR = Number(val || 0) || 0;
    } else {
      pbbUi.bayarList[idx][field] = val;
    }
  };

  window.pbbSubmitDaftarBayar = async function () {
    const st = ensurePbbState_();
    if (!pbbUi.bayarList.length) {
      notify_('Daftar pembayaran kolektif masih kosong. Tambahkan NOP terlebih dahulu.', 'warning');
      return;
    }
    try {
      const res = await pbbPostCloud('pbb_save_pembayaran_batch', {
        tahun_pajak: st.tahun,
        items: pbbUi.bayarList
      });
      notify_(res.message || 'Laporan pembayaran kolektif berhasil dikirim.', 'success');
      pbbUi.bayarList = [];
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal mengirim laporan pembayaran.', 'error');
    }
  };

  window.pbbHandleImportBayarFile = async function (input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    try {
      notify_('Membaca file Excel pembayaran...', 'info');
      await loadXlsxAssets_();
      const buf = await file.arrayBuffer();
      const wb = window.XLSX.read(buf, { type: 'array' });
      const normCell_ = (c) => String(c || '').replace(/\s+/g, ' ').trim().toUpperCase();

      // Pindai SEMUA sheet & hingga 80 baris pertama untuk mencari header NOP + PEMBAYARAN/BAYAR/REALISASI
      let matrix = [];
      let headerRowIdx = -1;
      for (const sheetName of wb.SheetNames) {
        const ws = wb.Sheets[sheetName];
        const m = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        for (let i = 0; i < Math.min(m.length, 80); i++) {
          const rowUpper = (m[i] || []).map(normCell_);
          const hasNop = rowUpper.some(c => c === 'NOP' || c.includes('NOP'));
          const hasBayar = rowUpper.some(c => c.includes('PEMBAYARAN') || c.includes('BAYAR') || c.includes('REALISASI'));
          if (hasNop && hasBayar) {
            matrix = m;
            headerRowIdx = i;
            break;
          }
        }
        if (headerRowIdx >= 0) break;
      }

      if (headerRowIdx < 0) {
        const firstWs = wb.Sheets[wb.SheetNames[0]];
        const sample = window.XLSX.utils.sheet_to_json(firstWs, { header: 1, defval: '' }).slice(0, 25);
        console.warn('[PBB IMPORT DEBUG] Sheet:', wb.SheetNames, 'Sample 25 baris pertama:', sample);
        notify_('Header tabel tidak ditemukan. Cek Console (F12) untuk melihat isi 25 baris pertama file.', 'error');
        return;
      }

      const headers = matrix[headerRowIdx].map(normCell_);
      const iNop = headers.findIndex(h => h === 'NOP' || h.includes('NOP'));
      const iNama = headers.findIndex(h => h.includes('NAMA'));
      const iBayar = headers.findIndex(h => h === 'PEMBAYARAN' || h === 'NOMINAL_BAYAR' || (h.includes('PEMBAYARAN') && !h.includes('TGL') && !h.includes('TANGGAL')));
      const iTgl = headers.findIndex(h => (h.includes('TGL') || h.includes('TANGGAL')) && (h.includes('PEMBAYARAN') || h.includes('BAYAR')));

      const st = ensurePbbState_();
      const dbMap = {};
      (st.objek || []).forEach(o => { dbMap[formatNopDots_(o.NOP)] = o; });

      const parsed = [];
      for (let r = headerRowIdx + 1; r < matrix.length; r++) {
        const row = matrix[r] || [];
        const rawNop = row[iNop];
        if (!rawNop) continue;
        const nop = formatNopDots_(rawNop);
        if (!nop || nop.length < 15) continue;
        const nominal = iBayar >= 0 ? cleanRupiahNumber_(row[iBayar]) : 0;
        const tglBayar = iTgl >= 0 ? parseBapendaDateToDdMmYyyy_(row[iTgl]) : '';
        const dbObj = dbMap[nop] || {};

        parsed.push({
          NOP: nop,
          NAMA_WP: dbObj.NAMA_WP || (iNama >= 0 ? String(row[iNama] || '').trim() : '-'),
          PBB_TERHUTANG: Number(dbObj.PBB_TERHUTANG || 0) || 0,
          NOMINAL_BAYAR: nominal,
          STATUS_BAYAR: nominal > 0 ? 'LUNAS' : 'BELUM_LUNAS',
          TANGGAL_BAYAR: tglBayar,
          NAMA_PENARIK: dbObj.NAMA_PENARIK || '-'
        });
      }

      pbbUi.bayarImportRows = parsed;
      pbbUi.bayarImportFileName = file.name;
      notify_(`Berhasil membaca ${parsed.length} baris pembayaran dari "${file.name}".`, 'success');
      if (typeof renderApp === 'function') renderApp();
    } catch (err) {
      notify_(err.message || 'Gagal membaca file Excel pembayaran.', 'error');
    }
  };

  window.pbbSubmitImportBayar = async function () {
    const st = ensurePbbState_();
    if (!pbbUi.bayarImportRows.length) {
      notify_('Upload file Excel pembayaran terlebih dahulu.', 'warning');
      return;
    }
    try {
      const res = await pbbPostCloud('pbb_save_pembayaran_batch', {
        tahun_pajak: st.tahun,
        items: pbbUi.bayarImportRows
      });
      notify_(res.message || 'Import pembayaran berhasil disimpan.', 'success');
      pbbUi.bayarImportRows = [];
      pbbUi.bayarImportFileName = '';
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal memproses import pembayaran.', 'error');
    }
  };

  window.pbbSetBayarPageSize = function (sz) {
    pbbUi.bayarPageSize = Number(sz) || 25;
    pbbUi.bayarPage = 1;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbGoBayarPage = function (pg) {
    pbbUi.bayarPage = Math.max(1, Number(pg) || 1);
    if (typeof renderApp === 'function') renderApp();
  };

  function renderBayarTab_() {
    const canBayar = canAccessPbb_('bayar');
    if (!canBayar) {
      return `
        <div class="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-5 text-xs font-semibold">
          <i class="fa-solid fa-lock mr-1"></i> Akun Anda tidak memiliki izin untuk menginput pembayaran PBB.
        </div>
      `;
    }

    const st = ensurePbbState_();
    const scoped = getScopedObjek_();
    const mode = pbbUi.bayarMode || 'kolektif';
    if (!Array.isArray(pbbUi.bayarList)) pbbUi.bayarList = [];
    if (!Array.isArray(pbbUi.bayarImportRows)) pbbUi.bayarImportRows = [];
    const totalKolektif = pbbUi.bayarList.reduce((acc, it) => acc + (Number(it.NOMINAL_BAYAR) || 0), 0);

    // Filter riwayat pembayaran (hanya yang LUNAS / sudah terbayar)
    const bQuery = String(pbbUi.bayarSearch || '').trim().toLowerCase();
    const paidRows = scoped.filter(r => {
      const isPaid = String(r.STATUS_BAYAR || '').toUpperCase() === 'LUNAS' || (Number(r.NOMINAL_BAYAR || 0) > 0);
      if (!isPaid) return false;
      if (!bQuery) return true;
      return formatNopDots_(r.NOP).toLowerCase().includes(bQuery) ||
        String(r.NAMA_WP || '').toLowerCase().includes(bQuery) ||
        String(r.NAMA_PENARIK || '').toLowerCase().includes(bQuery);
    });

    if (!Number.isFinite(Number(pbbUi.bayarPage)) || Number(pbbUi.bayarPage) < 1) {
      pbbUi.bayarPage = 1;
    }
    const bPageSize = Number(pbbUi.bayarPageSize) || 25;
    const bTotalRows = paidRows.length;
    const bTotalPages = Math.max(1, Math.ceil(bTotalRows / bPageSize));
    if (pbbUi.bayarPage > bTotalPages) pbbUi.bayarPage = bTotalPages;
    const bStartIdx = (pbbUi.bayarPage - 1) * bPageSize;
    const bPageRows = paidRows.slice(bStartIdx, bStartIdx + bPageSize);


    let modeHtml = '';
    if (mode === 'kolektif') {
      modeHtml = `
        <div class="space-y-4 text-xs">
          <div class="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div class="relative flex-1 min-w-[240px]">
              <input id="pbbBayarCariNopInput" type="text" list="pbbBayarNopDatalist"
                value="${esc_(pbbUi.bayarCariNop)}"
                oninput="pbbFormatBayarNopInput(this)"
                placeholder="Ketik Blok/No. Urut atau pilih NOP..."
                class="w-full border border-slate-300 rounded-xl pl-3.5 pr-9 py-2 font-mono bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30" />
              <button type="button" onclick="pbbResetBayarNopInput()" title="Reset ke prefix desa"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
            <button type="button" onclick="pbbTambahNopKeDaftarBayar()"
              class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold">
              <i class="fa-solid fa-plus mr-1"></i> Pilih NOP
            </button>
          </div>

          <div class="overflow-x-auto border border-slate-200 rounded-xl">
            <table class="w-full text-xs text-left border-collapse">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th class="p-2.5">NOP</th>
                  <th class="p-2.5">Nama WP</th>
                  <th class="p-2.5 text-right">Tagihan</th>
                  <th class="p-2.5 text-right">Nominal Dibayar (Rp)</th>
                  <th class="p-2.5">Tanggal Bayar (dd-mm-yyyy)</th>
                  <th class="p-2.5">Penarik</th>
                  <th class="p-2.5 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody>
                ${pbbUi.bayarList.length ? pbbUi.bayarList.map((it, idx) => `
                  <tr class="border-b border-slate-100">
                    <td class="p-2.5 font-mono font-bold">${esc_(it.NOP)}</td>
                    <td class="p-2.5">${esc_(it.NAMA_WP)}</td>
                    <td class="p-2.5 text-right">${fmtRp_(it.PBB_TERHUTANG)}</td>
                    <td class="p-2.5 text-right">
                      <input type="number" min="0" value="${it.NOMINAL_BAYAR}"
                        onchange="pbbUpdateItemDaftarBayar(${idx}, 'NOMINAL_BAYAR', this.value)"
                        class="w-28 border border-slate-300 rounded-lg px-2 py-1 text-right font-bold" />
                    </td>
                    <td class="p-2.5">
                      <input type="text" value="${esc_(it.TANGGAL_BAYAR)}"
                        placeholder="dd-mm-yyyy"
                        onchange="pbbUpdateItemDaftarBayar(${idx}, 'TANGGAL_BAYAR', this.value)"
                        class="w-28 border border-slate-300 rounded-lg px-2 py-1 font-mono" />
                    </td>
                    <td class="p-2.5 text-slate-600">${esc_(it.NAMA_PENARIK)}</td>
                    <td class="p-2.5 text-center">
                      <button type="button" onclick="pbbHapusItemDaftarBayar(${idx})"
                        class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                    </td>
                  </tr>
                `).join('') : `
                  <tr><td colspan="7" class="p-6 text-center text-slate-400">Belum ada NOP dipilih. Cari dan klik <strong>Pilih NOP</strong> di atas.</td></tr>
                `}
              </tbody>
            </table>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div class="text-slate-700 font-semibold">
              Terpilih: <strong>${pbbUi.bayarList.length} NOP</strong> • Total: <strong class="text-emerald-700">${fmtRp_(totalKolektif)}</strong>
            </div>
            <button type="button" onclick="pbbSubmitDaftarBayar()"
              class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow">
              <i class="fa-solid fa-paper-plane mr-1"></i> Kirim Laporan Pembayaran
            </button>
          </div>
        </div>
      `;
    } else {
      const impCount = pbbUi.bayarImportRows.length;
      const impTotal = pbbUi.bayarImportRows.reduce((acc, r) => acc + (Number(r.NOMINAL_BAYAR) || 0), 0);
      modeHtml = `
        <div class="space-y-4 text-xs">
          <div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900">
            <div class="font-bold mb-1"><i class="fa-solid fa-file-excel mr-1"></i> Import Realisasi Pembayaran Excel (Format Bapenda)</div>
            File Excel ber-kop surat bisa langsung di-upload tanpa perlu dihapus kop-nya. Sistem otomatis mendeteksi header <strong>NOP</strong>, <strong>PEMBAYARAN</strong>, dan <strong>TGL PEMBAYARAN</strong> (format <code>dd-mm-yyyy</code>), sementara <strong>Nama Penarik</strong> tetap menggunakan data dari database.
          </div>

          <div>
            <label class="block font-bold text-slate-600 mb-1">Upload File Excel (.xlsx / .xls)</label>
            <input type="file" accept=".xlsx,.xls" onchange="pbbHandleImportBayarFile(this)"
              class="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white" />
            ${pbbUi.bayarImportFileName ? `<div class="text-[11px] font-semibold text-emerald-700 mt-1"><i class="fa-solid fa-file-excel mr-1"></i>File terpilih: ${esc_(pbbUi.bayarImportFileName)}</div>` : ''}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div class="text-slate-600">
              Terbaca: <strong class="text-emerald-700">${impCount} NOP</strong> • Total Pembayaran: <strong class="text-emerald-700">${fmtRp_(impTotal)}</strong>
            </div>
            <button type="button" onclick="pbbSubmitImportBayar()"
              class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow">
              <i class="fa-solid fa-file-import mr-1"></i> Proses Import Pembayaran
            </button>
          </div>
        </div>
      `;
    }

    return `
      <div class="space-y-4">
        <datalist id="pbbBayarNopDatalist">
          ${scoped.map(r => `<option value="${esc_(formatNopDots_(r.NOP))}">${esc_(r.NAMA_WP || '')}</option>`).join('')}
        </datalist>

        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Pembayaran PBB — Tahun ${esc_(st.tahun)}</h3>
              <p class="text-[11px] text-slate-500">Pilih metode <strong>Kolektif</strong> (pilih NOP) atau <strong>Import Excel</strong> (format Bapenda).</p>
            </div>
            <div class="flex gap-1.5">
              <button type="button" onclick="pbbSwitchBayarMode('kolektif')"
                class="px-3.5 py-1.5 rounded-xl text-xs font-bold ${mode === 'kolektif' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                <i class="fa-solid fa-list-check mr-1"></i> Kolektif
              </button>
              <button type="button" onclick="pbbSwitchBayarMode('import')"
                class="px-3.5 py-1.5 rounded-xl text-xs font-bold ${mode === 'import' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                <i class="fa-solid fa-file-excel mr-1"></i> Import Excel
              </button>
            </div>
          </div>

          ${modeHtml}
        </div>

        <!-- Riwayat Pembayaran -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div class="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Riwayat Pembayaran (NOP Sudah Terbayar)</h4>
            <input type="text" value="${esc_(pbbUi.bayarSearch)}"
              oninput="pbbUi.bayarSearch = this.value; pbbUi.bayarPage = 1; if (typeof renderApp === 'function') renderApp();"
              placeholder="Cari NOP / Nama WP / Penarik..."
              class="border border-slate-300 rounded-xl px-3 py-1.5 text-xs bg-white min-w-[220px]" />
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left border-collapse">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th class="p-3">NOP</th>
                  <th class="p-3">Nama WP</th>
                  <th class="p-3 text-right">Tagihan</th>
                  <th class="p-3 text-right">Tagihan Terbayar</th>
                  <th class="p-3">Tanggal Bayar</th>
                  <th class="p-3">Nama Penarik</th>
                </tr>
              </thead>
              <tbody>
                ${bPageRows.length ? bPageRows.map(r => `
                  <tr class="border-b border-slate-100 hover:bg-slate-50">
                    <td class="p-3 font-mono font-bold text-slate-900">${esc_(formatNopDots_(r.NOP))}</td>
                    <td class="p-3">${esc_(r.NAMA_WP || '-')}</td>
                    <td class="p-3 text-right">${fmtRp_(r.PBB_TERHUTANG)}</td>
                    <td class="p-3 text-right font-bold text-emerald-700">${fmtRp_(r.NOMINAL_BAYAR)}</td>
                    <td class="p-3 whitespace-nowrap">${esc_(fmtDateId_(r.TANGGAL_BAYAR))}</td>
                    <td class="p-3">${esc_(r.NAMA_PENARIK || '-')}</td>
                  </tr>
                `).join('') : `
                  <tr><td colspan="6" class="p-6 text-center text-slate-400">Belum ada data NOP yang terbayar pada tahun ${esc_(st.tahun)}.</td></tr>
                `}
              </tbody>
            </table>
          </div>

          <div class="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 text-slate-600">
              <span>Tampilkan</span>
              <select onchange="pbbSetBayarPageSize(this.value)" class="border border-slate-300 rounded-lg px-2 py-1 bg-white font-bold">
                ${[25, 50, 100].map(sz => `<option value="${sz}" ${bPageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
              </select>
              <span>per halaman • <strong>${bTotalRows ? bStartIdx + 1 : 0}–${Math.min(bStartIdx + bPageSize, bTotalRows)}</strong> dari <strong>${bTotalRows}</strong> data</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="pbbGoBayarPage(${pbbUi.bayarPage - 1})" ${pbbUi.bayarPage <= 1 ? 'disabled' : ''}
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">
                <i class="fa-solid fa-chevron-left mr-1"></i>Sebelumnya
              </button>
              <span class="px-2.5 font-bold text-slate-700">Hal ${pbbUi.bayarPage} / ${bTotalPages}</span>
              <button type="button" onclick="pbbGoBayarPage(${pbbUi.bayarPage + 1})" ${pbbUi.bayarPage >= bTotalPages ? 'disabled' : ''}
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">
                Berikutnya<i class="fa-solid fa-chevron-right ml-1"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  
  // =========================================================================
  // SUB MENU 4: REKAP & CETAK REALISASI PER PENARIK (FORMAT LAPORAN DESA)
  // =========================================================================
  const PBB_REKAP_ASET_KEY = 'SIMDESA_PBB_REKAP_ASET_V1';

  function loadRekapAset_() {
    const def = {
      ttdKades: { src: '', w: 120, x: 0, y: 0 },
      stempel: { src: '', w: 100, x: -45, y: -10 },
      ttdKoord: { src: '', w: 120, x: 0, y: 0 }
    };
    try {
      const raw = localStorage.getItem(PBB_REKAP_ASET_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        ttdKades: Object.assign({}, def.ttdKades, p.ttdKades || {}),
        stempel: Object.assign({}, def.stempel, p.stempel || {}),
        ttdKoord: Object.assign({}, def.ttdKoord, p.ttdKoord || {})
      };
    } catch (e) {
      return def;
    }
  }

  function saveRekapAset_(aset) {
    try {
      localStorage.setItem(PBB_REKAP_ASET_KEY, JSON.stringify(aset));
    } catch (e) {
      notify_('Gagal menyimpan gambar ke memori browser (ukuran file terlalu besar).', 'warning');
    }
  }

  function parseAnyDateToIso_(raw) {
    if (!raw) return '';
    const s = String(raw).trim();
    const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (mIso) return mIso[1] + '-' + mIso[2] + '-' + mIso[3];
    const mId = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
    if (mId) {
      return mId[3] + '-' + String(mId[2]).padStart(2, '0') + '-' + String(mId[1]).padStart(2, '0');
    }
    return '';
  }

  function formatIsoToIndo_(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return iso || '';
    const bulanId = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    return parseInt(m[3], 10) + ' ' + bulanId[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }

  function getRekapUi_() {
    if (!pbbUi.rekapMode) pbbUi.rekapMode = 'penarik';
    if (!pbbUi.rekapTglIso) {
      pbbUi.rekapTglIso = new Date().toISOString().slice(0, 10);
    }
    pbbUi.rekapTgl = formatIsoToIndo_(pbbUi.rekapTglIso);
    if (!Array.isArray(pbbUi.rekapJudulLines) || pbbUi.rekapJudulLines.length === 0) {
      pbbUi.rekapJudulLines = ['LAPORAN PBB', 'DESA BENDO KEC. PARE KAB. KEDIRI'];
    }
    if (!pbbUi.rekapAset) pbbUi.rekapAset = loadRekapAset_();
    if (pbbUi.rekapFilterPenarik === undefined) pbbUi.rekapFilterPenarik = '';
    if (pbbUi.rekapFilterBlok === undefined) pbbUi.rekapFilterBlok = '';
    if (pbbUi.rekapJabatanKades === undefined) pbbUi.rekapJabatanKades = 'Plt. Kepala Desa Bendo';
    if (pbbUi.rekapNamaKades === undefined) pbbUi.rekapNamaKades = 'YUNIAR MAHMUDAH';
    if (pbbUi.rekapNamaKoordinator === undefined) pbbUi.rekapNamaKoordinator = 'YOGI TRIANTORO';
    return pbbUi;
  }

  function buildRekapData_() {
    const ui = getRekapUi_();
    const st = ensurePbbState_();
    const cutoffIso = String(ui.rekapTglIso || '').trim();
    const aktif = (st.objek || []).filter(o => String(o.STATUS_OBJEK || 'AKTIF').toUpperCase() === 'AKTIF');
    const map = {};

    aktif.forEach(o => {
      const penarik = String(o.NAMA_PENARIK || 'Belum Ditentukan').trim() || 'Belum Ditentukan';
      if (!map[penarik]) {
        map[penarik] = { penarik: penarik, totalNop: 0, lunasNop: 0, sisaNop: 0, target: 0, realisasi: 0, sisaBaku: 0 };
      }
      const tagihan = Number(o.PBB_TERHUTANG || 0) || 0;
      const tglBayarIso = parseAnyDateToIso_(o.TANGGAL_BAYAR);
      const statusLunas = String(o.STATUS_BAYAR || '').toUpperCase() === 'LUNAS';
      // Filter otomatis: hanya hitung lunas jika TANGGAL_BAYAR <= tanggal laporan yang dipilih
      const isLunas = statusLunas && (!cutoffIso || !tglBayarIso || tglBayarIso <= cutoffIso);
      const nomBayar = isLunas ? (Number(o.NOMINAL_BAYAR || tagihan) || 0) : 0;

      map[penarik].totalNop++;
      map[penarik].target += tagihan;
      if (isLunas) {
        map[penarik].lunasNop++;
        map[penarik].realisasi += nomBayar;
      } else {
        map[penarik].sisaNop++;
      }
    });

    const list = Object.values(map).map(r => {
      r.sisaBaku = Math.max(0, r.target - r.realisasi);
      r.persen = r.target > 0 ? (r.realisasi / r.target) * 100 : 0;
      return r;
    }).sort((a, b) => a.penarik.localeCompare(b.penarik));

    const total = list.reduce((acc, r) => ({
      totalNop: acc.totalNop + r.totalNop,
      lunasNop: acc.lunasNop + r.lunasNop,
      sisaNop: acc.sisaNop + r.sisaNop,
      target: acc.target + r.target,
      realisasi: acc.realisasi + r.realisasi,
      sisaBaku: acc.sisaBaku + r.sisaBaku
    }), { totalNop: 0, lunasNop: 0, sisaNop: 0, target: 0, realisasi: 0, sisaBaku: 0 });
    total.persen = total.target > 0 ? (total.realisasi / total.target) * 100 : 0;

    return { list, total, aktif };
  }

  function fmtNumId_(n) {
    return (Number(n) || 0).toLocaleString('id-ID');
  }

  function fmtPctId_(n) {
    return (Number(n) || 0).toFixed(2).replace('.', ',') + '%';
  }

  function renderTtdBlockHtml_(ui) {
    const a = ui.rekapAset || loadRekapAset_();
    const imgStyle = (cfg, z) =>
      'position:absolute;left:50%;bottom:0;width:' + (Number(cfg.w) || 100) + 'px;max-width:none;' +
      'transform:translate(calc(-50% + ' + (Number(cfg.x) || 0) + 'px),' + (Number(cfg.y) || 0) + 'px);' +
      'pointer-events:none;z-index:' + z + ';';

    const kadesImgs =
      (a.ttdKades && a.ttdKades.src ? '<img src="' + a.ttdKades.src + '" style="' + imgStyle(a.ttdKades, 1) + '" />' : '') +
      (a.stempel && a.stempel.src ? '<img src="' + a.stempel.src + '" style="' + imgStyle(a.stempel, 2) + ';opacity:0.88;" />' : '');
    const koordImgs =
      (a.ttdKoord && a.ttdKoord.src ? '<img src="' + a.ttdKoord.src + '" style="' + imgStyle(a.ttdKoord, 1) + '" />' : '');

    return (
      '<table style="width:100%;margin-top:24px;font-size:12px;font-family:Arial,sans-serif;border:none;">' +
        '<tr>' +
          '<td style="width:50%;text-align:center;vertical-align:top;border:none;">' +
            '<div>Mengetahui :</div>' +
            '<div>' + esc_(ui.rekapJabatanKades) + '</div>' +
            '<div style="position:relative;height:78px;margin:4px auto;">' + kadesImgs + '</div>' +
            '<div style="font-weight:bold;text-decoration:underline;position:relative;z-index:3;">' + esc_(ui.rekapNamaKades) + '</div>' +
          '</td>' +
          '<td style="width:50%;text-align:center;vertical-align:top;border:none;">' +
            '<div>Bendo, ' + esc_(ui.rekapTgl) + '</div>' +
            '<div>Koordinator</div>' +
            '<div style="position:relative;height:78px;margin:4px auto;">' + koordImgs + '</div>' +
            '<div style="font-weight:bold;text-decoration:underline;position:relative;z-index:3;">' + esc_(ui.rekapNamaKoordinator) + '</div>' +
          '</td>' +
        '</tr>' +
      '</table>'
    );
  }

  window.pbbSwitchRekapMode = function (mode) {
    getRekapUi_().rekapMode = mode;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbUpdateRekapField = function (key, val, rerender) {
    getRekapUi_()[key] = val;
    if (rerender && typeof renderApp === 'function') renderApp();
  };

  window.pbbUpdateJudulLine = function (idx, val) {
    const ui = getRekapUi_();
    ui.rekapJudulLines[idx] = val;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbAddJudulLine = function () {
    const ui = getRekapUi_();
    ui.rekapJudulLines.push('');
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbRemoveJudulLine = function (idx) {
    const ui = getRekapUi_();
    if (ui.rekapJudulLines.length > 1) {
      ui.rekapJudulLines.splice(idx, 1);
      if (typeof renderApp === 'function') renderApp();
    }
  };

  window.pbbUploadRekapAset = function (slot, input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const ui = getRekapUi_();
      ui.rekapAset[slot].src = ev.target.result;
      saveRekapAset_(ui.rekapAset);
      if (typeof renderApp === 'function') renderApp();
    };
    reader.readAsDataURL(file);
  };

  window.pbbClearRekapAset = function (slot) {
    const ui = getRekapUi_();
    ui.rekapAset[slot].src = '';
    saveRekapAset_(ui.rekapAset);
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbAdjustRekapAset = function (slot, prop, val) {
    const ui = getRekapUi_();
    ui.rekapAset[slot][prop] = Number(val) || 0;
    saveRekapAset_(ui.rekapAset);
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbCetakLaporanRekap = function () {
    const ui = getRekapUi_();
    const st = ensurePbbState_();
    const { list, total, aktif } = buildRekapData_();
    const isTunggakan = ui.rekapMode === 'tunggakan';
    const judulHtml = ui.rekapJudulLines.filter(l => String(l).trim() !== '').map((l, idx) =>
      '<div style="font-size:' + (idx === 0 ? '16px' : '14px') + ';">' + esc_(l) + '</div>'
    ).join('');

    let contentHtml = '';
    if (!isTunggakan) {
      const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
        .map(n => '<th style="border:1px solid #000;padding:2px;text-align:center;font-weight:normal;">' + n + '</th>')
        .join('');
      const bodyRows = list.map((r, i) => (
        '<tr>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:center;">' + (i + 1) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;font-weight:bold;">' + esc_(r.penarik) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;">' + fmtNumId_(r.totalNop) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;">' + fmtNumId_(r.target) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;">' + fmtNumId_(r.lunasNop) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;">' + (r.sisaNop > 0 ? fmtNumId_(r.sisaNop) : '-') + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;">' + fmtNumId_(r.realisasi) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;">' + (r.sisaBaku > 0 ? fmtNumId_(r.sisaBaku) : '-') + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;text-align:right;font-weight:bold;">' + fmtPctId_(r.persen) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 6px;"></td>' +
        '</tr>'
      )).join('');

      contentHtml =
        '<div style="text-align:center;font-weight:bold;line-height:1.4;margin-bottom:14px;">' +
          judulHtml +
          '<div style="font-size:13px;margin-top:2px;">PER TANGGAL : &nbsp;&nbsp; ' + esc_(ui.rekapTgl) + '</div>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:Arial,sans-serif;">' +
          '<thead>' +
            '<tr>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;">NO</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;">NAMA PEMUNGUT</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;">JUMLAH<br>SPPT</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;">JUMLAH BAKU</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;">&Sigma;SPPT<br>terbayar</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;background:#ffff00;">SISA SPPT</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;background:#ffff00;">JUMLAH MASUK<br>s/d MINGGU INI</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;background:#f8cbad;">SISA BAKU s/d<br>MINGGU INI</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;background:#d9d9d9;">%</th>' +
              '<th style="border:1px solid #000;padding:6px;text-align:center;">KETERANGAN</th>' +
            '</tr>' +
            '<tr style="font-size:10px;background:#fff;">' + nums + '</tr>' +
          '</thead>' +
          '<tbody>' + bodyRows +
            '<tr style="font-weight:bold;background:#f8fafc;">' +
              '<td colspan="2" style="border:1px solid #000;padding:6px;text-align:left;">JUMLAH</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtNumId_(total.totalNop) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtNumId_(total.target) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtNumId_(total.lunasNop) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtNumId_(total.sisaNop) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtNumId_(total.realisasi) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtNumId_(total.sisaBaku) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;text-align:right;">' + fmtPctId_(total.persen) + '</td>' +
              '<td style="border:1px solid #000;padding:6px;"></td>' +
            '</tr>' +
          '</tbody>' +
        '</table>';
    } else {
      const fPen = String(ui.rekapFilterPenarik || '').trim().toLowerCase();
      const fBlok = String(ui.rekapFilterBlok || '').trim();
      const cutoffIso = String(ui.rekapTglIso || '').trim();
      const tunggakan = aktif.filter(o => {
        const tglIso = parseAnyDateToIso_(o.TANGGAL_BAYAR);
        const lunasSampaiTgl = String(o.STATUS_BAYAR || '').toUpperCase() === 'LUNAS' && (!cutoffIso || !tglIso || tglIso <= cutoffIso);
        if (lunasSampaiTgl) return false;
        if (fPen && String(o.NAMA_PENARIK || '').trim().toLowerCase() !== fPen) return false;
        if (fBlok && getBlokFromNop_(o.NOP) !== fBlok) return false;
        return true;
      });
      const totTunggak = tunggakan.reduce((s, r) => s + (Number(r.PBB_TERHUTANG || 0) || 0), 0);
      const tRows = tunggakan.map((r, i) => (
        '<tr>' +
          '<td style="border:1px solid #000;padding:4px 5px;text-align:center;">' + (i + 1) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 5px;font-family:monospace;">' + esc_(formatNopDots_(r.NOP)) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 5px;">' + esc_(r.NAMA_WP || '-') + '</td>' +
          '<td style="border:1px solid #000;padding:4px 5px;">' + esc_(r.ALAMAT_OP || '-') + '</td>' +
          '<td style="border:1px solid #000;padding:4px 5px;text-align:right;">' + fmtNumId_(r.PBB_TERHUTANG) + '</td>' +
          '<td style="border:1px solid #000;padding:4px 5px;">' + esc_(r.NAMA_PENARIK || '-') + '</td>' +
        '</tr>'
      )).join('');

      contentHtml =
        '<div style="text-align:center;font-weight:bold;line-height:1.4;margin-bottom:14px;">' +
          '<div style="font-size:15px;">DAFTAR TUNGGAKAN PBB (BELUM LUNAS) — TAHUN ' + esc_(st.tahun) + '</div>' +
          judulHtml +
          '<div style="font-size:12px;font-weight:normal;">Per Tanggal: ' + esc_(ui.rekapTgl) +
            (ui.rekapFilterPenarik ? ' &bull; Penarik: ' + esc_(ui.rekapFilterPenarik) : '') +
            (fBlok ? ' &bull; Blok: ' + esc_(fBlok) : '') + '</div>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:Arial,sans-serif;">' +
          '<thead><tr style="background:#f1f5f9;">' +
            '<th style="border:1px solid #000;padding:5px;text-align:center;">NO</th>' +
            '<th style="border:1px solid #000;padding:5px;text-align:left;">NOP</th>' +
            '<th style="border:1px solid #000;padding:5px;text-align:left;">NAMA WP</th>' +
            '<th style="border:1px solid #000;padding:5px;text-align:left;">ALAMAT OP</th>' +
            '<th style="border:1px solid #000;padding:5px;text-align:right;">TAGIHAN (Rp)</th>' +
            '<th style="border:1px solid #000;padding:5px;text-align:left;">PENARIK</th>' +
          '</tr></thead>' +
          '<tbody>' + tRows +
            '<tr style="font-weight:bold;background:#f8fafc;">' +
              '<td colspan="4" style="border:1px solid #000;padding:5px;text-align:right;">TOTAL (' + tunggakan.length + ' NOP)</td>' +
              '<td style="border:1px solid #000;padding:5px;text-align:right;">' + fmtNumId_(totTunggak) + '</td>' +
              '<td style="border:1px solid #000;padding:5px;"></td>' +
            '</tr>' +
          '</tbody>' +
        '</table>';
    }

    const win = window.open('', '_blank', 'width=1024,height=720');
    if (!win) {
      notify_('Popup diblokir browser. Izinkan popup untuk mencetak laporan.', 'warning');
      return;
    }
    const docHtml =
      '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
      '<title>Laporan PBB - Tahun ' + esc_(st.tahun) + '</title>' +
      '<style>@page{size:A4 landscape;margin:12mm;}body{font-family:Arial,sans-serif;color:#000;margin:0;padding:10px;}@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}}</style>' +
      '</head><body onload="window.print();">' + contentHtml + renderTtdBlockHtml_(ui) + '</body></html>';
    win.document.open();
    win.document.write(docHtml);
    win.document.close();
  };

  window.pbbExportRekapExcel = async function () {
    try {
      await loadXlsxAssets_();
      const ui = getRekapUi_();
      const st = ensurePbbState_();
      const { list, total, aktif } = buildRekapData_();
      const cutoffIso = String(ui.rekapTglIso || '').trim();

      let rows = [];
      let fileName = 'REKAP_PBB_BENDO_' + st.tahun + '.xlsx';

      if (ui.rekapMode === 'tunggakan') {
        const fPen = String(ui.rekapFilterPenarik || '').trim().toLowerCase();
        const fBlok = String(ui.rekapFilterBlok || '').trim();
        const tunggakan = aktif.filter(o => {
          const tglIso = parseAnyDateToIso_(o.TANGGAL_BAYAR);
          const lunasSampaiTgl = String(o.STATUS_BAYAR || '').toUpperCase() === 'LUNAS' && (!cutoffIso || !tglIso || tglIso <= cutoffIso);
          if (lunasSampaiTgl) return false;
          if (fPen && String(o.NAMA_PENARIK || '').trim().toLowerCase() !== fPen) return false;
          if (fBlok && getBlokFromNop_(o.NOP) !== fBlok) return false;
          return true;
        });
        rows = tunggakan.map((r, i) => ({
          NO: i + 1,
          NOP: formatNopDots_(r.NOP),
          NAMA_WP: r.NAMA_WP || '',
          ALAMAT_OP: r.ALAMAT_OP || '',
          TAGIHAN: Number(r.PBB_TERHUTANG || 0) || 0,
          NAMA_PENARIK: r.NAMA_PENARIK || ''
        }));
        fileName = 'TUNGGAKAN_PBB_BENDO_' + st.tahun + '.xlsx';
      } else {
        rows = list.map((r, i) => ({
          NO: i + 1,
          NAMA_PEMUNGUT: r.penarik,
          JUMLAH_SPPT: r.totalNop,
          JUMLAH_BAKU: r.target,
          SPPT_TERBAYAR: r.lunasNop,
          SISA_SPPT: r.sisaNop,
          JUMLAH_MASUK: r.realisasi,
          SISA_BAKU: r.sisaBaku,
          PERSEN: fmtPctId_(r.persen),
          KETERANGAN: ''
        }));
        rows.push({
          NO: '',
          NAMA_PEMUNGUT: 'JUMLAH',
          JUMLAH_SPPT: total.totalNop,
          JUMLAH_BAKU: total.target,
          SPPT_TERBAYAR: total.lunasNop,
          SISA_SPPT: total.sisaNop,
          JUMLAH_MASUK: total.realisasi,
          SISA_BAKU: total.sisaBaku,
          PERSEN: fmtPctId_(total.persen),
          KETERANGAN: ''
        });
      }

      const ws = window.XLSX.utils.json_to_sheet(rows);
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, ws, ui.rekapMode === 'tunggakan' ? 'Tunggakan' : 'Rekap PBB');
      window.XLSX.writeFile(wb, fileName);
      notify_('Berhasil export "' + fileName + '".', 'success');
    } catch (err) {
      notify_(err.message || 'Gagal export Excel.', 'error');
    }
  };

  function renderRekapTab_() {
    const canRekap = canAccessPbb_('lihatRekap');
    if (!canRekap) {
      return '<div class="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-5 text-xs font-semibold"><i class="fa-solid fa-lock mr-1"></i> Akun Anda tidak memiliki izin melihat rekap & cetak PBB.</div>';
    }

    const ui = getRekapUi_();
    const st = ensurePbbState_();
    const { list, total, aktif } = buildRekapData_();
    const isTunggakan = ui.rekapMode === 'tunggakan';
    const cutoffIso = String(ui.rekapTglIso || '').trim();

    const penarikSet = new Set();
    const blokSet = new Set();
    aktif.forEach(o => {
      const p = String(o.NAMA_PENARIK || '').trim();
      if (p) penarikSet.add(p);
      const b = getBlokFromNop_(o.NOP);
      if (b) blokSet.add(b);
    });
    const penarikList = [...penarikSet].sort();
    const blokList = [...blokSet].sort();

    const judulEditorHtml = ui.rekapJudulLines.map((line, idx) => (
      '<div class="flex items-center gap-1.5">' +
        '<input type="text" value="' + esc_(line) + '" onchange="pbbUpdateJudulLine(' + idx + ', this.value)" placeholder="Baris judul ' + (idx + 1) + '" class="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs font-semibold" />' +
        (ui.rekapJudulLines.length > 1 ? '<button type="button" onclick="pbbRemoveJudulLine(' + idx + ')" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold"><i class="fa-solid fa-xmark"></i></button>' : '') +
      '</div>'
    )).join('');

    const judulPreviewHtml = ui.rekapJudulLines.filter(l => String(l).trim() !== '').map((l, idx) =>
      '<div class="' + (idx === 0 ? 'text-base' : 'text-sm') + '">' + esc_(l) + '</div>'
    ).join('');

    const asetControl = (slot, label) => {
      const cfg = ui.rekapAset[slot] || { src: '', w: 100, x: 0, y: 0 };
      return (
        '<div class="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="font-bold text-slate-700">' + label + '</span>' +
            (cfg.src ? '<button type="button" onclick="pbbClearRekapAset(\'' + slot + '\')" class="text-[11px] font-bold text-rose-600 hover:underline">Hapus</button>' : '') +
          '</div>' +
          '<input type="file" accept="image/*" onchange="pbbUploadRekapAset(\'' + slot + '\', this)" class="w-full text-[11px]" />' +
          (cfg.src ? (
            '<div class="space-y-1 text-[10px] text-slate-600 pt-1">' +
              '<label class="flex items-center gap-2"><span class="w-12">Ukuran</span><input type="range" min="40" max="220" value="' + cfg.w + '" oninput="pbbAdjustRekapAset(\'' + slot + '\', \'w\', this.value)" class="flex-1" /><span class="w-9 text-right">' + cfg.w + 'px</span></label>' +
              '<label class="flex items-center gap-2"><span class="w-12">Kiri/Knn</span><input type="range" min="-100" max="100" value="' + cfg.x + '" oninput="pbbAdjustRekapAset(\'' + slot + '\', \'x\', this.value)" class="flex-1" /><span class="w-9 text-right">' + cfg.x + 'px</span></label>' +
              '<label class="flex items-center gap-2"><span class="w-12">Atas/Bwh</span><input type="range" min="-60" max="60" value="' + cfg.y + '" oninput="pbbAdjustRekapAset(\'' + slot + '\', \'y\', this.value)" class="flex-1" /><span class="w-9 text-right">' + cfg.y + 'px</span></label>' +
            '</div>'
          ) : '') +
        '</div>'
      );
    };

    let bodyHtml = '';
    if (!isTunggakan) {
      const numHeaders = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
        .map(n => '<th class="border border-slate-400 py-0.5 font-normal">' + n + '</th>')
        .join('');
      const rekapRowsHtml = list.length ? list.map((r, i) => (
        '<tr class="hover:bg-slate-50">' +
          '<td class="border border-slate-300 p-2 text-center">' + (i + 1) + '</td>' +
          '<td class="border border-slate-300 p-2 font-bold text-slate-900">' + esc_(r.penarik) + '</td>' +
          '<td class="border border-slate-300 p-2 text-right">' + fmtNumId_(r.totalNop) + '</td>' +
          '<td class="border border-slate-300 p-2 text-right">' + fmtNumId_(r.target) + '</td>' +
          '<td class="border border-slate-300 p-2 text-right">' + fmtNumId_(r.lunasNop) + '</td>' +
          '<td class="border border-slate-300 p-2 text-right">' + (r.sisaNop > 0 ? fmtNumId_(r.sisaNop) : '-') + '</td>' +
          '<td class="border border-slate-300 p-2 text-right font-semibold text-emerald-700">' + fmtNumId_(r.realisasi) + '</td>' +
          '<td class="border border-slate-300 p-2 text-right text-rose-700">' + (r.sisaBaku > 0 ? fmtNumId_(r.sisaBaku) : '-') + '</td>' +
          '<td class="border border-slate-300 p-2 text-right font-bold text-sky-700">' + fmtPctId_(r.persen) + '</td>' +
          '<td class="border border-slate-300 p-2"></td>' +
        '</tr>'
      )).join('') : '<tr><td colspan="10" class="p-6 text-center text-slate-400 border border-slate-300">Belum ada data rekap.</td></tr>';

      bodyHtml =
        '<div class="overflow-x-auto">' +
          '<div class="text-center font-extrabold text-slate-900 py-3">' +
            judulPreviewHtml +
            '<div class="text-xs font-semibold text-slate-600 mt-0.5">PER TANGGAL : ' + esc_(ui.rekapTgl) + '</div>' +
          '</div>' +
          '<table class="w-full text-xs text-left border-collapse border border-slate-400">' +
            '<thead>' +
              '<tr class="text-slate-900 font-bold text-center">' +
                '<th class="border border-slate-400 p-2">NO</th>' +
                '<th class="border border-slate-400 p-2">NAMA PEMUNGUT</th>' +
                '<th class="border border-slate-400 p-2">JUMLAH<br>SPPT</th>' +
                '<th class="border border-slate-400 p-2">JUMLAH BAKU</th>' +
                '<th class="border border-slate-400 p-2">&Sigma;SPPT<br>terbayar</th>' +
                '<th class="border border-slate-400 p-2 bg-yellow-300">SISA SPPT</th>' +
                '<th class="border border-slate-400 p-2 bg-yellow-300">JUMLAH MASUK<br>s/d MINGGU INI</th>' +
                '<th class="border border-slate-400 p-2 bg-orange-200">SISA BAKU s/d<br>MINGGU INI</th>' +
                '<th class="border border-slate-400 p-2 bg-slate-200">%</th>' +
                '<th class="border border-slate-400 p-2">KETERANGAN</th>' +
              '</tr>' +
              '<tr class="text-[10px] text-center text-slate-500 bg-white">' + numHeaders + '</tr>' +
            '</thead>' +
            '<tbody>' + rekapRowsHtml +
              '<tr class="font-extrabold bg-slate-100 text-slate-900">' +
                '<td colspan="2" class="border border-slate-400 p-2">JUMLAH</td>' +
                '<td class="border border-slate-400 p-2 text-right">' + fmtNumId_(total.totalNop) + '</td>' +
                '<td class="border border-slate-400 p-2 text-right">' + fmtNumId_(total.target) + '</td>' +
                '<td class="border border-slate-400 p-2 text-right">' + fmtNumId_(total.lunasNop) + '</td>' +
                '<td class="border border-slate-400 p-2 text-right">' + fmtNumId_(total.sisaNop) + '</td>' +
                '<td class="border border-slate-400 p-2 text-right text-emerald-800">' + fmtNumId_(total.realisasi) + '</td>' +
                '<td class="border border-slate-400 p-2 text-right text-rose-800">' + fmtNumId_(total.sisaBaku) + '</td>' +
                '<td class="border border-slate-400 p-2 text-right">' + fmtPctId_(total.persen) + '</td>' +
                '<td class="border border-slate-400 p-2"></td>' +
              '</tr>' +
            '</tbody>' +
          '</table>' +
          '<div class="mt-2 p-4 rounded-xl border border-dashed border-slate-300 bg-white">' + renderTtdBlockHtml_(ui) + '</div>' +
        '</div>';
    } else {
      const fPen = String(ui.rekapFilterPenarik || '').trim().toLowerCase();
      const fBlok = String(ui.rekapFilterBlok || '').trim();
      const tunggakan = aktif.filter(o => {
        const tglIso = parseAnyDateToIso_(o.TANGGAL_BAYAR);
        const lunasSampaiTgl = String(o.STATUS_BAYAR || '').toUpperCase() === 'LUNAS' && (!cutoffIso || !tglIso || tglIso <= cutoffIso);
        if (lunasSampaiTgl) return false;
        if (fPen && String(o.NAMA_PENARIK || '').trim().toLowerCase() !== fPen) return false;
        if (fBlok && getBlokFromNop_(o.NOP) !== fBlok) return false;
        return true;
      });
      const totTunggak = tunggakan.reduce((s, r) => s + (Number(r.PBB_TERHUTANG || 0) || 0), 0);
      const penOpts = penarikList.map(p => '<option value="' + esc_(p) + '" ' + (ui.rekapFilterPenarik === p ? 'selected' : '') + '>' + esc_(p) + '</option>').join('');
      const blokOpts = blokList.map(b => '<option value="' + esc_(b) + '" ' + (ui.rekapFilterBlok === b ? 'selected' : '') + '>Blok ' + esc_(b) + '</option>').join('');
      const tRowsHtml = tunggakan.length ? tunggakan.map((r, i) => (
        '<tr class="border-b border-slate-100 hover:bg-slate-50">' +
          '<td class="p-3 text-center">' + (i + 1) + '</td>' +
          '<td class="p-3 font-mono font-bold text-slate-900">' + esc_(formatNopDots_(r.NOP)) + '</td>' +
          '<td class="p-3 font-semibold">' + esc_(r.NAMA_WP || '-') + '</td>' +
          '<td class="p-3 text-slate-600">' + esc_(r.ALAMAT_OP || '-') + '</td>' +
          '<td class="p-3 text-right font-bold text-rose-700 whitespace-nowrap">' + fmtRp_(r.PBB_TERHUTANG) + '</td>' +
          '<td class="p-3">' + esc_(r.NAMA_PENARIK || '-') + '</td>' +
        '</tr>'
      )).join('') : '<tr><td colspan="6" class="p-8 text-center text-emerald-600 font-bold">Luar biasa! Tidak ada tunggakan untuk filter ini.</td></tr>';

      bodyHtml =
        '<div class="space-y-3">' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<select onchange="pbbUpdateRekapField(\'rekapFilterPenarik\', this.value, true)" class="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white font-semibold">' +
              '<option value="">Semua Penarik</option>' + penOpts +
            '</select>' +
            '<select onchange="pbbUpdateRekapField(\'rekapFilterBlok\', this.value, true)" class="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white font-semibold">' +
              '<option value="">Semua Blok</option>' + blokOpts +
            '</select>' +
            '<div class="text-xs text-slate-600 ml-auto">Total Tunggakan s/d ' + esc_(ui.rekapTgl) + ': <strong class="text-rose-700">' + tunggakan.length + ' NOP</strong> &bull; <strong>' + fmtRp_(totTunggak) + '</strong></div>' +
          '</div>' +
          '<div class="overflow-x-auto border border-slate-200 rounded-xl">' +
            '<table class="w-full text-xs text-left border-collapse">' +
              '<thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">' +
                '<tr><th class="p-3 text-center">No</th><th class="p-3">NOP</th><th class="p-3">Nama WP</th><th class="p-3">Alamat OP</th><th class="p-3 text-right">Tagihan</th><th class="p-3">Nama Penarik</th></tr>' +
              '</thead>' +
              '<tbody>' + tRowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    }

    return (
      '<div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">' +
        '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">' +
          '<div>' +
            '<h3 class="text-sm font-extrabold text-slate-900">Rekap &amp; Cetak Laporan PBB &mdash; Tahun ' + esc_(st.tahun) + '</h3>' +
            '<p class="text-[11px] text-slate-500">Data otomatis menyesuaikan tanggal laporan yang dipilih.</p>' +
          '</div>' +
          '<div class="flex flex-wrap gap-1.5">' +
            '<button type="button" onclick="pbbSwitchRekapMode(\'penarik\')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold ' + (!isTunggakan ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200') + '"><i class="fa-solid fa-table mr-1"></i> Rekap per Penarik</button>' +
            '<button type="button" onclick="pbbSwitchRekapMode(\'tunggakan\')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold ' + (isTunggakan ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200') + '"><i class="fa-solid fa-file-invoice mr-1"></i> Daftar Tunggakan</button>' +
            '<button type="button" onclick="pbbExportRekapExcel()" class="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"><i class="fa-solid fa-file-excel mr-1"></i> Export Excel</button>' +
            '<button type="button" onclick="pbbCetakLaporanRekap()" class="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold"><i class="fa-solid fa-print mr-1"></i> Cetak Laporan</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">' +
          '<div><label class="block font-bold text-slate-600 mb-1">Tanggal Laporan (Filter Data)</label><input type="date" value="' + esc_(ui.rekapTglIso) + '" onchange="pbbUpdateRekapField(\'rekapTglIso\', this.value, true)" class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold" /></div>' +
          '<div><label class="block font-bold text-slate-600 mb-1">Jabatan Mengetahui</label><input type="text" value="' + esc_(ui.rekapJabatanKades) + '" onchange="pbbUpdateRekapField(\'rekapJabatanKades\', this.value, true)" class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" /></div>' +
          '<div><label class="block font-bold text-slate-600 mb-1">Nama Kades / Plt.</label><input type="text" value="' + esc_(ui.rekapNamaKades) + '" onchange="pbbUpdateRekapField(\'rekapNamaKades\', this.value, true)" class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" /></div>' +
          '<div><label class="block font-bold text-slate-600 mb-1">Nama Koordinator</label><input type="text" value="' + esc_(ui.rekapNamaKoordinator) + '" onchange="pbbUpdateRekapField(\'rekapNamaKoordinator\', this.value, true)" class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white" /></div>' +
        '</div>' +
        '<div class="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 text-xs">' +
          '<div class="flex items-center justify-between"><span class="font-bold text-slate-700">Judul Laporan (Bisa Edit &amp; Tambah Baris)</span><button type="button" onclick="pbbAddJudulLine()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"><i class="fa-solid fa-plus mr-1"></i>Tambah Baris</button></div>' +
          judulEditorHtml +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">' +
          asetControl('ttdKades', 'TTD Kades / Plt. (PNG)') +
          asetControl('stempel', 'Stempel Desa (PNG)') +
          asetControl('ttdKoord', 'TTD Koordinator (PNG)') +
        '</div>' +
        bodyHtml +
      '</div>'
    );
  }

  // Handler global yang dipanggil dari inline HTML
  window.pbbSwitchSubTab = function (tab) {
    pbbUi.subTab = tab;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbUpdateFilter = function (key, val) {
    pbbUi[key] = val;
    pbbUi.page = 1;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbSetPageSize = function (sz) {
    pbbUi.pageSize = Number(sz) || 25;
    pbbUi.page = 1;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbGoPage = function (pg) {
    pbbUi.page = Math.max(1, Number(pg) || 1);
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbSetMutasiPageSize = function (sz) {
    pbbUi.mutasiPageSize = Number(sz) || 25;
    pbbUi.mutasiPage = 1;
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbGoMutasiPage = function (pg) {
    pbbUi.mutasiPage = Math.max(1, Number(pg) || 1);
    if (typeof renderApp === 'function') renderApp();
  };

  window.pbbGantiTahun = async function (tahun) {
    const st = ensurePbbState_();
    const nextTahun = String(tahun || new Date().getFullYear()).trim();

    // Reset state & filter terlebih dahulu agar data tahun lama tidak terbawa ke tahun baru
    st.tahun = nextTahun;
    st.objek = [];
    st.lastSync = null;
    pbbUi.search = NOP_PREFIX;
    pbbUi.filterBlok = '';
    pbbUi.filterStatusBayar = '';
    pbbUi.filterPenarik = '';
    pbbUi.page = 1;

    if (typeof pbbLoadCache === 'function') {
      pbbLoadCache(st.tahun);
    }
    if (typeof renderApp === 'function') renderApp();
    await window.pbbSyncCloud(true);
  };

  window.pbbSyncCloud = async function (silent = false) {
    if (typeof pbbFetchCloud !== 'function') {
      notify_('Fungsi pbbFetchCloud() belum tersedia di 02_storage_cloud.js.', 'error');
      return;
    }
    pbbUi.isLoading = true;
    if (typeof renderApp === 'function') renderApp();
    try {
      const st = ensurePbbState_();
      await pbbFetchCloud(st.tahun);
      if (!silent) notify_(`Data PBB tahun ${st.tahun} berhasil disinkronkan.`, 'success');
    } catch (err) {
      notify_(err.message || 'Gagal sinkronisasi data PBB.', 'error');
    } finally {
      pbbUi.isLoading = false;
      if (typeof renderApp === 'function') renderApp();
    }
  };

  window.pbbAmbilGps = function () {
    if (!navigator.geolocation) {
      notify_('Browser tidak mendukung pengambilan GPS.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(pos => {
      const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
      const acc = String(Math.round(pos.coords.accuracy || 0));
      pbbUi.gpsCoords = coords;
      pbbUi.gpsAcc = acc;
      const inpGps = document.getElementById('pbbInputGps');
      const inpAcc = document.getElementById('pbbInputAcc');
      if (inpGps) inpGps.value = coords;
      if (inpAcc) inpAcc.value = acc;
      notify_(`Koordinat GPS berhasil diambil: ${coords}`, 'success');
    }, err => {
      notify_('Gagal mengambil GPS: ' + err.message, 'error');
    }, { enableHighAccuracy: true, timeout: 10000 });
  };

  window.pbbHandleSaveObjek = async function (e) {
    e.preventDefault();
    const st = ensurePbbState_();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    data.TAHUN_PAJAK = String(data.TAHUN_PAJAK || st.tahun).trim();
    data.KOORDINAT_GPS = parseCoordsFromInput_(data.KOORDINAT_GPS || pbbUi.gpsCoords);
    try {
      await pbbPostCloud('pbb_save_objek', { data });
      notify_(`Objek pajak tahun ${data.TAHUN_PAJAK} berhasil disimpan ke Google Sheets.`, 'success');
      pbbUi.gpsCoords = '';
      pbbUi.gpsAcc = '';
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal menyimpan objek pajak.', 'error');
    }
  };

  window.pbbHandleSplitNop = async function (e) {
    e.preventDefault();
    const st = ensurePbbState_();
    const fd = new FormData(e.target);
    const d = Object.fromEntries(fd.entries());
    const jml = Math.max(2, Math.min(10, parseInt(d.jumlah_pecah || pbbUi.jumlahPecah || 2, 10)));
    const pecahan = [];
    for (let i = 1; i <= jml; i++) {
      pecahan.push({
        NOP: formatNopDots_(d[`p${i}_nop`]),
        NAMA_WP: String(d[`p${i}_nama`] || '').trim(),
        ALAMAT_OP: String(d[`p${i}_alamat_op`] || '').trim(),
        ALAMAT_WP: String(d[`p${i}_alamat_wp`] || '').trim(),
        PBB_TERHUTANG: Number(d[`p${i}_tagihan`] || 0),
        NAMA_PENARIK: String(d[`p${i}_penarik`] || '').trim()
      });
    }
    try {
      await pbbPostCloud('pbb_split_nop', {
        tahun_pajak: st.tahun,
        nop_induk: formatNopDots_(d.nop_induk),
        no_dasar_mutasi: d.no_dasar_mutasi,
        tanggal_efektif: d.tanggal_efektif,
        pecahan
      });
      notify_(`NOP ${d.nop_induk} berhasil dipecah menjadi ${jml} bagian.`, 'success');
      pbbUi.subTab = 'objek';
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal memproses pemecahan NOP.', 'error');
    }
  };

  window.pbbHandleSaveBayar = async function (e) {
    e.preventDefault();
    const st = ensurePbbState_();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    data.TAHUN_PAJAK = st.tahun;
    try {
      await pbbPostCloud('pbb_save_pembayaran', { data });
      notify_('Laporan pembayaran berhasil dikirim.', 'success');
      pbbUi.subTab = 'objek';
      await window.pbbSyncCloud(true);
    } catch (err) {
      notify_(err.message || 'Gagal menyimpan laporan pembayaran.', 'error');
    }
  };

  // Fungsi utama yang dipanggil oleh shell_login.js: case 'pbb_desa'
  window.renderPbbDesaView = function () {
    const st = ensurePbbState_();
    if ((!st.objek || st.objek.length === 0) && !st.lastSync && typeof pbbLoadCache === 'function') {
      pbbLoadCache(st.tahun);
    }
    if (typeof pbbQuickSyncIfNeeded === 'function') {
      pbbQuickSyncIfNeeded(false);
    }

    const tahunOptions = getTahunOptions_();
    let tabContent = '';
    if (pbbUi.subTab === 'split') tabContent = renderSplitTab_();
    else if (pbbUi.subTab === 'bayar') tabContent = renderBayarTab_();
    else if (pbbUi.subTab === 'rekap') tabContent = renderRekapTab_();
    else tabContent = renderObjekTab_();

    return `
      <div class="space-y-5">
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">Pajak Bumi & Bangunan (PBB)</h1>
              <p class="text-xs text-slate-500 mt-0.5">Kelola objek pajak multi-tahun, pemecahan NOP, koordinat GPS, dan laporan kolektor.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select onchange="pbbGantiTahun(this.value)" class="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold bg-white">
                ${tahunOptions.map(y => `<option value="${y}" ${String(st.tahun) === y ? 'selected' : ''}>Tahun ${y}</option>`).join('')}
              </select>
              <button type="button" onclick="pbbSyncCloud(false)" ${pbbUi.isLoading ? 'disabled' : ''}
                class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow disabled:opacity-60">
                <i class="fa-solid fa-rotate ${pbbUi.isLoading ? 'fa-spin' : ''}"></i>
                <span>${pbbUi.isLoading ? 'Menyinkronkan...' : 'Sync Cloud'}</span>
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100">
            <button type="button" onclick="pbbSwitchSubTab('objek')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold ${pbbUi.subTab === 'objek' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              1. Objek Pajak (SPPT)
            </button>
            <button type="button" onclick="pbbSwitchSubTab('split')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold ${pbbUi.subTab === 'split' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              2. Mutasi OP
            </button>
            <button type="button" onclick="pbbSwitchSubTab('bayar')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold ${pbbUi.subTab === 'bayar' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              3. Pembayaran
            </button>
            <button type="button" onclick="pbbSwitchSubTab('rekap')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold ${pbbUi.subTab === 'rekap' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
              4. Rekap & Cetak
            </button>
          </div>
        </div>

        ${renderPbbStats_()}
        ${tabContent}
      </div>
    `;
  };
})();