    /*************************************************************************
     * 18. MODUL PROFIL SAYA (SINKRON FOTO {NIK}.jpg KE USERS, STRUKTUR & DB)
     *************************************************************************/
    function renderProfilSayaView() {
      const userPhoto = resolveDriveImageUrl(currentUser.foto || `FOTO_INDIVIDU/${currentUser.nik}.jpg`, 'user');
      return `
        <div class="max-w-4xl mx-auto space-y-6">
          <div class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center gap-6">
            <div class="relative">
              <img src="${escapeHtml(userPhoto)}" alt="Foto Profil" class="w-28 h-28 rounded-2xl object-cover border-2 border-emerald-500 bg-slate-100" />
              <label class="mt-2 block text-center cursor-pointer px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                <i class="fa-solid fa-camera mr-1"></i> Ganti Foto
                <input type="file" accept="image/*" onchange="uploadFotoProfilSaya(event)" class="hidden" />
              </label>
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
      const nik = currentUser.nik || currentUser.username;
      const fileName = `${nik}.jpg`;
      const up = await uploadFileToDriveGas('FOTO_INDIVIDU', fileName, compressed, 'image/jpeg');

      currentUser.foto = up.relativePath;
      const uIdx = appData.users.findIndex(u => u.id === currentUser.id);
      if (uIdx !== -1) appData.users[uIdx].foto = up.relativePath;

      // Sinkronkan juga ke APP_STRUKTUR & PENDATAAN 2023 jika NIK cocok
      appData.strukturDesa.forEach(s => {
        if (String(s.nik) === String(nik)) s.foto = up.relativePath;
      });
      let dbChanged = false;
      appData.pendudukAktif.forEach(p => {
        if (String(p['NIK']) === String(nik)) {
          p['FOTO'] = up.relativePath;
          p['FOTO INDIVIDU'] = up.relativePath;
          dbChanged = true;
        }
      });

      renderApp();
      await syncAppStateTabs({ APP_USERS: appData.users, APP_STRUKTUR: appData.strukturDesa }, true);
      if (dbChanged) await fullSyncPendudukKeGas(true);
      showToast(`Foto profil berhasil diunggah ke ${up.relativePath} & disinkronkan!`, 'success');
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

