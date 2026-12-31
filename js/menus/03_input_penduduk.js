    /*************************************************************************
     * 11. FORM INPUT & UPDATE PENDUDUK 55 KOLOM (INDIVIDU & MODE 1 KK + GPS + WEBRTC)
     *************************************************************************/
    let formDraft55 = {};

    function prepareNewInputPenduduk(prefill = {}) {
      if (typeof uiState === 'object' && uiState) {
        uiState.fotoRumahBaruDiambil = false;
      }
      uiState.editingNik = null;
      uiState.editingKkMemberIdx = null;
      uiState.inputMode = 'individu';
      const nextUrut = getNextNoUrut();
      formDraft55 = normalizePendudukRow({
        'NO': generateUniqueNo8(),
        'No Urut': String(nextUrut),
        'NAMA PENDATA': currentUser ? currentUser.nama : '',
        'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10),
        'STATUS KEPENDUDUKAN': 'AKTIF',
        'ASAL_PENDUDUK': 'PENDUDUK ASLI DESA',
        ...prefill
      }, nextUrut);
      uiState.kkMembersDraft = [JSON.parse(JSON.stringify(formDraft55))];
      activeTab = 'input_penduduk';
      renderApp();
    }

    function editPendudukByNik(nik) {
      if (typeof uiState === 'object' && uiState) {
        uiState.fotoRumahBaruDiambil = false;
      }
      if (!canUserAksesInput55Kolom()) {
        showToast('Anda tidak memiliki hak akses Input 55/Update Penduduk.', 'error');
        return;
      }
      const found = appData.pendudukAktif.find(r => String(r['NIK']) === String(nik));
      if (!found) return;
      uiState.editingNik = nik;
      uiState.editingKkMemberIdx = null;
      uiState.inputMode = 'individu';
      formDraft55 = normalizePendudukRow(JSON.parse(JSON.stringify(found)));
      activeTab = 'input_penduduk';
      renderApp();
    }

    function switchInputModeSafe(newMode) {
      if (newMode === 'kk' && uiState.inputMode === 'individu') {
        const currentRec = collectCurrentIndividualFormDraft();
        if (uiState.editingKkMemberIdx !== null && uiState.kkMembersDraft[uiState.editingKkMemberIdx]) {
          uiState.kkMembersDraft[uiState.editingKkMemberIdx] = currentRec;
        } else if (uiState.kkMembersDraft.length === 1 && !uiState.kkMembersDraft[0]['NIK'] && !uiState.kkMembersDraft[0]['NAMA']) {
          uiState.kkMembersDraft[0] = currentRec;
        }
        uiState.editingKkMemberIdx = null;
      }
      uiState.inputMode = newMode;
      renderApp();
    }

    function startGpsWatch() {
      if (!navigator.geolocation) {
        showToast('Perangkat/browser tidak mendukung GPS.', 'warning');
        return;
      }
      stopGpsWatch();
      uiState.gpsWatchId = navigator.geolocation.watchPosition(
        pos => {
          uiState.currentGps = {
            lat: pos.coords.latitude.toFixed(6),
            lng: pos.coords.longitude.toFixed(6),
            acc: Math.round(pos.coords.accuracy)
          };
          updateTampilanGpsLiveRumah();
          const liveEl = document.getElementById('liveGpsReadout');
          if (liveEl) {
            liveEl.textContent = `${uiState.currentGps.lat}, ${uiState.currentGps.lng} (Akurasi ±${uiState.currentGps.acc}m)`;
          }
        },
        err => {
          console.warn('GPS watch warning:', err);
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
      );
    }

    function stopGpsWatch() {
      if (uiState.gpsWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(uiState.gpsWatchId);
        uiState.gpsWatchId = null;
      }
    }

    function lockCurrentGpsToForm() {
      if (!uiState.currentGps.lat) {
        showToast('Menunggu sinyal GPS mengunci koordinat...', 'warning');
        startGpsWatch();
        return;
      }
      const coord = `${uiState.currentGps.lat}, ${uiState.currentGps.lng}`;
      const acc = String(uiState.currentGps.acc);
      formDraft55['KOORDINAT_GPS'] = coord;
      formDraft55['AKURASI_GPS_METER'] = acc;
      const inpCoord = document.getElementById('f_KOORDINAT_GPS');
      const inpAcc = document.getElementById('f_AKURASI_GPS_METER');
      if (inpCoord) inpCoord.value = coord;
      if (inpAcc) inpAcc.value = acc;
      showToast(`Koordinat GPS terkunci: ${coord} (±${acc}m)`, 'success');
    }

    // Cari KK untuk mengisi otomatis data wilayah, aset rumah, GPS, dan anggota keluarga
    function cariDataByKK(kkVal) {
      const kk = (kkVal || '').trim();
      if (kk.length < 16) {
        showToast('Masukkan 16 digit Nomor KK terlebih dahulu.', 'warning');
        return;
      }
      const membersRaw = appData.pendudukAktif.filter(r => String(r['KK'] || '').trim() === kk);
      if (!membersRaw.length) {
        formDraft55['KK'] = kk;
        showToast('Nomor KK belum terdaftar di database. Silakan lanjutkan pengisian baru.', 'info');
        return;
      }
      const members = sortMembersByShdk(membersRaw).map(m => normalizePendudukRow(JSON.parse(JSON.stringify(m))));
      const ref = members.find(m => String(m['SHDK'] || '').toUpperCase() === 'KEPALA KELUARGA') || members[0];
      const sharedFields = [
        'DUSUN', 'RT/RW', 'CATATAN', 'STATUS KEPEMILIKAN RUMAH', 'FOTO RUMAH',
        'SUMBER AIR BERSIH', 'KEPEMILIKAN JAMBAN', 'DAYA LISTRIK', 'STATUS LISTRIK',
        'KOORDINAT_GPS', 'AKURASI_GPS_METER'
      ];
      formDraft55['KK'] = kk;
      sharedFields.forEach(f => {
        const val = ref[f] || (members.find(m => m[f] && String(m[f]).trim() !== '') || {})[f] || '';
        formDraft55[f] = val;
      });
      // Pastikan SHDK pada formDraft55 tidak mengunci 'KEPALA KELUARGA' untuk anggota lain
      if (!uiState.editingNik) {
        formDraft55['SHDK'] = '';
      }
      uiState.kkMembersDraft = members;
      uiState.editingKkMemberIdx = null;
      renderApp();
      showToast(`Ditemukan ${members.length} anggota keluarga untuk KK ${kk}. Data rumah, sanitasi, listrik & GPS otomatis dimuat!`, 'success');
    }

    function tarikAsetRumahDariKK(kkVal) {
      const kk = String(kkVal || '').replace(/\D/g, '').trim();
      if (kk.length < 16 || !Array.isArray(appData?.pendudukAktif)) return;
      const members = appData.pendudukAktif.filter(r => String(r['KK'] || '').trim() === kk);
      if (!members.length) return;

      const ref = members.find(m => String(m['SHDK'] || '').toUpperCase() === 'KEPALA KELUARGA') || members[0];
      const sharedCols = [
        { key: 'DUSUN', id: 'f_DUSUN' },
        { key: 'RT/RW', id: 'f_RTRW' },
        { key: 'STATUS KEPEMILIKAN RUMAH', id: 'f_STATUS_RUMAH' },
        { key: 'SUMBER AIR BERSIH', id: 'f_SUMBER_AIR' },
        { key: 'KEPEMILIKAN JAMBAN', id: 'f_JAMBAN' },
        { key: 'DAYA LISTRIK', id: 'f_DAYA_LISTRIK' },
        { key: 'STATUS LISTRIK', id: 'f_STATUS_LISTRIK' },
        { key: 'KOORDINAT_GPS', id: 'f_KOORDINAT_GPS' },
        { key: 'AKURASI_GPS_METER', id: 'f_AKURASI_GPS_METER' },
        { key: 'FOTO RUMAH', id: 'f_FOTO_RUMAH' }
      ];

      let terisi = 0;
      sharedCols.forEach(({ key, id }) => {
        // Utamakan data dari KEPALA KELUARGA; jika kosong baru fallback ke anggota lain dalam 1 KK
        const refVal = ref && ref[key] !== undefined && String(ref[key]).trim() !== '' ? String(ref[key]).trim() : '';
        const fallbackRow = members.find(m => m[key] !== undefined && String(m[key]).trim() !== '');
        const val = refVal || (fallbackRow ? String(fallbackRow[key]).trim() : '');
        if (val) {
          formDraft55[key] = val;
          const el = document.getElementById(id);
          if (el) el.value = val;
          terisi++;
        }
      });

      if (formDraft55['FOTO RUMAH']) {
        const prev = document.getElementById('previewFotoRumahImg');
        if (prev && typeof resolveDriveImageUrl === 'function') {
          prev.src = resolveDriveImageUrl(formDraft55['FOTO RUMAH'], 'house');
        }
      }

      if (terisi > 0 && typeof showToast === 'function') {
        showToast(`Data wilayah, rumah, sanitasi, listrik & GPS otomatis ditarik dari KK ${kk} (mengutamakan Kepala Keluarga)!`, 'success');
      }
    }

    function cariDataByNik(nikVal) {
      const nik = String(nikVal || document.getElementById('f_NIK')?.value || '').trim();
      if (nik.length < 16) {
        showToast('Masukkan 16 digit NIK terlebih dahulu.', 'warning');
        return;
      }
      const found = (appData.pendudukAktif || []).find(r => String(r['NIK'] || '').trim() === nik);
      if (!found) {
        formDraft55['NIK'] = nik;
        showToast(`NIK ${nik} belum terdaftar di database aktif. Silakan lanjutkan input baru.`, 'info');
        return;
      }
      uiState.editingNik = nik;
      uiState.editingKkMemberIdx = null;
      uiState.inputMode = 'individu';
      formDraft55 = normalizePendudukRow(JSON.parse(JSON.stringify(found)));
      renderApp();
      showToast(`Data warga ditemukan: ${formDraft55['NAMA']} (NIK ${nik}).`, 'success');
    }

    function addCustomDropdownOption(optionKey, selectId) {
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">Tambah Pilihan Baru (${escapeHtml(optionKey)})</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="submitNewCustomOption(event, '${optionKey}', '${selectId}')" class="p-5 space-y-4">
          <input id="newOptionText" type="text" required placeholder="Ketik nilai pilihan baru..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase" />
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border text-xs font-bold">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Tambahkan</button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    async function submitNewCustomOption(e, optionKey, selectId) {
      e.preventDefault();
      const val = document.getElementById('newOptionText').value.trim().toUpperCase();
      if (!val) return;
      if (!appData.config.customOptions[optionKey]) appData.config.customOptions[optionKey] = [];
      if (!appData.config.customOptions[optionKey].includes(val)) {
        appData.config.customOptions[optionKey].push(val);
      }
      closeGlobalModal();
      const sel = document.getElementById(selectId);
      if (sel) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        opt.selected = true;
        sel.appendChild(opt);
      }
      await syncAppStateTabs({ APP_CONFIG: appData.config }, true);
      showToast(`Pilihan "${val}" ditambahkan.`, 'success');
    }

    // Kamera Live WebRTC Auto-Focus Modal
    let activeMediaStream = null;
    function openLiveCameraModal(targetType) {
      // targetType: 'FOTO_INDIVIDU' | 'FOTO_RUMAH'
      const facingMode = targetType === 'FOTO_RUMAH' ? 'environment' : 'user';
      const titleText = targetType === 'FOTO_RUMAH'
        ? 'Kamera Live Foto Rumah & Auto-Lock GPS'
        : 'Kamera Live Foto Individu (Auto-Focus)';
      
      if (targetType === 'FOTO_RUMAH') {
        const cekGps = cekAkurasiGpsValid(5);
        if (!cekGps.ok) {
          if (typeof showToast === 'function') {
            showToast(cekGps.message, 'warning');
          } else {
            alert(cekGps.message);
          }
          return;
        }
      }      

      const html = `
        <div class="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <h3 class="text-sm font-extrabold"><i class="fa-solid fa-camera mr-2 text-emerald-400"></i> ${titleText}</h3>
          <button type="button" onclick="stopLiveCamera(); closeGlobalModal();" class="p-1.5 rounded-lg hover:bg-slate-800"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-4 bg-slate-950 flex flex-col items-center">
          <div id="webrtcCameraStatus" class="text-xs text-emerald-300 mb-2">Mengaktifkan kamera perangkat...</div>
          <video id="webrtcVideoPreview" autoplay playsinline muted class="w-full max-h-[60vh] rounded-xl bg-black object-contain"></video>
          <div class="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onclick="captureLiveCameraPhoto('${targetType}')" class="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-500 shadow-lg flex items-center gap-2">
              <i class="fa-solid fa-camera-retro"></i> Jepret & Unggah ke Drive
            </button>
            <button type="button" onclick="stopLiveCamera(); closeGlobalModal();" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm">Batal</button>
          </div>
        </div>
      `;
      openGlobalModal(html);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const stEl = document.getElementById('webrtcCameraStatus');
        if (stEl) stEl.textContent = 'Browser tidak mendukung kamera WebRTC. Gunakan tombol Kamera HP atau Pilih File.';
        showToast('Kamera Live tidak didukung browser ini. Gunakan tombol Kamera HP.', 'warning');
        return;
      }

      const startStream = (constraints) => navigator.mediaDevices.getUserMedia(constraints);

      startStream({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
          advanced: [{ focusMode: 'continuous' }]
        },
        audio: false
      })
        .catch(() => startStream({ video: { facingMode: facingMode }, audio: false }))
        .catch(() => startStream({ video: true, audio: false }))
        .then(stream => {
          activeMediaStream = stream;
          const track = stream.getVideoTracks()[0];
          if (track && typeof track.applyConstraints === 'function') {
            track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
          }
          const video = document.getElementById('webrtcVideoPreview');
          const stEl = document.getElementById('webrtcCameraStatus');
          if (video) {
            video.srcObject = stream;
            video.onloadedmetadata = () => {
              video.play().catch(() => {});
              if (stEl) stEl.textContent = 'Kamera siap! Arahkan objek lalu klik Jepret & Unggah ke Drive.';
            };
          }
        })
        .catch(() => {
          const stEl = document.getElementById('webrtcCameraStatus');
          if (stEl) stEl.textContent = 'Izin kamera ditolak atau kamera tidak terdeteksi. Silakan gunakan tombol Kamera HP.';
          showToast('Izin kamera ditolak/tidak tersedia. Gunakan tombol Kamera HP atau Pilih File.', 'warning');
        });
    }

    function stopLiveCamera() {
      if (activeMediaStream) {
        activeMediaStream.getTracks().forEach(t => t.stop());
        activeMediaStream = null;
      }
    }

    async function captureLiveCameraPhoto(targetType) {
      const video = document.getElementById('webrtcVideoPreview');
      if (!video || !video.videoWidth) {
        showToast('Kamera belum siap mengambil gambar. Tunggu sebentar atau gunakan Kamera HP.', 'warning');
        return;
      }
      if (targetType === 'FOTO_RUMAH') {
        if (!isGpsSiapFotoRumah()) {
          showToast(getInfoStatusGpsRumah(), 'error');
          return;
        }
      }

      const canvas = document.createElement('canvas');
      const maxW = 800;
      const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

      if (targetType === 'FOTO_RUMAH') {
        if (!kunciKoordinatDanAkurasiSaatAmbilGambar()) {
          return;
        }
      }

      stopLiveCamera();
      closeGlobalModal();
      await handleUploadPendudukPhotoBase64(targetType, dataUrl);
    }

    async function handleFileInputPendudukPhoto(event, targetType) {
      const file = event.target.files[0];
      if (!file) return;
      if (targetType === 'FOTO_RUMAH') {
        if (!isGpsSiapFotoRumah()) {
          event.target.value = '';
          showToast(getInfoStatusGpsRumah(), 'error');
          return;
        }
        if (!kunciKoordinatDanAkurasiSaatAmbilGambar()) {
          event.target.value = '';
          return;
        }
      }
      const compressed = await compressImageFile(file, 800, 0.78);
      await handleUploadPendudukPhotoBase64(targetType, compressed);
    }

    async function handleUploadPendudukPhotoBase64(targetType, base64Data) {
      const nik = (document.getElementById('f_NIK')?.value || formDraft55['NIK'] || 'TEMP_' + Date.now()).trim();
      const kk = (document.getElementById('f_KK')?.value || formDraft55['KK'] || 'KK_' + Date.now()).trim();
      const fileName = targetType === 'FOTO_RUMAH' ? `${kk}.jpg` : `${nik}.jpg`;
      const pathForSheet = `${targetType}/${fileName}`;

      showToast(`Mengunggah ${pathForSheet} ke Google Drive...`, 'info');
      const up = await uploadFileToDriveGas(targetType, fileName, base64Data, 'image/jpeg');
      const finalPath = normalizeDriveRelativePath(up.relativePath || pathForSheet, targetType, targetType === 'FOTO_RUMAH' ? kk : nik);

      if (targetType === 'FOTO_RUMAH') {
        formDraft55['FOTO RUMAH'] = finalPath;
        const inp = document.getElementById('f_FOTO_RUMAH');
        if (inp) inp.value = finalPath;
        const prev = document.getElementById('previewFotoRumahImg');
        if (prev) prev.src = up.url || base64Data;
      } else {
        formDraft55['FOTO'] = finalPath;
        formDraft55['FOTO INDIVIDU'] = finalPath;
        const inp = document.getElementById('f_FOTO');
        if (inp) inp.value = finalPath;
        const prev = document.getElementById('previewFotoIndividuImg');
        if (prev) prev.src = up.url || base64Data;
      }
      showToast(`Foto berhasil tersimpan (Path Sheet: ${finalPath})`, 'success');
    }

    async function handleUploadBerkasPendukung(event) {
      const files = Array.from(event.target.files || []);
      if (!files.length) return;
      const nik = (document.getElementById('f_NIK')?.value || formDraft55['NIK'] || 'BERKAS_' + Date.now()).trim();
      const existingList = (formDraft55['FILE_PENDUKUNG'] || '').split(';').map(s => s.trim()).filter(Boolean);

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
        const fileName = `${nik}_${existingList.length + 1}.${ext}`;
        let base64 = '';
        if (f.type.startsWith('image/')) {
          base64 = await compressImageFile(f, 900, 0.78);
        } else {
          base64 = await new Promise(res => {
            const r = new FileReader();
            r.onload = e => res(e.target.result);
            r.readAsDataURL(f);
          });
        }
        const up = await uploadFileToDriveGas('BERKAS_PENDUKUNG', fileName, base64, f.type || 'application/octet-stream');
        existingList.push(up.relativePath);
      }

      formDraft55['FILE_PENDUKUNG'] = existingList.join('; ');
      const inp = document.getElementById('f_FILE_PENDUKUNG');
      if (inp) inp.value = formDraft55['FILE_PENDUKUNG'];
      showToast(`${files.length} berkas pendukung berhasil diunggah ke Drive!`, 'success');
    }

    function addBantuanItemRow() {
      const container = document.getElementById('bantuanDynamicContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'grid grid-cols-1 sm:grid-cols-12 gap-2 bantuan-item-row';
      row.innerHTML = `
        <input type="text" list="listJenisBantuanMaster" placeholder="Jenis Bantuan (mis: PKH / BPNT / BLT DD)" class="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase bantuan-nama" />
        <input type="text" placeholder="Tahun / Rentang (mis: 2024, 2020-2022, 2023-Sekarang)" class="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-300 text-xs bantuan-tahun" />
        <button type="button" onclick="this.parentElement.remove()" class="sm:col-span-1 px-2 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-bold"><i class="fa-solid fa-trash"></i></button>
      `;
      container.appendChild(row);
    }

    function addUsahaItemRow() {
      const container = document.getElementById('usahaDynamicContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'grid grid-cols-1 sm:grid-cols-12 gap-2 usaha-item-row';
      row.innerHTML = `
        <input type="text" placeholder="Jenis Usaha / Ternak / Ikan" class="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-300 text-xs usaha-nama" />
        <input type="text" placeholder="Kapasitas / Jumlah (mis: 5 Ekor)" class="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-300 text-xs usaha-kapasitas" />
        <button type="button" onclick="this.parentElement.remove()" class="sm:col-span-1 px-2 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-bold"><i class="fa-solid fa-trash"></i></button>
      `;
      container.appendChild(row);
    }

    function getMergedDatabaseOptions(optionKey, currentVal = '') {
      // Hanya ambil pilihan tambahan dari user (+ Baru), tanpa DEFAULT_MASTER_OPTIONS bawaan aplikasi
      const customOpts = (appData.config && appData.config.customOptions && appData.config.customOptions[optionKey]) || [];
      const seen = new Set();
      const result = [];

      const pushUnique = (val) => {
        const clean = String(val || '').trim().toUpperCase();
        if (!clean || clean === '-' || clean === 'NULL' || clean === 'UNDEFINED') return;
        if (!seen.has(clean)) {
          seen.add(clean);
          result.push(clean);
        }
      };

      // Tarik seluruh nilai unik aktual dari database penduduk (aktif, pindah, meninggal)
      const dbCol = OPTION_TO_DB_COLUMN_MAP[optionKey];
      if (dbCol) {
        const allDbRows = [
          ...(appData.pendudukAktif || []),
          ...(appData.pendudukPindah || []),
          ...(appData.pendudukMeninggal || [])
        ];
        allDbRows.forEach(row => {
          if (row && row[dbCol] !== undefined && row[dbCol] !== null) {
            pushUnique(row[dbCol]);
          }
        });
      }

      // Gabungkan pilihan baru yang ditambahkan manual lewat tombol "+ Baru"
      customOpts.forEach(pushUnique);

      // Pastikan nilai yang sedang diedit tetap tampil di dropdown
      if (currentVal) pushUnique(currentVal);

      return result.sort((a, b) => a.localeCompare(b, 'id'));
    }

    function renderSelectWithCustom(id, optionKey, currentVal, requiredAttr = false, extraOnchange = '') {
      const list = getMergedDatabaseOptions(optionKey, currentVal);
      const normCurrent = String(currentVal || '').trim().toUpperCase();
      return `
        <div class="flex gap-1.5">
          <select id="${id}" ${requiredAttr ? 'required' : ''} ${extraOnchange ? `onchange="${extraOnchange}"` : ''} class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
            <option value="">-- Pilih --</option>
            ${list.map(o => `<option value="${escapeHtml(o)}" ${normCurrent === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
          </select>
          <button type="button" onclick="addCustomDropdownOption('${optionKey}', '${id}')" title="Tambah Pilihan Baru"
            class="px-2.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white text-xs font-bold shrink-0">+ Baru</button>
        </div>
      `;
    }

    function clearFormPendudukDraft(targetMode = null) {
      const modeAktif = targetMode || uiState.inputMode || 'individu';
      const nextUrut = typeof getNextNoUrut === 'function' ? getNextNoUrut() : 1;
      const newNo = typeof generateUniqueNo8 === 'function' ? generateUniqueNo8() : ('NO-' + Date.now());

      if (typeof uiState === 'object' && uiState) {
        uiState.fotoRumahBaruDiambil = false;
        uiState.editingNik = null;
        uiState.editingKkMemberIdx = null;
        uiState.inputMode = modeAktif;
      }

      formDraft55 = normalizePendudukRow({
        'NO': newNo,
        'No Urut': String(nextUrut),
        'NAMA PENDATA': currentUser ? currentUser.nama : '',
        'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10),
        'STATUS KEPENDUDUKAN': 'AKTIF',
        'ASAL_PENDUDUK': 'PENDUDUK ASLI DESA'
      }, nextUrut);

      if (modeAktif === 'kk') {
        uiState.kkMembersDraft = [JSON.parse(JSON.stringify(formDraft55))];
      } else {
        uiState.kkMembersDraft = [JSON.parse(JSON.stringify(formDraft55))];
      }

      if (typeof renderApp === 'function') {
        renderApp();
      }
      if (typeof showToast === 'function') {
        showToast(
          modeAktif === 'kk'
            ? 'Form Mode 1 KK dibersihkan. Silakan input KK & anggota baru.'
            : 'Form Mode Individu dibersihkan. Silakan input NIK & biodata baru.',
          'info'
        );
      }
    }

    // =========================================================================
    // POIN 1: FOTO RUMAH & GPS (< 5 METER) - KUNCI SAAT AMBIL GAMBAR
    // =========================================================================
    const BATAS_AKURASI_GPS_FOTO_RUMAH = 5; // harus < 5 meter

    function parseAkurasiMeter(accRaw) {
      const cleaned = String(accRaw ?? '').replace(/[^\d.-]/g, '').trim();
      if (!cleaned) return NaN;
      return parseFloat(cleaned);
    }

    function isGpsSiapFotoRumah() {
      const gps = uiState && uiState.currentGps;
      if (!gps || !gps.lat || !gps.lng) return false;
      const acc = parseAkurasiMeter(gps.acc);
      return !isNaN(acc) && acc < BATAS_AKURASI_GPS_FOTO_RUMAH;
    }

    function getInfoStatusGpsRumah() {
      const gps = uiState && uiState.currentGps;
      if (!gps || !gps.lat || !gps.lng) {
        return 'GPS belum terkunci. Tunggu sinyal hingga akurasi < 5m.';
      }
      const acc = parseAkurasiMeter(gps.acc);
      if (isNaN(acc) || acc >= BATAS_AKURASI_GPS_FOTO_RUMAH) {
        const tampilAcc = isNaN(acc) ? (gps.acc || '-') : acc;
        return `Akurasi GPS saat ini ±${tampilAcc}m (perlu < 5m untuk ambil foto rumah).`;
      }
      return `Akurasi GPS ±${acc}m (Siap ambil foto rumah).`;
    }    

    function setFieldGpsTerkunci(id, nilai) {
      const el = document.getElementById(id);
      if (!el) return;
      el.readOnly = true;
      el.setAttribute('readonly', 'readonly');
      el.value = nilai !== undefined && nilai !== null ? String(nilai) : '';
    }

    // Dipanggil setiap ada update GPS Live dari watchPosition
    function updateTampilanGpsLiveRumah() {
      const gps = uiState && uiState.currentGps;
      const siap = isGpsSiapFotoRumah();

      // Di dalam updateTampilanGpsLiveRumah():
      if (gps && gps.lat && gps.lng) {
        const accNum = parseAkurasiMeter(gps.acc);
        const accStr = !isNaN(accNum)
          ? String(accNum)
          : (gps.acc !== undefined && gps.acc !== null ? String(gps.acc).trim() : '');

        // Hanya perbarui tampilan input akurasi di layar jika belum ada foto rumah baru yang dikunci di sesi ini
        if (!(uiState && uiState.fotoRumahBaruDiambil)) {
          setFieldGpsTerkunci('f_AKURASI_GPS_METER', accStr);
        }
      }

      const btnLive = document.getElementById('btnKameraLiveRumah');
      const lblHp = document.getElementById('btnKameraHpRumahLabel');
      const inpHp = document.getElementById('inputKameraHpRumah');
      const txtStatus = document.getElementById('statusGpsFotoRumahText');

      if (btnLive) {
        btnLive.disabled = !siap;
        btnLive.classList.toggle('opacity-40', !siap);
        btnLive.classList.toggle('cursor-not-allowed', !siap);
      }
      if (lblHp) {
        lblHp.classList.toggle('opacity-40', !siap);
        lblHp.classList.toggle('cursor-not-allowed', !siap);
      }
      if (inpHp) {
        inpHp.disabled = !siap;
      }
      if (txtStatus) {
        txtStatus.textContent = getInfoStatusGpsRumah();
        txtStatus.className = siap
          ? 'text-[11px] font-bold text-emerald-700'
          : 'text-[11px] font-bold text-rose-600';
      }
    }

    // Dipanggil tepat saat klik tombol "Ambil Gambar" / hasil foto rumah diperoleh
    function kunciKoordinatDanAkurasiSaatAmbilGambar() {
      if (!isGpsSiapFotoRumah()) {
        showToast(getInfoStatusGpsRumah(), 'error');
        return false;
      }

      const gps = uiState.currentGps;
      const accNum = parseAkurasiMeter(gps.acc);
      const coordStr = `${gps.lat}, ${gps.lng}`;
      const accStr = !isNaN(accNum) ? String(accNum) : String(gps.acc || '').trim();

      formDraft55['KOORDINAT_GPS'] = coordStr;
      formDraft55['AKURASI_GPS_METER'] = accStr;
      if (uiState) uiState.fotoRumahBaruDiambil = true;

      setFieldGpsTerkunci('f_KOORDINAT_GPS', coordStr);
      setFieldGpsTerkunci('f_AKURASI_GPS_METER', accStr);

      return true;
    }
    
    function renderInputPendudukView() {
      startGpsWatch();
      const d = formDraft55;
      const dusunOptions = [...new Set(appData.wilayah.map(w => w.dusun))];
      const rtrwOptions = [...new Set(appData.wilayah.flatMap(w => w.rtList))];
      const sameKKMembers = d['KK'] ? appData.pendudukAktif.filter(r => String(r['KK']) === String(d['KK'])) : [];
      const isEditingKkMember = uiState.inputMode === 'individu' && uiState.editingKkMemberIdx !== null;

      const bantuanNames = (d['BANTUAN YANG PERNAH DI DAPAT'] || '').split(';').map(s => s.trim()).filter(Boolean);
      const bantuanYears = (d['TAHUN'] || '').split(';').map(s => s.trim());
      if (bantuanNames.length === 0) bantuanNames.push('');

      const usahaNames = (d['USAHA/TERNAK/IKAN'] || '').split(';').map(s => s.trim()).filter(Boolean);
      const usahaCaps = (d['KAPASITAS/JUMLAH'] || '').split(';').map(s => s.trim());
      if (usahaNames.length === 0) usahaNames.push('');

      return `
        <div class="space-y-5">
          <!-- Header & Mode Switcher -->
          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 class="text-lg sm:text-xl font-extrabold text-slate-900">
                ${isEditingKkMember
                  ? `Lengkapi Biodata Anggota KK #${uiState.editingKkMemberIdx + 1} (${escapeHtml(d['NAMA'] || 'Anggota Baru')})`
                  : (uiState.editingNik ? `Edit Data Penduduk (${escapeHtml(d['NAMA'])})` : 'Form Input & Update Penduduk')}
              </h1>
              <p class="text-xs text-slate-500 mt-0.5">
                GPS Live: <strong id="liveGpsReadout" class="text-emerald-700">${uiState.currentGps.lat ? `${uiState.currentGps.lat}, ${uiState.currentGps.lng} (±${uiState.currentGps.acc}m)` : 'Mencari satelit GPS...'}</strong>
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="switchInputModeSafe('individu')"
                class="px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${uiState.inputMode === 'individu' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                <i class="fa-solid fa-user mr-1"></i> Mode Individu (55 Kolom)
              </button>
              <button type="button" onclick="switchInputModeSafe('kk')"
                class="px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${uiState.inputMode === 'kk' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                <i class="fa-solid fa-people-roof mr-1"></i> Mode 1 Kartu Keluarga (KK)
              </button>
              <button type="button" onclick="switchTab('master_penduduk')" class="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50">
                Kembali ke Master
              </button>
              <button type="button" onclick="clearFormPendudukDraft('${uiState.inputMode}')"
              class="px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-bold transition inline-flex items-center gap-1.5">
              <i class="fa-solid fa-eraser"></i>
              <span>Clear Form (${uiState.inputMode === 'kk' ? 'Mode 1 KK' : 'Individu'})</span>
            </button>  
            </div>
          </div>

          ${isEditingKkMember ? `
            <div class="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="text-xs text-sky-900">
                <i class="fa-solid fa-circle-info text-sky-600 mr-1"></i>
                Anda sedang melengkapi detail 55 kolom untuk anggota <strong>${escapeHtml(d['NAMA'] || 'Anggota KK')}</strong> (NO: <span class="font-mono font-bold">${escapeHtml(d['NO'])}</span> | No Urut: <strong>${escapeHtml(d['No Urut'])}</strong>). Klik <strong>Simpan Draft ke Tabel 1 KK</strong> untuk kembali ke daftar KK sebelum menyimpan ke Cloud.
              </div>
              <button type="button" onclick="simpanDraftIndividuKe1KK()" class="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shrink-0 shadow-xs">
                <i class="fa-solid fa-arrow-left mr-1"></i> Simpan Draft ke Tabel 1 KK
              </button>
            </div>
          ` : ''}

          <form onsubmit="submitFormPenduduk55(event)" class="space-y-6">
            <!-- BLOK 1: IDENTITAS KK, WILAYAH & ASAL PENDUDUK -->
            <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-emerald-800">1. Identitas Wilayah, Nomor KK & Status Kependudukan</h2>
                <div class="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-600">
                  <span class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">NO: ${escapeHtml(d['NO'])}</span>
                  <span class="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-bold">No Urut: ${escapeHtml(d['No Urut'])}</span>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Nomor KK (16 Digit) *</label>
                <div class="flex gap-1.5">
                  <input id="f_KK" type="text" required minlength="16" maxlength="16" pattern="[0-9]{16}"
                    value="${escapeHtml(String(d['KK'] || '').replace(/\D/g, '').slice(0, 16))}"
                    oninput="this.value = this.value.replace(/\D/g, '').slice(0, 16); formDraft55['KK'] = this.value; if (this.value.length === 16) { ${uiState.inputMode === 'kk' ? `cariDataByKK(this.value);` : `tarikAsetRumahDariKK(this.value);`} }"
                    placeholder="352311xxxxxxxxxx"
                    class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono" />
                  ${uiState.inputMode === 'kk' ? `
                    <button type="button" onclick="cariDataByKK(document.getElementById('f_KK').value)" title="Cari & Tarik Data 1 KK"
                      class="px-3.5 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shrink-0">
                      Cari KK
                    </button>
                  ` : ''}
                </div>
              </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Dusun *</label>
                  <select id="f_DUSUN" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="">-- Pilih Dusun --</option>
                    ${dusunOptions.map(dus => `<option value="${escapeHtml(dus)}" ${String(d['DUSUN']).toUpperCase() === dus.toUpperCase() ? 'selected' : ''}>${escapeHtml(dus)}</option>`).join('')}
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">RT / RW *</label>
                  <select id="f_RTRW" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="">-- Pilih RT/RW --</option>
                    ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}" ${String(d['RT/RW']).toUpperCase() === rt.toUpperCase() ? 'selected' : ''}>${escapeHtml(rt)}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            ${uiState.inputMode === 'kk' ? renderMode1KKMembersTable() : `
              <!-- BLOK 2: BIODATA LENGKAP INDIVIDU (55 KOLOM) -->
              <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-emerald-800 border-b border-slate-100 pb-3">2. Biodata Lengkap Individu, Status Kependudukan & Aset Pribadi</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">NIK (16 Digit) *</label>
                    <div class="flex gap-1.5">
                      <input id="f_NIK" type="text" required minlength="16" maxlength="16" pattern="[0-9]{16}"
                        value="${escapeHtml(String(d['NIK'] || '').replace(/\D/g, '').slice(0, 16))}"
                        oninput="this.value = this.value.replace(/\D/g, '').slice(0, 16); formDraft55['NIK'] = this.value; if (this.value.length === 16) { const ada = (appData.pendudukAktif || []).some(r => String(r['NIK'] || '').replace(/\D/g, '') === this.value); if (ada) cariDataByNik(this.value); }"
                        placeholder="16 digit NIK"
                        class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono" />
                      <button type="button" onclick="cariDataByNik(document.getElementById('f_NIK')?.value)" title="Cari Data Warga by NIK"
                        class="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shrink-0 inline-flex items-center gap-1">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        <span>Cari</span>
                      </button>
                    </div>
                  </div>
                  <div class="lg:col-span-2">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Sesuai KTP/Akta *</label>
                    <input id="f_NAMA" type="text" required value="${escapeHtml(d['NAMA'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-bold" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Status Hubungan Dalam KK (SHDK) *</label>
                    ${renderSelectWithCustom('f_SHDK', 'SHDK', normalizeShdk(d['SHDK']), true)}
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Asal Penduduk</label>
                    ${renderSelectWithCustom('f_ASAL_PENDUDUK', 'ASAL_PENDUDUK', d['ASAL PENDUDUK'] || d['ASAL_PENDUDUK'] || 'Penduduk Asli')}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Status Penduduk</label>
                    <select id="f_STATUS_PENDUDUK" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-bold">
                      <option value="Aktif" ${(d['STATUS PENDUDUK'] || 'Aktif') === 'Aktif' ? 'selected' : ''}>Aktif</option>
                      <option value="Meninggal" ${d['STATUS PENDUDUK'] === 'Meninggal' ? 'selected' : ''}>Meninggal</option>
                      <option value="Pindah" ${d['STATUS PENDUDUK'] === 'Pindah' ? 'selected' : ''}>Pindah</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Masuk (Pendatang)</label>
                    <input id="f_TANGGAL_MASUK" type="date" value="${escapeHtml(toIsoDateInput(d['TANGGAL MASUK']))}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap Asal</label>
                    <input id="f_ALAMAT_LENGKAP_ASAL" type="text" value="${escapeHtml(d['ALAMAT LENGKAP ASAL'])}" placeholder="Alamat asal sebelum pindah ke Desa Bendo"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>

                  <div class="lg:col-span-4">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Catatan / Alamat Domisili Individu Saat Ini</label>
                    <input id="f_CATATAN" type="text" value="${escapeHtml(d['CATATAN'])}" placeholder="Sesuai KTP atau isi alamat domisili / catatan khusus individu"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Tempat Lahir *</label>
                    <input id="f_TEMPAT_LAHIR" type="text" required value="${escapeHtml(d['TEMPAT LAHIR'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Lahir *</label>
                    <input id="f_TANGGAL_LAHIR" type="date" required value="${escapeHtml(toIsoDateInput(d['TANGGAL LAHIR']))}" onchange="const u=calculateAge(this.value); document.getElementById('f_Umur').value=(u!==null?u:'')"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Umur (Otomatis)</label>
                    <input id="f_Umur" type="text" readonly value="${escapeHtml(getEffectiveUmur(d))}" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Jenis Kelamin *</label>
                    <select id="f_JENIS_KELAMIN" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                      <option value="LAKI-LAKI" ${normalizeJenisKelamin(d['JENIS KELAMIN']) === 'LAKI-LAKI' ? 'selected' : ''}>LAKI-LAKI</option>
                      <option value="PEREMPUAN" ${normalizeJenisKelamin(d['JENIS KELAMIN']) === 'PEREMPUAN' ? 'selected' : ''}>PEREMPUAN</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Akta Kelahiran</label>
                    <select id="f_AKTA_KELAHIRAN" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                      ${DEFAULT_MASTER_OPTIONS.AKTA_KELAHIRAN.map(a => `<option value="${a}" ${d['AKTA KELAHIRAN'] === a ? 'selected' : ''}>${a}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nomor Akta Kelahiran</label>
                    <input id="f_NOMOR_AKTA" type="text" value="${escapeHtml(d['NOMOR AKTA'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Golongan Darah</label>
                    ${renderSelectWithCustom('f_GOLONGAN_DARAH', 'GOLONGAN_DARAH', d['GOLONGAN DARAH'])}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Agama</label>
                    ${renderSelectWithCustom('f_AGAMA', 'AGAMA', d['AGAMA'])}
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Pendidikan Terakhir</label>
                    ${renderSelectWithCustom('f_PENDIDIKAN_AKHIR', 'PENDIDIKAN_AKHIR', d['PENDIDIKAN AKHIR'])}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Pekerjaan</label>
                    ${renderSelectWithCustom('f_PEKERJAAN', 'PEKERJAAN', d['PEKERJAAN'])}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Keterangan Pekerjaan</label>
                    <input id="f_KETERANGAN_PEKERJAAN" type="text" value="${escapeHtml(d['KETERANGAN PEKERJAAN'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">No. HP / WhatsApp</label>
                    <input id="f_NO_HP" type="text" value="${escapeHtml(d['NO. HP'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Status Perkawinan</label>
                    ${renderSelectWithCustom('f_STATUS_PERKAWINAN', 'STATUS_PERKAWINAN', d['STATUS PERKAWINAN'])}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Perkawinan</label>
                    <input id="f_TANGGAL_PERKAWINAN" type="date" value="${escapeHtml(d['TANGGAL PERKAWINAN'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Cerai (Tgl/Tahun)</label>
                    <input id="f_TANGGAL_CERAI" type="text" value="${escapeHtml(d['TANGGAL CERAI'])}" placeholder="YYYY-MM-DD atau Tahun" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nomor Akta Nikah / Cerai</label>
                    <input id="f_NOMOR_AKTA_NIKAH" type="text" value="${escapeHtml(d['NOMOR AKTA NIKAH/CERAI'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Ayah (Bisa pilih dari 1 KK)</label>
                    <input id="f_NAMA_AYAH" list="kkParentsList" type="text" value="${escapeHtml(d['NAMA AYAH'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Ibu (Bisa pilih dari 1 KK)</label>
                    <input id="f_NAMA_IBU" list="kkParentsList" type="text" value="${escapeHtml(d['NAMA IBU'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase" />
                    <datalist id="kkParentsList">
                      ${sameKKMembers.map(m => `<option value="${escapeHtml(m['NAMA'])}">${escapeHtml(m['SHDK'])}</option>`).join('')}
                    </datalist>
                  </div>

                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Luas Tanah Pekarangan (m2)</label>
                    <input id="f_LUAS_PEKARANGAN" type="text" inputmode="numeric" value="${escapeHtml(formatDigitSeparator(d['LUAS KEPEMILIKAN TANAH PEKARANGAN (m2)']))}" oninput="handleNumericInputMask(this)" placeholder="Contoh: 1.250" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Luas Tanah Sawah (m2)</label>
                    <input id="f_LUAS_SAWAH" type="text" inputmode="numeric" value="${escapeHtml(formatDigitSeparator(d['LUAS KEPEMILIKAN TANAH SAWAH (m2)']))}" oninput="handleNumericInputMask(this)" placeholder="Contoh: 5.000" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Kendaraan Roda 2 / 3 (Unit)</label>
                    <input id="f_RODA2" type="number" value="${escapeHtml(d['KEPEMILIKAN KENDARAAN RODA 2/3'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Kendaraan Roda 4 / Lebih (Unit)</label>
                    <input id="f_RODA4" type="number" value="${escapeHtml(d['KEPEMILIKAN KENDARAAN RODA 4/Lebih'])}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                </div>

                <!-- Dokumentasi Pribadi: Foto Individu & Berkas Pendukung (KTP/KK/Akta) -->
                <div class="pt-4 border-t border-slate-100">
                  <div class="text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-3">Dokumentasi Pribadi (Foto Individu & Berkas Pendukung)</div>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <!-- Foto Individu -->
                    <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center gap-4">
                      <img id="previewFotoIndividuImg" src="${escapeHtml(resolveDriveImageUrl(getIndividuPhotoRaw(d), 'user'))}" class="w-24 h-24 rounded-xl object-cover border border-slate-300 bg-white shrink-0" onerror="this.src='https://placehold.co/200x200/e2e8f0/475569?text=FOTO+WARGA'" />
                      <div class="flex-1 w-full space-y-2">
                        <div class="text-xs font-bold text-slate-800">Foto Individu ({NIK}.jpg)</div>
                        <input id="f_FOTO" type="text" readonly value="${escapeHtml(getIndividuPhotoRaw(d))}" placeholder="FOTO_INDIVIDU/..." class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-mono" />
                        <div class="flex flex-wrap gap-2">
                          <button type="button" onclick="openLiveCameraModal('FOTO_INDIVIDU')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                            <i class="fa-solid fa-camera"></i> Kamera Live
                          </button>
                          <label class="cursor-pointer px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold hover:bg-sky-700">
                            <i class="fa-solid fa-mobile-screen-button"></i> Kamera HP
                            <input type="file" accept="image/*" capture="user" onchange="handleFileInputPendudukPhoto(event, 'FOTO_INDIVIDU')" class="hidden" />
                          </label>
                          <label class="cursor-pointer px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100">
                            <i class="fa-solid fa-upload"></i> Pilih File
                            <input type="file" accept="image/*" onchange="handleFileInputPendudukPhoto(event, 'FOTO_INDIVIDU')" class="hidden" />
                          </label>
                        </div>
                      </div>
                    </div>

                    <!-- Berkas Pendukung -->
                    <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                      <div class="flex items-center justify-between gap-2">
                        <div class="text-xs font-bold text-slate-800">Berkas Pendukung Pribadi (KTP / KK / Akta)</div>
                        <label class="inline-flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shrink-0">
                          <i class="fa-solid fa-paperclip"></i> Unggah Berkas
                          <input type="file" multiple accept="image/*,.pdf" onchange="handleUploadBerkasPendukung(event)" class="hidden" />
                        </label>
                      </div>
                      <textarea id="f_FILE_PENDUKUNG" rows="3" readonly placeholder="BERKAS_PENDUKUNG/..." class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-mono">${escapeHtml(d['FILE_PENDUKUNG'])}</textarea>
                      ${(() => {
                        const listBerkas = String(d['FILE_PENDUKUNG'] || '').split(';').map(s => s.trim()).filter(Boolean);
                        if (!listBerkas.length) return '';
                        return `
                          <div class="space-y-1.5 pt-1">
                            ${listBerkas.map((fp, idx) => {
                              const normPath = normalizeBerkasPendukungPath(fp);
                              const fName = normPath.split('/').pop() || normPath;
                              return `
                                <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs">
                                  <button type="button" onclick="openBerkasPendukungPreview('${escapeHtml(normPath)}', 'Berkas #${idx + 1}')"
                                    class="truncate text-left font-medium text-slate-800 hover:text-emerald-700">
                                    <i class="fa-solid fa-paperclip text-emerald-600 mr-1"></i> Berkas #${idx + 1}: <span class="font-mono">${escapeHtml(fName)}</span>
                                  </button>
                                  <div class="flex items-center gap-1.5 shrink-0">
                                    <button type="button" onclick="openBerkasPendukungPreview('${escapeHtml(normPath)}', 'Berkas #${idx + 1}')"
                                      class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px]">Lihat</button>
                                    <button type="button" onclick="hapusItemBerkasPendukungForm(${idx})"
                                      class="px-2 py-0.5 rounded bg-rose-50 text-rose-600 font-bold text-[11px]">Hapus</button>
                                  </div>
                                </div>
                              `;
                            }).join('')}
                          </div>
                        `;
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              <!-- BLOK 3: KESEHATAN, BANTUAN SOSIAL, EKONOMI & USAHA MULTI-ITEM -->
              <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-emerald-800 border-b border-slate-100 pb-3">3. Jaminan Sosial, Bantuan & Ekonomi Usaha</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Jaminan Kesehatan</label>
                    ${renderSelectWithCustom('f_JAMINAN_KESEHATAN', 'JAMINAN_KESEHATAN', d['JAMINAN KESEHATAN'])}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Jamsostek / BPJS TK</label>
                    ${renderSelectWithCustom('f_JAMSOSTEK', 'JAMSOSTEK', d['JAMSOSTEK'])}
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Pendapatan / Bulan (Rp)</label>
                    <input id="f_PENDAPATAN" type="text" inputmode="numeric" value="${escapeHtml(formatDigitSeparator(d['PENDAPATAN/BULAN']))}" oninput="handleNumericInputMask(this)" placeholder="Contoh: 2.500.000" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-semibold" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Disabilitas</label>
                    ${renderSelectWithCustom('f_DISABILITAS', 'DISABILITAS', d['DISABILITAS'] || 'TIDAK ADA')}
                  </div>
                </div>

                <!-- Multi-Item Dinamis Bantuan Yang Pernah Didapat & Tahun Perolehan -->
                <div class="pt-2">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div>
                      <label class="text-xs font-bold text-slate-700">Bantuan Yang Pernah Didapat & Tahun Perolehan (Multi-Item)</label>
                      <p class="text-[11px] text-slate-500">Tahun bisa diisi tunggal (<strong>2024</strong>) atau rentang (<strong>2020-2022</strong> / <strong>2023-Sekarang</strong>).</p>
                    </div>
                    <button type="button" onclick="addBantuanItemRow()" class="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-600 hover:text-white shrink-0 self-start sm:self-auto">
                      + Tambah Item Bantuan
                    </button>
                  </div>
                  <datalist id="listJenisBantuanMaster">
                    <option value="PKH">
                    <option value="BPNT">
                    <option value="BLT DD">
                    <option value="BSU">
                    <option value="BST">
                    <option value="PIP">
                    <option value="KIP">
                    <option value="RTLH">
                    <option value="BANSOS PANGAN">
                    <option value="TIDAK MENDAPAT BANTUAN">
                  </datalist>
                  <div id="bantuanDynamicContainer" class="space-y-2">
                    ${bantuanNames.map((bName, idx) => `
                      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 bantuan-item-row">
                        <input type="text" list="listJenisBantuanMaster" value="${escapeHtml(bName)}" placeholder="Jenis Bantuan (mis: PKH / BPNT / BLT DD)" class="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase bantuan-nama" />
                        <input type="text" value="${escapeHtml(bantuanYears[idx] || '')}" placeholder="Tahun / Rentang (mis: 2024, 2020-2022, 2023-Sekarang)" class="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-300 text-xs bantuan-tahun" />
                        <button type="button" onclick="this.parentElement.remove()" class="sm:col-span-1 px-2 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-bold"><i class="fa-solid fa-trash"></i></button>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <!-- Multi-Item Dinamis Usaha/Ternak/Ikan -->
                <div class="pt-2">
                  <div class="flex items-center justify-between mb-2">
                    <label class="text-xs font-bold text-slate-700">Usaha / Ternak / Perikanan & Kapasitas/Jumlah (Multi-Item)</label>
                    <button type="button" onclick="addUsahaItemRow()" class="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-600 hover:text-white">
                      + Tambah Item Usaha
                    </button>
                  </div>
                  <div id="usahaDynamicContainer" class="space-y-2">
                    ${usahaNames.map((uName, idx) => `
                      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 usaha-item-row">
                        <input type="text" value="${escapeHtml(uName)}" placeholder="Jenis Usaha / Ternak / Ikan" class="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-300 text-xs usaha-nama" />
                        <input type="text" value="${escapeHtml(usahaCaps[idx] || '')}" placeholder="Kapasitas / Jumlah (mis: 5 Ekor)" class="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-300 text-xs usaha-kapasitas" />
                        <button type="button" onclick="this.parentElement.remove()" class="sm:col-span-1 px-2 py-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-bold"><i class="fa-solid fa-trash"></i></button>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>
            `}

            <!-- BLOK 4: ASET RUMAH, SANITASI, KENDARAAN, LISTRIK & GPS -->
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
              <div class="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-emerald-800">4. Aset Rumah, Sanitasi, Listrik & Koordinat GPS (Sinkron 1 KK)</h2>
                <button type="button" onclick="lockCurrentGpsToForm()" class="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold hover:bg-sky-600 hover:text-white">
                  <i class="fa-solid fa-crosshairs mr-1"></i> Kunci Koordinat GPS Sekarang
                </button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Status Kepemilikan Rumah</label>
                  ${renderSelectWithCustom('f_STATUS_RUMAH', 'STATUS_KEPEMILIKAN_RUMAH', d['STATUS KEPEMILIKAN RUMAH'])}
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Sumber Air Bersih</label>
                  ${renderSelectWithCustom('f_SUMBER_AIR', 'SUMBER_AIR_BERSIH', d['SUMBER AIR BERSIH'])}
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Kepemilikan Jamban</label>
                  ${renderSelectWithCustom('f_JAMBAN', 'KEPEMILIKAN_JAMBAN', d['KEPEMILIKAN JAMBAN'])}
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Daya Listrik</label>
                  ${renderSelectWithCustom('f_DAYA_LISTRIK', 'DAYA_LISTRIK', d['DAYA LISTRIK'])}
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Status Listrik</label>
                  ${renderSelectWithCustom('f_STATUS_LISTRIK', 'STATUS_LISTRIK', d['STATUS LISTRIK'])}
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Koordinat GPS (Lat, Lng)</label>
                  <input id="f_KOORDINAT_GPS" type="text" readonly tabindex="-1"
                    value="${escapeHtml(d['KOORDINAT_GPS'] || '')}"
                    placeholder="Terkunci otomatis saat ambil gambar"
                    onkeydown="return false;" onpaste="return false;"
                    class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-xs font-mono cursor-not-allowed select-none" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Akurasi GPS (Meter - Live / Terkunci)</label>
                  <input id="f_AKURASI_GPS_METER" type="text" readonly tabindex="-1"
                    value="${escapeHtml((uiState.currentGps && uiState.currentGps.acc !== undefined && uiState.currentGps.acc !== null && String(uiState.currentGps.acc).trim() !== '') ? String(uiState.currentGps.acc) : (d['AKURASI_GPS_METER'] || ''))}"                    placeholder="Mengikuti GPS Live"
                    onkeydown="return false;" onpaste="return false;"
                    class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-xs font-mono font-bold cursor-not-allowed select-none" />
                </div>
              </div>

              <!-- Dokumentasi Foto Rumah (Sinkron 1 KK) -->
              <div class="pt-4 border-t border-slate-100">
                <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center gap-4 max-w-2xl">
                  <img id="previewFotoRumahImg" src="${escapeHtml(resolveDriveImageUrl(d['FOTO RUMAH'], 'house'))}" class="w-full sm:w-44 h-28 rounded-xl object-cover border border-slate-300 bg-white shrink-0" onerror="this.src='https://placehold.co/400x260/e2e8f0/475569?text=FOTO+RUMAH'" />
                  <div class="flex-1 w-full space-y-2">
                    <div class="text-xs font-bold text-slate-800">Foto Rumah ({NO_KK}.jpg + Kunci GPS Saat Ambil Gambar)</div>
                    <div id="statusGpsFotoRumahText" class="${isGpsSiapFotoRumah() ? 'text-[11px] font-bold text-emerald-700' : 'text-[11px] font-bold text-rose-600'}">
                      ${escapeHtml(getInfoStatusGpsRumah())}
                    </div>
                    <input id="f_FOTO_RUMAH" type="text" readonly value="${escapeHtml(d['FOTO RUMAH'])}" placeholder="FOTO_RUMAH/..." class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-mono" />
                    <div class="flex flex-wrap gap-2">
                      <button id="btnKameraLiveRumah" type="button"
                        ${isGpsSiapFotoRumah() ? '' : 'disabled'}
                        onclick="if(!isGpsSiapFotoRumah()){ showToast(getInfoStatusGpsRumah(),'error'); return; } openLiveCameraModal('FOTO_RUMAH');"
                        class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 ${isGpsSiapFotoRumah() ? '' : 'opacity-40 cursor-not-allowed'}">
                        <i class="fa-solid fa-camera"></i> Kamera Live + GPS
                      </button>

                      <label id="btnKameraHpRumahLabel"
                        onclick="if(!isGpsSiapFotoRumah()){ event.preventDefault(); showToast(getInfoStatusGpsRumah(),'error'); }"
                        class="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 ${isGpsSiapFotoRumah() ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'}">
                        <i class="fa-solid fa-mobile-screen-button"></i> Kamera HP + GPS
                        <input id="inputKameraHpRumah" type="file" accept="image/*" capture="environment"
                          ${isGpsSiapFotoRumah() ? '' : 'disabled'}
                          onchange="handleFileInputPendudukPhoto(event, 'FOTO_RUMAH')" class="hidden" />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

            <!-- Submit Bar -->
            <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div class="text-xs text-slate-500">
                Pendata: <strong>${escapeHtml(currentUser.nama)}</strong> •
                ${isEditingKkMember
                  ? `<span class="text-sky-700 font-bold">Mode Draft Anggota KK: Simpan draft kembali ke tabel 1 KK terlebih dahulu.</span>`
                  : (appData.config.verifikasiPendudukAktif && !canUserVerifyPenduduk()
                    ? `<span class="text-amber-700 font-bold">Mode Verifikasi Aktif: Data akan masuk ke Antrean Verifikasi terlebih dahulu.</span>`
                    : `<span class="text-emerald-700 font-bold">Data langsung tersimpan ke tab ${SHEET_DB_ACTIVE}.</span>`)
                }
              </div>
              <div class="w-full sm:w-auto flex flex-col sm:flex-row gap-2">
                ${isEditingKkMember ? `
                  <button type="button" onclick="simpanDraftIndividuKe1KK()" class="w-full sm:w-auto px-6 py-3 rounded-xl bg-sky-600 text-white font-extrabold text-sm shadow-lg hover:bg-sky-700 transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-check-double"></i>
                    <span>Simpan Draft ke Tabel 1 KK</span>
                  </button>
                ` : `
                  <button type="submit" class="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-sm shadow-lg hover:bg-emerald-700 transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-cloud-arrow-up"></i>
                    <span>${uiState.inputMode === 'kk' ? `Simpan Semua (${uiState.kkMembersDraft.length} Anggota) ke Cloud` : 'Simpan Data Penduduk ke Cloud'}</span>
                  </button>
                `}
              </div>
            </div>
          </form>
        </div>
      `;
    }

    function renderMode1KKMembersTable() {
      return `
        <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-extrabold uppercase tracking-wider text-emerald-800">2. Daftar Anggota Dalam 1 Kartu Keluarga (${uiState.kkMembersDraft.length} Jiwa)</h2>
              <p class="text-[11px] text-slate-500">Setiap anggota otomatis mendapat kode unik 8 karakter (NO) & No Urut lanjutan. Klik <strong>Lengkapi / Edit 55 Kolom</strong> untuk mengisi detail per anggota.</p>
            </div>
            <button type="button" onclick="addKKMemberRow()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shrink-0 self-start sm:self-auto">
              + Tambah Anggota KK
            </button>
          </div>

          <!-- Tampilan Kartu Responsif untuk HP (Mobile < md) -->
          <div class="md:hidden space-y-3">
            ${uiState.kkMembersDraft.map((m, idx) => `
              <div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div class="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-mono font-extrabold">NO: ${escapeHtml(m['NO'])}</span>
                    <span class="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-mono font-bold">Urut: ${escapeHtml(m['No Urut'])}</span>
                  </div>
                  ${uiState.kkMembersDraft.length > 1 ? `
                    <button type="button" onclick="uiState.kkMembersDraft.splice(${idx},1); renderApp();" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">
                      <i class="fa-solid fa-trash"></i>
                    </button>
                  ` : ''}
                </div>
                <div class="grid grid-cols-1 gap-2.5">
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">NIK (16 Digit)</label>
                    <input type="text" maxlength="16" value="${escapeHtml(m['NIK'])}" oninput="uiState.kkMembersDraft[${idx}]['NIK']=this.value.trim()" placeholder="16 Digit NIK"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" />
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Lengkap</label>
                    <input type="text" value="${escapeHtml(m['NAMA'])}" oninput="uiState.kkMembersDraft[${idx}]['NAMA']=this.value.toUpperCase()" placeholder="NAMA LENGKAP"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs uppercase font-bold" />
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jenis Kelamin</label>
                      <select onchange="uiState.kkMembersDraft[${idx}]['JENIS KELAMIN']=this.value" class="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs">
                        <option value="LAKI-LAKI" ${normalizeJenisKelamin(m['JENIS KELAMIN']) === 'LAKI-LAKI' ? 'selected' : ''}>LAKI-LAKI</option>
                        <option value="PEREMPUAN" ${normalizeJenisKelamin(m['JENIS KELAMIN']) === 'PEREMPUAN' ? 'selected' : ''}>PEREMPUAN</option>
                      </select>
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tgl Lahir</label>
                      <input type="date" value="${escapeHtml(toIsoDateInput(m['TANGGAL LAHIR']))}" onchange="uiState.kkMembersDraft[${idx}]['TANGGAL LAHIR']=this.value; const u=calculateAge(this.value); if(u!==null) uiState.kkMembersDraft[${idx}]['Umur']=String(u);"
                        class="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                    </div>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">SHDK</label>
                      <select onchange="uiState.kkMembersDraft[${idx}]['SHDK']=this.value" class="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs">
                        ${DEFAULT_MASTER_OPTIONS.SHDK.map(s => `<option value="${s}" ${m['SHDK'] === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pekerjaan</label>
                      <input type="text" value="${escapeHtml(m['PEKERJAAN'])}" oninput="uiState.kkMembersDraft[${idx}]['PEKERJAAN']=this.value.toUpperCase()"
                        class="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs" />
                    </div>
                  </div>
                </div>
                <div class="pt-1">
                  <button type="button" onclick="lengkapiIndividuDariKK(${idx})" class="w-full py-2.5 px-3 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-pen-to-square"></i> Lengkapi / Edit Detail 55 Kolom
                  </button>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Tampilan Tabel untuk Tablet & Komputer (Desktop >= md) -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                  <th class="p-2.5">Urut / NO</th>
                  <th class="p-2.5">NIK (16 Digit)</th>
                  <th class="p-2.5">Nama Lengkap</th>
                  <th class="p-2.5">JK</th>
                  <th class="p-2.5">Tgl Lahir</th>
                  <th class="p-2.5">SHDK</th>
                  <th class="p-2.5">Pekerjaan</th>
                  <th class="p-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${uiState.kkMembersDraft.map((m, idx) => `
                  <tr class="border-b border-slate-100 hover:bg-slate-50/70">
                    <td class="p-2 text-[11px] font-mono">
                      <div class="font-bold text-slate-700">#${escapeHtml(m['No Urut'])}</div>
                      <div class="text-emerald-700 font-bold">${escapeHtml(m['NO'])}</div>
                    </td>
                    <td class="p-2"><input type="text" maxlength="16" value="${escapeHtml(m['NIK'])}" oninput="uiState.kkMembersDraft[${idx}]['NIK']=this.value.trim()" class="w-36 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono" /></td>
                    <td class="p-2"><input type="text" value="${escapeHtml(m['NAMA'])}" oninput="uiState.kkMembersDraft[${idx}]['NAMA']=this.value.toUpperCase()" class="w-44 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs uppercase font-bold" /></td>
                    <td class="p-2">
                      <select onchange="uiState.kkMembersDraft[${idx}]['JENIS KELAMIN']=this.value" class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                        <option value="LAKI-LAKI" ${normalizeJenisKelamin(m['JENIS KELAMIN']) === 'LAKI-LAKI' ? 'selected' : ''}>LAKI-LAKI</option>
                        <option value="PEREMPUAN" ${normalizeJenisKelamin(m['JENIS KELAMIN']) === 'PEREMPUAN' ? 'selected' : ''}>PEREMPUAN</option>
                      </select>
                    </td>
                    <td class="p-2"><input type="date" value="${escapeHtml(toIsoDateInput(m['TANGGAL LAHIR']))}" onchange="uiState.kkMembersDraft[${idx}]['TANGGAL LAHIR']=this.value; const u=calculateAge(this.value); if(u!==null) uiState.kkMembersDraft[${idx}]['Umur']=String(u);" class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs" /></td>
                    <td class="p-2">
                      <select onchange="uiState.kkMembersDraft[${idx}]['SHDK']=this.value" class="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                        ${DEFAULT_MASTER_OPTIONS.SHDK.map(s => `<option value="${s}" ${m['SHDK'] === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </td>
                    <td class="p-2"><input type="text" value="${escapeHtml(m['PEKERJAAN'])}" oninput="uiState.kkMembersDraft[${idx}]['PEKERJAAN']=this.value.toUpperCase()" class="w-36 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" /></td>
                    <td class="p-2 text-right space-x-1 whitespace-nowrap">
                      <button type="button" onclick="lengkapiIndividuDariKK(${idx})" class="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold hover:bg-sky-600 hover:text-white transition">
                        <i class="fa-solid fa-pen-to-square mr-1"></i> Lengkapi 55 Kolom
                      </button>
                      ${uiState.kkMembersDraft.length > 1 ? `<button type="button" onclick="uiState.kkMembersDraft.splice(${idx},1); renderApp();" class="px-2 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:text-white"><i class="fa-solid fa-trash"></i></button>` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function addKKMemberRow() {
      const baseUrut = getNextNoUrut();
      const maxDraftUrut = uiState.kkMembersDraft.reduce((max, item) => {
        const n = parseInt(String(item['No Urut'] || '').replace(/[^\d]/g, ''), 10);
        return !isNaN(n) && n > max ? n : max;
      }, baseUrut - 1);
      const nextMemberUrut = maxDraftUrut + 1;
      const pendingMasuk = window.__pendingMutasiMasuk || null;

      uiState.kkMembersDraft.push(normalizePendudukRow({
        'NO': generateUniqueNo8(),
        'No Urut': String(nextMemberUrut),
        'KK': document.getElementById('f_KK')?.value.trim() || formDraft55['KK'] || '',
        'DUSUN': document.getElementById('f_DUSUN')?.value || formDraft55['DUSUN'] || (pendingMasuk ? pendingMasuk.dusun : ''),
        'RT/RW': document.getElementById('f_RTRW')?.value || formDraft55['RT/RW'] || (pendingMasuk ? pendingMasuk.rtrw : ''),
        'SHDK': 'ANAK',
        'JENIS KELAMIN': 'LAKI-LAKI',
        ...(pendingMasuk ? {
          'ASAL PENDUDUK': 'Penduduk Pendatang',
          'ASAL_PENDUDUK': 'Penduduk Pendatang',
          'STATUS PENDUDUK': 'Aktif',
          'STATUS_PENDUDUK': 'Aktif',
          'STATUS KEPENDUDUKAN': 'Penduduk Pendatang',
          'TANGGAL MASUK': pendingMasuk.tgl,
          'DESA ASAL': pendingMasuk.desaAsal,
          'KECAMATAN ASAL': pendingMasuk.kecAsal,
          'KAB/KOTA ASAL': pendingMasuk.kabAsal,
          'PROVINSI ASAL': pendingMasuk.provAsal,
          'ALAMAT LENGKAP ASAL': pendingMasuk.rekapAsal
        } : {})
      }, nextMemberUrut));
      renderApp();
    }

    function syncSharedFieldsToFormDraft() {
      const fKk = document.getElementById('f_KK');
      if (fKk) formDraft55['KK'] = fKk.value.trim();
      const fDusun = document.getElementById('f_DUSUN');
      if (fDusun) formDraft55['DUSUN'] = fDusun.value.trim();
      const fRtrw = document.getElementById('f_RTRW');
      if (fRtrw) formDraft55['RT/RW'] = fRtrw.value.trim();
      const fRumah = document.getElementById('f_STATUS_RUMAH');
      if (fRumah) formDraft55['STATUS KEPEMILIKAN RUMAH'] = fRumah.value;
      const fFotoRumah = document.getElementById('f_FOTO_RUMAH');
      if (fFotoRumah) formDraft55['FOTO RUMAH'] = fFotoRumah.value;
      const fAir = document.getElementById('f_SUMBER_AIR');
      if (fAir) formDraft55['SUMBER AIR BERSIH'] = fAir.value;
      const fJamban = document.getElementById('f_JAMBAN');
      if (fJamban) formDraft55['KEPEMILIKAN JAMBAN'] = fJamban.value;
      const fDaya = document.getElementById('f_DAYA_LISTRIK');
      if (fDaya) formDraft55['DAYA LISTRIK'] = fDaya.value;
      const fStatusListrik = document.getElementById('f_STATUS_LISTRIK');
      if (fStatusListrik) formDraft55['STATUS LISTRIK'] = fStatusListrik.value;
      const fGps = document.getElementById('f_KOORDINAT_GPS');
      if (fGps) formDraft55['KOORDINAT_GPS'] = fGps.value;
      const fAcc = document.getElementById('f_AKURASI_GPS_METER');
      if (fAcc) formDraft55['AKURASI_GPS_METER'] = fAcc.value;
    }

    function toDmyDateFormat(val) {
      const s = String(val || '').trim();
      if (!s) return '';
      const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (mIso) {
        return `${mIso[3]}-${mIso[2]}-${mIso[1]}`;
      }
      return s;
    }

    function collectCurrentIndividualFormDraft() {
      syncSharedFieldsToFormDraft();
      const bantuanRows = Array.from(document.querySelectorAll('.bantuan-item-row'));
      const bNames = [];
      const bYears = [];
      bantuanRows.forEach(row => {
        const n = row.querySelector('.bantuan-nama')?.value.trim().toUpperCase();
        const t = row.querySelector('.bantuan-tahun')?.value.trim();
        if (n) {
          bNames.push(n);
          bYears.push(t || (n === 'TIDAK MENDAPAT BANTUAN' ? '0' : '-'));
        }
      });

      const usahaRows = Array.from(document.querySelectorAll('.usaha-item-row'));
      const uNames = [];
      const uCaps = [];
      usahaRows.forEach(row => {
        const n = row.querySelector('.usaha-nama')?.value.trim();
        const c = row.querySelector('.usaha-kapasitas')?.value.trim();
        if (n) {
          uNames.push(n);
          uCaps.push(c || '-');
        }
      });

      const fotoInd = document.getElementById('f_FOTO')?.value || formDraft55['FOTO'] || '';
      const asalVal = document.getElementById('f_ASAL_PENDUDUK')?.value || formDraft55['ASAL PENDUDUK'] || formDraft55['ASAL_PENDUDUK'] || 'Penduduk Asli';
      const statusVal = document.getElementById('f_STATUS_PENDUDUK')?.value || formDraft55['STATUS PENDUDUK'] || formDraft55['STATUS_PENDUDUK'] || 'Aktif';

      return normalizePendudukRow({
        ...formDraft55,
        'NIK': document.getElementById('f_NIK')?.value.trim() || formDraft55['NIK'] || '',
        'NAMA': (document.getElementById('f_NAMA')?.value.trim() || formDraft55['NAMA'] || '').toUpperCase(),
        'SHDK': document.getElementById('f_SHDK')?.value || formDraft55['SHDK'] || 'ANAK',
        'ASAL PENDUDUK': asalVal,
        'ASAL_PENDUDUK': asalVal,
        'STATUS KEPENDUDUKAN': asalVal,
        'STATUS PENDUDUK': statusVal,
        'STATUS_PENDUDUK': statusVal,
        'TANGGAL MASUK': toDmyDateFormat(document.getElementById('f_TANGGAL_MASUK')?.value || formDraft55['TANGGAL MASUK'] || ''),
        'ALAMAT LENGKAP ASAL': document.getElementById('f_ALAMAT_LENGKAP_ASAL')?.value.trim() || formDraft55['ALAMAT LENGKAP ASAL'] || '',
        'CATATAN': document.getElementById('f_CATATAN')?.value.trim() || formDraft55['CATATAN'] || '',
        'TEMPAT LAHIR': (document.getElementById('f_TEMPAT_LAHIR')?.value.trim() || formDraft55['TEMPAT LAHIR'] || '').toUpperCase(),
        'TANGGAL LAHIR': toDmyDateFormat(document.getElementById('f_TANGGAL_LAHIR')?.value || formDraft55['TANGGAL LAHIR'] || ''),
        'JENIS KELAMIN': document.getElementById('f_JENIS_KELAMIN')?.value || formDraft55['JENIS KELAMIN'] || 'LAKI-LAKI',
        'AKTA KELAHIRAN': document.getElementById('f_AKTA_KELAHIRAN')?.value || formDraft55['AKTA KELAHIRAN'] || '',
        'NOMOR AKTA': document.getElementById('f_NOMOR_AKTA')?.value.trim() || formDraft55['NOMOR AKTA'] || '',
        'GOLONGAN DARAH': document.getElementById('f_GOLONGAN_DARAH')?.value || formDraft55['GOLONGAN DARAH'] || '',
        'AGAMA': document.getElementById('f_AGAMA')?.value || formDraft55['AGAMA'] || '',
        'PENDIDIKAN AKHIR': document.getElementById('f_PENDIDIKAN_AKHIR')?.value || formDraft55['PENDIDIKAN AKHIR'] || '',
        'PEKERJAAN': document.getElementById('f_PEKERJAAN')?.value || formDraft55['PEKERJAAN'] || '',
        'KETERANGAN PEKERJAAN': document.getElementById('f_KETERANGAN_PEKERJAAN')?.value.trim() || formDraft55['KETERANGAN PEKERJAAN'] || '',
        'NO. HP': document.getElementById('f_NO_HP')?.value.trim() || formDraft55['NO. HP'] || '',
        'STATUS PERKAWINAN': document.getElementById('f_STATUS_PERKAWINAN')?.value || formDraft55['STATUS PERKAWINAN'] || '',
        'TANGGAL PERKAWINAN': toDmyDateFormat(document.getElementById('f_TANGGAL_PERKAWINAN')?.value || formDraft55['TANGGAL PERKAWINAN'] || ''),
        'TANGGAL CERAI': document.getElementById('f_TANGGAL_CERAI')?.value.trim() || formDraft55['TANGGAL CERAI'] || '',
        'NOMOR AKTA NIKAH/CERAI': document.getElementById('f_NOMOR_AKTA_NIKAH')?.value.trim() || formDraft55['NOMOR AKTA NIKAH/CERAI'] || '',
        'NAMA AYAH': (document.getElementById('f_NAMA_AYAH')?.value.trim() || formDraft55['NAMA AYAH'] || '').toUpperCase(),
        'NAMA IBU': (document.getElementById('f_NAMA_IBU')?.value.trim() || formDraft55['NAMA IBU'] || '').toUpperCase(),
        'LUAS KEPEMILIKAN TANAH PEKARANGAN (m2)': document.getElementById('f_LUAS_PEKARANGAN') ? unformatDigitSeparator(document.getElementById('f_LUAS_PEKARANGAN').value) : unformatDigitSeparator(formDraft55['LUAS KEPEMILIKAN TANAH PEKARANGAN (m2)'] || ''),
        'LUAS KEPEMILIKAN TANAH SAWAH (m2)': document.getElementById('f_LUAS_SAWAH') ? unformatDigitSeparator(document.getElementById('f_LUAS_SAWAH').value) : unformatDigitSeparator(formDraft55['LUAS KEPEMILIKAN TANAH SAWAH (m2)'] || ''),
        'KEPEMILIKAN KENDARAAN RODA 2/3': document.getElementById('f_RODA2') ? document.getElementById('f_RODA2').value : (formDraft55['KEPEMILIKAN KENDARAAN RODA 2/3'] || ''),
        'KEPEMILIKAN KENDARAAN RODA 4/Lebih': document.getElementById('f_RODA4') ? document.getElementById('f_RODA4').value : (formDraft55['KEPEMILIKAN KENDARAAN RODA 4/Lebih'] || ''),
        'JAMINAN KESEHATAN': document.getElementById('f_JAMINAN_KESEHATAN')?.value || formDraft55['JAMINAN KESEHATAN'] || '',
        'JAMSOSTEK': document.getElementById('f_JAMSOSTEK')?.value || formDraft55['JAMSOSTEK'] || '',
        'BANTUAN YANG PERNAH DI DAPAT': bantuanRows.length ? bNames.join('; ') : (document.getElementById('f_BANTUAN')?.value.trim() || formDraft55['BANTUAN YANG PERNAH DI DAPAT'] || ''),
        'TAHUN': bantuanRows.length ? bYears.join('; ') : (document.getElementById('f_TAHUN_BANTUAN')?.value.trim() || formDraft55['TAHUN'] || ''),
        'PENDAPATAN/BULAN': document.getElementById('f_PENDAPATAN') ? unformatDigitSeparator(document.getElementById('f_PENDAPATAN').value) : unformatDigitSeparator(formDraft55['PENDAPATAN/BULAN'] || ''),
        'DISABILITAS': document.getElementById('f_DISABILITAS')?.value.trim() || formDraft55['DISABILITAS'] || '',
        'USAHA/TERNAK/IKAN': usahaRows.length ? uNames.join('; ') : (formDraft55['USAHA/TERNAK/IKAN'] || ''),
        'KAPASITAS/JUMLAH': usahaRows.length ? uCaps.join('; ') : (formDraft55['KAPASITAS/JUMLAH'] || ''),
        'FOTO': fotoInd,
        'FOTO INDIVIDU': fotoInd,
        'FILE_PENDUKUNG': document.getElementById('f_FILE_PENDUKUNG')?.value.trim() || formDraft55['FILE_PENDUKUNG'] || '',
        'NAMA PENDATA': currentUser ? currentUser.nama : (formDraft55['NAMA PENDATA'] || ''),
        'TANGGAL PENDATAAN': toDmyDateFormat(new Date().toISOString().slice(0, 10))
      });
    }

    function lengkapiIndividuDariKK(idx) {
      const m = uiState.kkMembersDraft[idx];
      if (!m) return;
      syncSharedFieldsToFormDraft();
      const merged = normalizePendudukRow({
        ...formDraft55,
        ...m,
        'KK': formDraft55['KK'] || m['KK'] || '',
        'DUSUN': formDraft55['DUSUN'] || m['DUSUN'] || '',
        'RT/RW': formDraft55['RT/RW'] || m['RT/RW'] || '',
        'NO': m['NO'] || generateUniqueNo8(),
        'No Urut': m['No Urut'] || String(getNextNoUrut() + idx)
      });
      uiState.kkMembersDraft[idx] = merged;
      uiState.editingKkMemberIdx = idx;
      formDraft55 = JSON.parse(JSON.stringify(merged));
      uiState.inputMode = 'individu';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function simpanDraftIndividuKe1KK() {
      const idx = uiState.editingKkMemberIdx;
      const updatedMember = collectCurrentIndividualFormDraft();
      if (idx !== null && uiState.kkMembersDraft[idx]) {
        uiState.kkMembersDraft[idx] = updatedMember;
      }
      uiState.editingKkMemberIdx = null;
      uiState.inputMode = 'kk';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Draft anggota "${updatedMember['NAMA'] || 'Anggota KK'}" disimpan ke daftar 1 KK. Klik "Simpan Semua ke Cloud" setelah seluruh anggota selesai.`, 'success');
    }

    async function upsertPendudukAtomicKeGas(recordsToSave, houseSyncPayload = null) {
      const res = await sendToGasBackend({
        action: 'upsertPenduduk',
        sheetName: SHEET_DB_ACTIVE,
        records: recordsToSave,
        houseSync: houseSyncPayload
      }, true);

      // Terapkan balik No Urut & NO final yang ditetapkan server (LockService) ke state lokal
      if (res && res.status === 'success' && Array.isArray(res.savedRecords)) {
        res.savedRecords.forEach(srvRec => {
          const idx = appData.pendudukAktif.findIndex(p => String(p['NIK']).trim() === String(srvRec['NIK']).trim());
          if (idx !== -1) {
            appData.pendudukAktif[idx]['No Urut'] = srvRec['No Urut'];
            appData.pendudukAktif[idx]['NO'] = srvRec['NO'];
          }
        });
        if (typeof saveLocalCache === 'function') saveLocalCache();
      }
      return res;
    }

    async function submitFormPenduduk55(e) {
      e.preventDefault();
      if (typeof canUserAksesInput55Kolom === 'function' && !canUserAksesInput55Kolom()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses Input 55/Update Penduduk.', 'error');
        return;
      }
      if (uiState.inputMode === 'individu' && uiState.editingKkMemberIdx !== null) {
        simpanDraftIndividuKe1KK();
        return;
      }

      syncSharedFieldsToFormDraft();
      const kk = formDraft55['KK'];
      const sharedHouseGps = {
        'KK': kk,
        'DUSUN': formDraft55['DUSUN'],
        'RT/RW': formDraft55['RT/RW'],
        'STATUS KEPEMILIKAN RUMAH': formDraft55['STATUS KEPEMILIKAN RUMAH'],
        'FOTO RUMAH': formDraft55['FOTO RUMAH'],
        'SUMBER AIR BERSIH': formDraft55['SUMBER AIR BERSIH'],
        'KEPEMILIKAN JAMBAN': formDraft55['KEPEMILIKAN JAMBAN'],
        'DAYA LISTRIK': formDraft55['DAYA LISTRIK'],
        'STATUS LISTRIK': formDraft55['STATUS LISTRIK'],
        'KOORDINAT_GPS': formDraft55['KOORDINAT_GPS'],
        'AKURASI_GPS_METER': formDraft55['AKURASI_GPS_METER'],
        'NAMA PENDATA': currentUser.nama,
        'TANGGAL PENDATAAN': toDmyDateFormat(new Date().toISOString().slice(0, 10))
      };

      const recordsToSave = [];
      let runningUrut = getNextNoUrut();

      if (uiState.inputMode === 'kk') {
        for (const m of uiState.kkMembersDraft) {
          if (!m['NIK'] || !m['NAMA']) continue;
          const existing = appData.pendudukAktif.find(p => String(p['NIK']) === String(m['NIK']).trim());
          const assignedUrut = existing && existing['No Urut'] ? existing['No Urut'] : (m['No Urut'] || String(runningUrut++));
          const assignedNo = existing && existing['NO'] ? existing['NO'] : (m['NO'] || generateUniqueNo8());
          const asalVal = m['ASAL PENDUDUK'] || m['ASAL_PENDUDUK'] || 'Penduduk Asli';
          const statusVal = m['STATUS PENDUDUK'] || m['STATUS_PENDUDUK'] || 'Aktif';
          recordsToSave.push(normalizePendudukRow({
            ...m,
            ...sharedHouseGps,
            'TANGGAL LAHIR': toDmyDateFormat(m['TANGGAL LAHIR']),
            'TANGGAL MASUK': toDmyDateFormat(m['TANGGAL MASUK']),
            'TANGGAL PERKAWINAN': toDmyDateFormat(m['TANGGAL PERKAWINAN']),
            'ASAL PENDUDUK': asalVal,
            'ASAL_PENDUDUK': asalVal,
            'STATUS KEPENDUDUKAN': asalVal,
            'STATUS PENDUDUK': statusVal,
            'STATUS_PENDUDUK': statusVal,
            'NO': assignedNo,
            'No Urut': assignedUrut
          }, assignedUrut));
        }
      } else {
        const singleDraft = collectCurrentIndividualFormDraft();
        const existing = appData.pendudukAktif.find(p => String(p['NIK']) === String(singleDraft['NIK']).trim());
        const assignedUrut = existing && existing['No Urut'] ? existing['No Urut'] : (singleDraft['No Urut'] || String(runningUrut));
        const assignedNo = existing && existing['NO'] ? existing['NO'] : (singleDraft['NO'] || generateUniqueNo8());
        const asalVal = singleDraft['ASAL PENDUDUK'] || singleDraft['ASAL_PENDUDUK'] || 'Penduduk Asli';
        const statusVal = singleDraft['STATUS PENDUDUK'] || singleDraft['STATUS_PENDUDUK'] || 'Aktif';
        recordsToSave.push(normalizePendudukRow({
          ...singleDraft,
          ...sharedHouseGps,
          'ASAL PENDUDUK': asalVal,
          'ASAL_PENDUDUK': asalVal,
          'STATUS KEPENDUDUKAN': asalVal,
          'STATUS PENDUDUK': statusVal,
          'STATUS_PENDUDUK': statusVal,
          'NO': assignedNo,
          'No Urut': assignedUrut
        }, assignedUrut));
      }

      if (!recordsToSave.length) {
        showToast('Minimal 1 data warga dengan NIK dan Nama wajib diisi.', 'error');
        return;
      }

      // Cek apakah harus masuk Antrean Verifikasi
      if (appData.config.verifikasiPendudukAktif && !canUserVerifyPenduduk()) {
        const revId = window.__revisiVerifikasiId || '';
        for (const rec of recordsToSave) {
          const oldData = appData.pendudukAktif.find(p => String(p['NIK']) === String(rec['NIK'])) || null;
          const revIdx = revId
            ? appData.antreanVerifikasiPenduduk.findIndex(v => v.id === revId && String(v.nik) === String(rec['NIK']))
            : -1;
          if (revIdx !== -1) {
            appData.antreanVerifikasiPenduduk[revIdx] = {
              ...appData.antreanVerifikasiPenduduk[revIdx],
              tanggalPengajuan: new Date().toISOString(),
              dataBaru: rec,
              status: 'MENUNGGU',
              catatanVerifikator: '',
              tanggalRevisi: ''
            };
          } else {
            appData.antreanVerifikasiPenduduk.unshift({
              id: 'VER-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
              tanggalPengajuan: new Date().toISOString(),
              pengaju: currentUser.nama,
              jenisPerubahan: oldData ? 'UPDATE_DATA' : 'INPUT_BARU',
              nik: rec['NIK'],
              nama: rec['NAMA'],
              dataLama: oldData,
              dataBaru: rec,
              status: 'MENUNGGU',
              catatanVerifikator: ''
            });
          }
        }
        window.__revisiVerifikasiId = '';
        stopGpsWatch();
        activeTab = 'master_penduduk';
        renderApp();
        await syncAppStateTabs({ APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk });
        showToast(revId ? 'Perbaikan berhasil diajukan ulang ke Antrean Verifikasi!' : 'Data dikirim ke Antrean Verifikasi (APP_VERIFIKASI_PENDUDUK)!', 'info');
        return;
      }

      // Sinkronkan 8 kolom rumah tangga ke seluruh anggota dalam 1 KK
      const syncHouseColumns = [
        'FOTO RUMAH',
        'STATUS KEPEMILIKAN RUMAH',
        'SUMBER AIR BERSIH',
        'KEPEMILIKAN JAMBAN',
        'DAYA LISTRIK',
        'STATUS LISTRIK',
        'KOORDINAT_GPS',
        'AKURASI_GPS_METER'
      ];
      const kkMembersAll = appData.pendudukAktif.filter(p => String(p['KK'] || '').trim() === kk);
      const houseSyncValues = {};
      if (kkMembersAll.length > 0) {
        syncHouseColumns.forEach(col => {
          const valToSync = (sharedHouseGps[col] && String(sharedHouseGps[col]).trim() !== '')
            ? String(sharedHouseGps[col]).trim()
            : ((kkMembersAll.find(m => m[col] && String(m[col]).trim() !== '') || {})[col] || '');
          if (valToSync) {
            houseSyncValues[col] = valToSync;
            kkMembersAll.forEach(m => {
              m[col] = valToSync;
            });
          }
        });
      }

      const pendingMutasi = window.__pendingMutasiMasuk || null;
      const isKelahiranBaru = !uiState.editingNik && !pendingMutasi && recordsToSave.some(r => String(r['ASAL PENDUDUK'] || '').toUpperCase().includes('KELAHIRAN'));
      const isPendatangBaru = !uiState.editingNik && !isKelahiranBaru && (Boolean(pendingMutasi) || recordsToSave.some(r => {
        const a = String(r['ASAL PENDUDUK'] || '').toUpperCase();
        return a.includes('PENDATANG') || a.includes('MASUK');
      }));

      // Pastikan setiap anggota pada alur Mutasi Masuk memiliki tanggal masuk & alamat asal yang seragam
      if (pendingMutasi) {
        recordsToSave.forEach(r => {
          r['ASAL PENDUDUK'] = 'Penduduk Pendatang';
          r['ASAL_PENDUDUK'] = 'Penduduk Pendatang';
          r['STATUS PENDUDUK'] = 'Aktif';
          r['STATUS_PENDUDUK'] = 'Aktif';
          r['TANGGAL MASUK'] = pendingMutasi.tgl || r['TANGGAL MASUK'] || new Date().toISOString().slice(0, 10);
          r['DESA ASAL'] = pendingMutasi.desaAsal || r['DESA ASAL'] || '';
          r['KECAMATAN ASAL'] = pendingMutasi.kecAsal || r['KECAMATAN ASAL'] || '';
          r['KAB/KOTA ASAL'] = pendingMutasi.kabAsal || r['KAB/KOTA ASAL'] || '';
          r['PROVINSI ASAL'] = pendingMutasi.provAsal || r['PROVINSI ASAL'] || '';
          r['ALAMAT LENGKAP ASAL'] = pendingMutasi.rekapAsal || r['ALAMAT LENGKAP ASAL'] || '';
        });
      }

      // OPTIMISTIC UI UPDATE: langsung perbarui appData.pendudukAktif & cache lokal agar perubahan seketika tampil
      recordsToSave.forEach(rec => {
        const nikKey = String(rec['NIK'] || '').trim();
        if (!nikKey) return;
        const existIdx = appData.pendudukAktif.findIndex(p => String(p['NIK'] || '').trim() === nikKey);
        if (existIdx !== -1) {
          appData.pendudukAktif[existIdx] = { ...appData.pendudukAktif[existIdx], ...rec };
        } else {
          appData.pendudukAktif.push(rec);
        }
      });
      if (typeof saveLocalCache === 'function') saveLocalCache();

      stopGpsWatch();
      uiState.editingNik = null;
      if (pendingMutasi) {
        window.__pendingMutasiMasuk = null;
        uiState.mutasiSubTab = 'masuk';
        uiState.mutasiPage = 1;
        activeTab = 'mutasi_penduduk';
      } else {
        activeTab = 'master_penduduk';
      }
      renderApp();

      // Sinkronisasi di belakang layar (non-blocking UI)
      if (isKelahiranBaru || isPendatangBaru) {
        sendToGasBackend({
          action: 'prosesMutasiWeb',
          jenisMutasi: isKelahiranBaru ? 'KELAHIRAN' : 'MUTASI MASUK',
          pendata: currentUser.nama,
          tglDilaporkan: (pendingMutasi && pendingMutasi.tgl) || new Date().toISOString().slice(0, 10),
          asal: pendingMutasi ? {
            desa: pendingMutasi.desaAsal,
            kec: pendingMutasi.kecAsal,
            kab: pendingMutasi.kabAsal,
            prov: pendingMutasi.provAsal
          } : { desa: recordsToSave[0]['ALAMAT LENGKAP ASAL'] || '' },
          records: recordsToSave,
          houseSync: { kk, values: houseSyncValues }
        }, true).then(() => {
          if (isPendatangBaru && typeof syncMutasiMasukDariSheet === 'function') {
            syncMutasiMasukDariSheet(true);
          }
          showToast(`${recordsToSave.length} warga baru tersimpan di ${SHEET_DB_ACTIVE} & tab ${isKelahiranBaru ? 'LAHIR' : 'MUTASI MASUK'}!`, 'success');
        }).catch(() => {});
      } else {
        showToast(`Perubahan ditampilkan! Menyinkronkan ${recordsToSave.length} data ke ${SHEET_DB_ACTIVE}...`, 'info');
        upsertPendudukAtomicKeGas(recordsToSave, { kk, values: houseSyncValues }).then(() => {
          showToast(`${recordsToSave.length} data penduduk tersimpan aman (anti-tindih) ke ${SHEET_DB_ACTIVE}!`, 'success');
        }).catch(() => {});
      }
    }