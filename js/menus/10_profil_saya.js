    /*************************************************************************
     * 18. MODUL PROFIL SAYA (SINKRON FOTO {NIK}.jpg KE USERS, STRUKTUR & DB)
     *************************************************************************/
    function renderProfilSayaView() {
      const userPhoto = resolveDriveImageUrl(currentUser.foto || `FOTO_INDIVIDU/${currentUser.nik}.jpg`, 'user');
      return `
        <div class="max-w-4xl mx-auto space-y-6">
          <div class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center gap-6">
            <div class="flex flex-col items-center shrink-0">
              <img src="${escapeHtml(userPhoto)}" alt="Foto Profil" class="w-28 h-28 rounded-2xl object-cover border-2 border-emerald-500 bg-slate-100" />
              <div class="mt-2.5 flex flex-col gap-1.5 w-36">
                <label class="cursor-pointer px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 text-center">
                  <i class="fa-solid fa-image mr-1"></i> Pilih File
                  <input type="file" accept="image/*" onchange="uploadFotoProfilSaya(event)" class="hidden" />
                </label>
                <label class="cursor-pointer px-3 py-1.5 rounded-xl bg-sky-600 text-white text-[11px] font-bold hover:bg-sky-700 text-center">
                  <i class="fa-solid fa-mobile-screen-button mr-1"></i> Kamera HP
                  <input type="file" accept="image/*" capture="user" onchange="uploadFotoProfilSaya(event)" class="hidden" />
                </label>
                <button type="button" onclick="openFotoLiveProfilModal()" class="px-3 py-1.5 rounded-xl bg-violet-600 text-white text-[11px] font-bold hover:bg-violet-700 text-center">
                  <i class="fa-solid fa-camera mr-1"></i> Foto Live (AF)
                </button>
              </div>
            </div>
            <div class="space-y-1.5 text-center sm:text-left">
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">${escapeHtml(currentUser.role)}</span>
              <h1 class="text-2xl font-extrabold text-slate-900">${escapeHtml(currentUser.nama)}</h1>
              <p class="text-sm font-semibold text-slate-600">${escapeHtml(currentUser.jabatan || '-')}</p>
              <p class="text-xs font-mono text-slate-500">Username: ${escapeHtml(currentUser.username)} • NIK: ${escapeHtml(currentUser.nik || '-')}</p>
              <p class="text-xs text-emerald-700 font-semibold"><i class="fa-solid fa-map-pin mr-1"></i> ${escapeHtml(formatUserScopeSummary(currentUser))}</p>
            </div>
          </div>

          <!-- Form Ubah Kata Sandi -->
          <form onsubmit="submitUbahPasswordSaya(event)" class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <h2 class="text-base font-extrabold text-slate-900">Ubah Kata Sandi Akun Pribadi</h2>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Kata Sandi Lama *</label>
                <input id="pwdOld" type="password" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Kata Sandi Baru *</label>
                <input id="pwdNew" type="password" required minlength="3" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Konfirmasi Sandi Baru *</label>
                <input id="pwdConfirm" type="password" required minlength="3" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
              Simpan Kata Sandi Baru ke APP_USERS
            </button>
          </form>
        </div>
      `;
    }

    async function uploadFotoProfilSaya(event) {
      const file = event.target.files[0];
      if (!file) return;
      const compressed = await compressImageFile(file, 600, 0.8);
      await simpanDataUrlFotoProfilSaya(compressed);
      if (event.target) event.target.value = '';
    }

    async function simpanDataUrlFotoProfilSaya(compressedDataUrl) {
      if (!compressedDataUrl) return;
      const nik = String(currentUser.nik || currentUser.username || '').trim();
      const fileName = `${nik}.jpg`;
      if (typeof showToast === 'function') {
        showToast('Mengunggah & menyinkronkan foto profil...', 'info');
      }

      const up = await uploadFileToDriveGas('FOTO_INDIVIDU', fileName, compressedDataUrl, 'image/jpeg');
      if (!up || up.status === 'error') {
        showToast(up?.message || 'Gagal mengunggah foto ke Google Drive.', 'error');
        return;
      }

      currentUser.foto = up.relativePath;
      const uIdx = appData.users.findIndex(u => String(u.id) === String(currentUser.id));
      if (uIdx !== -1) appData.users[uIdx].foto = up.relativePath;

      // Sinkronkan juga ke APP_STRUKTUR & PENDATAAN 2023 jika NIK cocok
      if (Array.isArray(appData.strukturDesa)) {
        appData.strukturDesa.forEach(s => {
          if (String(s.nik) === nik) s.foto = up.relativePath;
        });
      }
      let dbChanged = false;
      let wargaUpdated = null;
      if (Array.isArray(appData.pendudukAktif)) {
        appData.pendudukAktif.forEach(p => {
          if (String(p['NIK']) === nik) {
            p['FOTO'] = up.relativePath;
            p['FOTO INDIVIDU'] = up.relativePath;
            dbChanged = true;
            wargaUpdated = p;
          }
        });
      }

      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      await syncAppStateTabs({ APP_USERS: appData.users, APP_STRUKTUR: appData.strukturDesa }, true);

      // Update baris warga di database penduduk jika ditemukan
      if (dbChanged && wargaUpdated) {
        if (typeof sendToGasBackend === 'function') {
          await sendToGasBackend({
            action: 'upsertPenduduk',
            sheetName: (typeof SHEET_DB_ACTIVE !== 'undefined' ? SHEET_DB_ACTIVE : 'PENDATAAN 2023'),
            records: [wargaUpdated]
          });
        } else if (typeof fullSyncPendudukKeGas === 'function') {
          await fullSyncPendudukKeGas(true);
        }
      }

      showToast(`Foto profil berhasil diunggah ke ${up.relativePath} & disinkronkan ke Database!`, 'success');
    }

    // State & Modal Kamera Live (AF) Khusus Foto Profil
    window.__profilLiveStream = null;
    window.__profilLiveFacing = 'user';
    window.__profilLiveCapturedDataUrl = '';

    function stopProfilLiveCamera() {
      if (window.__profilLiveStream) {
        try {
          window.__profilLiveStream.getTracks().forEach(t => t.stop());
        } catch (_) {}
        window.__profilLiveStream = null;
      }
    }

    function closeFotoLiveProfilModal() {
      stopProfilLiveCamera();
      window.__profilLiveCapturedDataUrl = '';
      if (typeof closeGlobalModal === 'function') closeGlobalModal();
    }

    async function startProfilLiveCamera() {
      stopProfilLiveCamera();
      const video = document.getElementById('profilLiveVideo');
      const statusEl = document.getElementById('profilLiveStatus');
      if (!video) return;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (statusEl) statusEl.textContent = 'Browser tidak mendukung kamera live. Gunakan tombol Kamera HP atau Pilih File.';
        return;
      }

      try {
        if (statusEl) statusEl.textContent = 'Membuka kamera live...';
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: window.__profilLiveFacing },
            width: { ideal: 640 },
            height: { ideal: 640 }
          },
          audio: false
        });
        window.__profilLiveStream = stream;
        video.srcObject = stream;
        await video.play();
        if (statusEl) statusEl.textContent = 'Kamera aktif (AF). Posisikan wajah lalu tekan Ambil Foto.';
      } catch (err) {
        if (statusEl) statusEl.textContent = 'Gagal membuka kamera live. Pastikan izin kamera sudah diberikan.';
        console.warn('Kamera live profil error:', err);
      }
    }

    function switchProfilLiveCamera() {
      window.__profilLiveFacing = window.__profilLiveFacing === 'user' ? 'environment' : 'user';
      startProfilLiveCamera();
    }

    function captureProfilLivePhoto() {
      const video = document.getElementById('profilLiveVideo');
      const preview = document.getElementById('profilLivePreview');
      const btnSave = document.getElementById('btnSaveProfilLive');
      const btnCapture = document.getElementById('btnCaptureProfilLive');
      const btnRetake = document.getElementById('btnRetakeProfilLive');
      if (!video || !preview) return;

      const canvas = document.createElement('canvas');
      const maxSize = 600;
      const vw = video.videoWidth || 600;
      const vh = video.videoHeight || 600;
      const ratio = Math.min(maxSize / vw, maxSize / vh, 1);
      canvas.width = Math.round(vw * ratio);
      canvas.height = Math.round(vh * ratio);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      window.__profilLiveCapturedDataUrl = dataUrl;
      preview.src = dataUrl;
      preview.classList.remove('hidden');
      video.classList.add('hidden');
      if (btnSave) btnSave.classList.remove('hidden');
      if (btnRetake) btnRetake.classList.remove('hidden');
      if (btnCapture) btnCapture.classList.add('hidden');
    }

    function retakeProfilLivePhoto() {
      const video = document.getElementById('profilLiveVideo');
      const preview = document.getElementById('profilLivePreview');
      const btnSave = document.getElementById('btnSaveProfilLive');
      const btnCapture = document.getElementById('btnCaptureProfilLive');
      const btnRetake = document.getElementById('btnRetakeProfilLive');
      window.__profilLiveCapturedDataUrl = '';
      if (preview) preview.classList.add('hidden');
      if (video) video.classList.remove('hidden');
      if (btnSave) btnSave.classList.add('hidden');
      if (btnRetake) btnRetake.classList.add('hidden');
      if (btnCapture) btnCapture.classList.remove('hidden');
    }

    async function saveProfilLivePhoto() {
      if (!window.__profilLiveCapturedDataUrl) return;
      const dataUrl = window.__profilLiveCapturedDataUrl;
      closeFotoLiveProfilModal();
      await simpanDataUrlFotoProfilSaya(dataUrl);
    }

    function openFotoLiveProfilModal() {
      window.__profilLiveCapturedDataUrl = '';
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">Foto Live Profil (AF)</h3>
          <button type="button" onclick="closeFotoLiveProfilModal()" class="p-2 rounded-xl text-slate-400 hover:text-slate-700">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="p-5 space-y-4">
          <div class="relative rounded-2xl overflow-hidden bg-slate-900 aspect-square max-h-80 mx-auto flex items-center justify-center">
            <video id="profilLiveVideo" autoplay playsinline muted class="w-full h-full object-cover"></video>
            <img id="profilLivePreview" alt="Preview Foto" class="hidden w-full h-full object-cover" />
          </div>
          <p id="profilLiveStatus" class="text-xs text-center text-slate-500">Menyiapkan kamera...</p>
          <div class="flex flex-wrap justify-center gap-2">
            <button type="button" onclick="switchProfilLiveCamera()" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
              <i class="fa-solid fa-rotate mr-1"></i> Putar Kamera
            </button>
            <button id="btnCaptureProfilLive" type="button" onclick="captureProfilLivePhoto()" class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold">
              <i class="fa-solid fa-camera mr-1"></i> Ambil Foto
            </button>
            <button id="btnRetakeProfilLive" type="button" onclick="retakeProfilLivePhoto()" class="hidden px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold">
              <i class="fa-solid fa-arrow-rotate-left mr-1"></i> Ulangi
            </button>
            <button id="btnSaveProfilLive" type="button" onclick="saveProfilLivePhoto()" class="hidden px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              <i class="fa-solid fa-check mr-1"></i> Simpan Foto
            </button>
          </div>
        </div>
      `;
      openGlobalModal(html);
      setTimeout(() => startProfilLiveCamera(), 150);
    }

    async function submitUbahPasswordSaya(e) {
      e.preventDefault();
      const oldP = document.getElementById('pwdOld').value;
      const newP = document.getElementById('pwdNew').value;
      const confP = document.getElementById('pwdConfirm').value;

      if (String(oldP) !== String(currentUser.password)) {
        showToast('Kata sandi lama tidak sesuai!', 'error');
        return;
      }
      if (newP !== confP) {
        showToast('Konfirmasi kata sandi baru tidak cocok!', 'error');
        return;
      }
      currentUser.password = newP;
      const idx = appData.users.findIndex(u => u.id === currentUser.id);
      if (idx !== -1) appData.users[idx].password = newP;
      await syncAppStateTabs({ APP_USERS: appData.users });
      showToast('Kata sandi berhasil diperbarui di APP_USERS!', 'success');
      e.target.reset();
    }

