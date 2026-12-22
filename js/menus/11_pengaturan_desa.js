    /*************************************************************************
     * 19. MODUL PENGATURAN DESA (MODE CLOUD, IDENTITAS, LOGIN THEME, WILAYAH,
     *     MISTAR PARAGRAF INTERAKTIF 0-16 CM, & MANAJEMEN AKUN HAK AKSES)
     *************************************************************************/
    function renderPengaturanView() {
      return `
        <div class="space-y-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <h1 class="text-xl font-extrabold text-slate-900">Pengaturan Sistem & Konfigurasi Cloud Desa</h1>
            <p class="text-xs text-slate-500 mt-0.5">Kelola koneksi Google Apps Script, tema halaman login, master wilayah, editor template surat, dan hak akses pengguna.</p>

            <div class="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100">
              <button type="button" onclick="uiState.pengaturanSubTab='mode_cloud'; renderApp();"
                class="px-3.5 py-2 rounded-xl text-xs font-bold ${uiState.pengaturanSubTab === 'mode_cloud' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
                1. Mode Database & Cloud
              </button>
              <button type="button" onclick="uiState.pengaturanSubTab='identitas_login'; renderApp();"
                class="px-3.5 py-2 rounded-xl text-xs font-bold ${uiState.pengaturanSubTab === 'identitas_login' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
                2. Identitas Desa & Tema Login
              </button>
              <button type="button" onclick="uiState.pengaturanSubTab='wilayah'; renderApp();"
                class="px-3.5 py-2 rounded-xl text-xs font-bold ${uiState.pengaturanSubTab === 'wilayah' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
                3. Master Wilayah (APP_WILAYAH)
              </button>
              <button type="button" onclick="uiState.pengaturanSubTab='template_surat'; renderApp();"
                class="px-3.5 py-2 rounded-xl text-xs font-bold ${uiState.pengaturanSubTab === 'template_surat' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
                4. Editor Template & Mistar Surat
              </button>
              <button type="button" onclick="uiState.pengaturanSubTab='akun_akses'; renderApp();"
                class="px-3.5 py-2 rounded-xl text-xs font-bold ${uiState.pengaturanSubTab === 'akun_akses' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
                5. Manajemen Akun & Hak Akses
              </button>
            </div>
          </div>

          ${uiState.pengaturanSubTab === 'mode_cloud' ? renderPengaturanModeCloud() : ''}
          ${uiState.pengaturanSubTab === 'identitas_login' ? renderPengaturanIdentitasLogin() : ''}
          ${uiState.pengaturanSubTab === 'wilayah' ? renderPengaturanWilayah() : ''}
          ${uiState.pengaturanSubTab === 'template_surat' ? renderPengaturanTemplateSurat() : ''}
          ${uiState.pengaturanSubTab === 'akun_akses' ? renderPengaturanAkunAkses() : ''}
        </div>
      `;
    }

    function renderPengaturanModeCloud() {
      const cfg = appData.config;
      return `
        <div class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">Manajemen Mode Database & Sinkronisasi Cloud-First</h2>
              <p class="text-xs text-slate-500">Status Aktif Saat Ini: <strong class="text-emerald-700">${cfg.modeAplikasi === 'REAL' ? 'MODE REAL (GOOGLE SHEETS CLOUD)' : 'MODE DEMO LOKAL'}</strong></p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" onclick="aktifkanModeRealCloud()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow">
                <i class="fa-solid fa-cloud-arrow-down mr-1"></i> Hubungkan & Tarik Data Google Sheets (Mode REAL)
              </button>
              <button type="button" onclick="aktifkanModeDemo50KK()" class="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400">
                <i class="fa-solid fa-flask mr-1"></i> Reset ke Mode Demo (50 KK Lengkap)
              </button>
              <button type="button" onclick="kosongkanDataUntukReal()" class="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-600 hover:text-white">
                Kosongkan Data (Mulai Penggunaan Real)
              </button>
            </div>
          </div>

          <!-- Toggle Fitur Verifikasi Input / Update Penduduk -->
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <div class="text-sm font-extrabold text-slate-900">Fitur Verifikasi Input / Update Data Penduduk</div>
              <div class="text-xs text-slate-500">Jika aktif, input/perubahan oleh operator non-verifikator masuk ke <strong>APP_VERIFIKASI_PENDUDUK</strong> sebelum masuk ke <strong>${SHEET_DB_ACTIVE}</strong>.</div>
            </div>
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" ${cfg.verifikasiPendudukAktif ? 'checked' : ''} onchange="toggleVerifikasiPendudukSetting(this.checked)" class="w-5 h-5 rounded text-emerald-600" />
              <span class="text-xs font-extrabold ${cfg.verifikasiPendudukAktif ? 'text-emerald-700' : 'text-slate-500'}">${cfg.verifikasiPendudukAktif ? 'AKTIF' : 'NONAKTIF'}</span>
            </label>
          </div>
        </div>
      `;
    }

    async function aktifkanModeRealCloud() {
      appData.config.modeAplikasi = 'REAL';
      saveLocalCache();
      await loadFromGasBackend(true);
      await syncAppStateTabs({ APP_CONFIG: appData.config }, true);
      renderApp();
    }

    function aktifkanModeDemo50KK() {
      appData.config.modeAplikasi = 'DEMO';
      generate50KKDemoPenduduk();
      renderApp();
      showToast('Mode Demo aktif dengan 50 KK lengkap (150 jiwa)!', 'info');
    }

    function kosongkanDataUntukReal() {
      appData.config.modeAplikasi = 'REAL';
      appData.pendudukAktif = [];
      appData.pendudukPindah = [];
      appData.pendudukMeninggal = [];
      appData.riwayatMutasi = [];
      appData.antreanVerifikasiPenduduk = [];
      saveLocalCache();
      renderApp();
      showToast('Cache data penduduk dikosongkan dan siap untuk Mode REAL.', 'success');
    }

    async function toggleVerifikasiPendudukSetting(val) {
      appData.config.verifikasiPendudukAktif = val;
      renderApp();
      await syncAppStateTabs({ APP_CONFIG: appData.config });
      showToast(`Fitur verifikasi data penduduk ${val ? 'DIAKTIFKAN' : 'DINONAKTIFKAN'}.`, 'info');
    }

    function renderPengaturanIdentitasLogin() {
      const cfg = appData.config;
      const th = cfg.loginTheme || getDefaultConfig().loginTheme;
      const gradients = [
        { label: 'Emerald Teal Desa (Default)', val: 'from-emerald-900 via-teal-800 to-slate-900' },
        { label: 'Biru Pemerintahan Klasik', val: 'from-blue-950 via-sky-900 to-slate-900' },
        { label: 'Hijau Nusantara Gelap', val: 'from-green-950 via-emerald-900 to-zinc-900' },
        { label: 'Indigo Modern', val: 'from-indigo-950 via-slate-900 to-emerald-950' }
      ];

      return `
        <form onsubmit="saveIdentitasDanLoginTheme(event)" class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <h2 class="text-base font-extrabold text-slate-900 border-b pb-3">Identitas Desa, Koneksi GAS & Kustomisasi Tampilan Halaman Login</h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold mb-1">Nama Kabupaten</label>
              <input id="cfgKab" type="text" value="${escapeHtml(cfg.kabupaten)}" class="w-full px-3 py-2 rounded-xl border text-xs uppercase" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Nama Kecamatan</label>
              <input id="cfgKec" type="text" value="${escapeHtml(cfg.kecamatan)}" class="w-full px-3 py-2 rounded-xl border text-xs uppercase" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Nama Desa</label>
              <input id="cfgDesa" type="text" value="${escapeHtml(cfg.namaDesa)}" class="w-full px-3 py-2 rounded-xl border text-xs uppercase font-bold" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Kode Kemendagri</label>
              <input id="cfgKode" type="text" value="${escapeHtml(cfg.kodeKemendagri)}" class="w-full px-3 py-2 rounded-xl border text-xs font-mono" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Posisi Navigasi Default</label>
              <select id="cfgNavMode" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                <option value="sidebar" ${cfg.navMode === 'sidebar' ? 'selected' : ''}>Mode Sidebar (Kiri)</option>
                <option value="topbar" ${cfg.navMode === 'topbar' ? 'selected' : ''}>Mode Topbar 2 Baris (Atas)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Upload Logo Desa</label>
              <input id="cfgLogoFile" type="file" accept="image/*" class="w-full text-xs" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold mb-1">Alamat Kantor Desa</label>
              <input id="cfgAlamat" type="text" value="${escapeHtml(cfg.alamatKantor)}" class="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Jam Layanan</label>
              <input id="cfgJam" type="text" value="${escapeHtml(cfg.jamLayanan)}" class="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
          </div>

          <!-- Koneksi GAS & Drive -->
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">URL Web App Google Apps Script (Code.gs)</label>
              <input id="cfgGasUrl" type="url" required value="${escapeHtml(cfg.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL)}" class="w-full px-3 py-2 rounded-xl border text-xs font-mono bg-white" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">ID Folder Utama Google Drive</label>
              <input id="cfgDriveId" type="text" required value="${escapeHtml(cfg.driveMainFolderId || DEFAULT_DRIVE_MAIN_FOLDER_ID)}" class="w-full px-3 py-2 rounded-xl border text-xs font-mono bg-white" />
            </div>
          </div>

          <!-- Kustomisasi Halaman Login -->
          <div class="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-4">
            <h3 class="text-sm font-extrabold text-emerald-900">Kustomisasi Tampilan Halaman Login (Tersinkron ke APP_CONFIG)</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold mb-1">Tema Warna Gradasi Panel Login</label>
                <select id="thGrad" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                  ${gradients.map(g => `<option value="${g.val}" ${th.gradientClass === g.val ? 'selected' : ''}>${g.label}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold mb-1">Warna Aksen Tombol Login</label>
                <input id="thAccent" type="color" value="${escapeHtml(th.accentColor || '#059669')}" class="w-full h-9 px-2 py-1 rounded-xl border bg-white" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold mb-1">Judul Sambutan Login</label>
                <input id="thTitle" type="text" value="${escapeHtml(th.welcomeTitle)}" class="w-full px-3 py-2 rounded-xl border text-xs bg-white" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold mb-1">Subjudul / Deskripsi Sambutan</label>
                <input id="thSub" type="text" value="${escapeHtml(th.welcomeSubtitle)}" class="w-full px-3 py-2 rounded-xl border text-xs bg-white" />
              </div>
              <div>
                <label class="block text-xs font-bold mb-1">Unggah Gambar Banner Samping Login (Opsional)</label>
                <input id="thBannerFile" type="file" accept="image/*" class="w-full text-xs" />
              </div>
              <div>
                <label class="block text-xs font-bold mb-1">Teks Catatan Footer Login</label>
                <input id="thFooter" type="text" value="${escapeHtml(th.footerNote)}" class="w-full px-3 py-2 rounded-xl border text-xs bg-white" />
              </div>
            </div>
          </div>

          <button type="submit" class="px-6 py-3 rounded-xl bg-emerald-600 text-white text-xs font-extrabold hover:bg-emerald-700 shadow">
            Simpan Seluruh Identitas & Tema Login ke Cloud
          </button>
        </form>
      `;
    }

    function compressTransparentLogoFile(file, maxSize = 300, quality = 0.85) {
      return new Promise((resolve, reject) => {
        const isPngOrWebp = /image\/(png|webp)/i.test(file.type) || /\.(png|webp)$/i.test(file.name || '');
        const reader = new FileReader();
        reader.onload = function (e) {
          const img = new Image();
          img.onload = function () {
            let w = img.width;
            let h = img.height;
            if (w > maxSize || h > maxSize) {
              if (w > h) {
                h = Math.round((h * maxSize) / w);
                w = maxSize;
              } else {
                w = Math.round((w * maxSize) / h);
                h = maxSize;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (isPngOrWebp) {
              ctx.clearRect(0, 0, w, h);
              ctx.drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL('image/png'));
            } else {
              ctx.drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL('image/jpeg', quality));
            }
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    async function saveIdentitasDanLoginTheme(e) {
      e.preventDefault();
      appData.config.kabupaten = document.getElementById('cfgKab').value.trim().toUpperCase();
      appData.config.kecamatan = document.getElementById('cfgKec').value.trim().toUpperCase();
      appData.config.namaDesa = document.getElementById('cfgDesa').value.trim().toUpperCase();
      appData.config.kodeKemendagri = document.getElementById('cfgKode').value.trim();
      appData.config.navMode = document.getElementById('cfgNavMode').value;
      appData.config.alamatKantor = document.getElementById('cfgAlamat').value.trim();
      appData.config.jamLayanan = document.getElementById('cfgJam').value.trim();
      appData.config.gasWebAppUrl = document.getElementById('cfgGasUrl').value.trim() || DEFAULT_GAS_WEB_APP_URL;
      appData.config.driveMainFolderId = document.getElementById('cfgDriveId').value.trim() || DEFAULT_DRIVE_MAIN_FOLDER_ID;

      let previewLogoOverride = '';
      let previewBannerOverride = '';
      let uploadWarnings = [];

      // 1. Upload Logo PNG ke Google Drive (hanya simpan ke APP_CONFIG jika sukses)
      const logoFile = document.getElementById('cfgLogoFile')?.files[0];
      if (logoFile) {
        const logoDataUrl = await compressTransparentLogoFile(logoFile, 300, 0.85);
        if (typeof uploadFileToDriveGas === 'function') {
          try {
            const upLogo = await uploadFileToDriveGas('BERKAS_PENDUKUNG', 'LOGO_DESA.png', logoDataUrl, 'image/png');
            if (upLogo && upLogo.status === 'success' && (upLogo.url || upLogo.fileId || upLogo.relativePath)) {
              // Prioritaskan URL thumbnail Drive langsung agar logo instan di halaman login (bahkan di mode samaran)
              const directLogoUrl = upLogo.fileId
                ? `https://drive.google.com/thumbnail?id=${upLogo.fileId}&sz=w600`
                : (upLogo.url && upLogo.url.startsWith('http') ? upLogo.url : upLogo.relativePath);
              appData.config.logoDesa = directLogoUrl;
            } else {
              previewLogoOverride = logoDataUrl;
              uploadWarnings.push('Logo gagal diunggah ke Google Drive; nilai APP_CONFIG tidak diubah agar ukuran data tetap aman.');
            }
          } catch (err) {
            console.warn('Upload logo ke Drive gagal:', err);
            previewLogoOverride = logoDataUrl;
            uploadWarnings.push('Logo gagal diunggah ke Google Drive; nilai APP_CONFIG tidak diubah agar ukuran data tetap aman.');
          }
        } else {
          uploadWarnings.push('Fungsi upload Drive belum tersedia; logo tidak disimpan ke APP_CONFIG untuk menghindari payload besar.');
        }
      }

      // 2. Upload Banner Login ke Google Drive jika dipilih (hanya simpan ke APP_CONFIG jika sukses)
      const bannerFile = document.getElementById('thBannerFile')?.files[0];
      let bannerImg = appData.config.loginTheme.bannerImage || '';
      if (bannerFile) {
        const bannerDataUrl = await compressImageFile(bannerFile, 900, 0.72);
        if (typeof uploadFileToDriveGas === 'function') {
          try {
            const upBanner = await uploadFileToDriveGas('BERKAS_PENDUKUNG', 'BANNER_LOGIN.jpg', bannerDataUrl, 'image/jpeg');
            if (upBanner && upBanner.status === 'success' && (upBanner.url || upBanner.fileId || upBanner.relativePath)) {
              // Prioritaskan URL thumbnail Drive langsung agar banner instan di halaman login
              bannerImg = upBanner.fileId
                ? `https://drive.google.com/thumbnail?id=${upBanner.fileId}&sz=w1000`
                : (upBanner.url && upBanner.url.startsWith('http') ? upBanner.url : upBanner.relativePath);
            } else {
              previewBannerOverride = bannerDataUrl;
              uploadWarnings.push('Banner gagal diunggah ke Google Drive; banner di APP_CONFIG tidak diubah.');
            }
          } catch (err) {
            console.warn('Upload banner ke Drive gagal:', err);
            previewBannerOverride = bannerDataUrl;
            uploadWarnings.push('Banner gagal diunggah ke Google Drive; banner di APP_CONFIG tidak diubah.');
          }
        } else {
          uploadWarnings.push('Fungsi upload Drive belum tersedia; banner tidak disimpan ke APP_CONFIG untuk menghindari payload besar.');
        }
      }

      appData.config.loginTheme = {
        gradientClass: document.getElementById('thGrad').value,
        accentColor: document.getElementById('thAccent').value,
        welcomeTitle: document.getElementById('thTitle').value.trim(),
        welcomeSubtitle: document.getElementById('thSub').value.trim(),
        bannerImage: bannerImg,
        footerNote: document.getElementById('thFooter').value.trim()
      };

      // Simpan pratinjau sementara di memori jika upload gagal, tanpa memasukkan ke appData.config
      window.__tempLoginPreview = {
        logoDesa: previewLogoOverride,
        bannerImage: previewBannerOverride
      };

      renderApp();
      const syncRes = await syncAppStateTabs({ APP_CONFIG: appData.config });

      if (uploadWarnings.length > 0) {
        showToast(uploadWarnings.join(' '), 'warning');
      } else if (syncRes && syncRes.status === 'success') {
        showToast('Identitas desa & tema halaman login tersimpan ke Cloud (APP_CONFIG)!', 'success');
      } else {
        showToast('Tersimpan di lokal, namun sinkronisasi Cloud belum berhasil.', 'warning');
      }
    }

    function renderPengaturanWilayah() {
      return `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onsubmit="tambahMasterWilayah(event)" class="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
            <h3 class="text-base font-extrabold text-slate-900">Tambah Dusun / RW / Daftar RT</h3>
            <div>
              <label class="block text-xs font-bold mb-1">Nama Dusun *</label>
              <input id="wilDusun" type="text" required placeholder="Contoh: DUSUN BENDO" class="w-full px-3 py-2 rounded-xl border text-xs uppercase" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Nomor RW *</label>
              <input id="wilRw" type="text" required placeholder="Contoh: 001" class="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Daftar RT/RW (Pisahkan dengan koma) *</label>
              <input id="wilRtList" type="text" required placeholder="001/001, 002/001, 003/001" class="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
              Simpan Wilayah ke APP_WILAYAH
            </button>
          </form>

          <div class="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
            <h3 class="text-base font-extrabold text-slate-900">Daftar Master Wilayah Desa (${appData.wilayah.length} Kelompok RW)</h3>
            ${appData.wilayah.map((w, idx) => `
              <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div class="text-sm font-extrabold text-slate-900">${escapeHtml(w.dusun)} • RW ${escapeHtml(w.rw)}</div>
                  <div class="text-xs text-slate-600 mt-0.5">Daftar RT/RW: <strong>${escapeHtml((w.rtList || []).join(', '))}</strong></div>
                </div>
                <button type="button" onclick="hapusMasterWilayah(${idx})" class="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:text-white">Hapus</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    async function tambahMasterWilayah(e) {
      e.preventDefault();
      const dusun = document.getElementById('wilDusun').value.trim().toUpperCase();
      const rw = document.getElementById('wilRw').value.trim();
      const rtList = document.getElementById('wilRtList').value.split(',').map(s => s.trim()).filter(Boolean);
      appData.wilayah.push({ dusun, rw, rtList });
      renderApp();
      await syncAppStateTabs({ APP_WILAYAH: appData.wilayah });
      showToast('Wilayah baru berhasil disimpan ke APP_WILAYAH!', 'success');
    }

    async function hapusMasterWilayah(idx) {
      appData.wilayah.splice(idx, 1);
      renderApp();
      await syncAppStateTabs({ APP_WILAYAH: appData.wilayah });
      showToast('Wilayah dihapus dari APP_WILAYAH.', 'info');
    }

    // Editor Template Surat & Mistar Paragraf Interaktif 0-16 cm (Mouse & Touch)
    function renderPengaturanTemplateSurat() {
      if (!uiState.editingTemplateId && appData.templateSurat.length > 0) {
        uiState.editingTemplateId = appData.templateSurat[0].id;
      }
      const tpl = appData.templateSurat.find(t => t.id === uiState.editingTemplateId) || appData.templateSurat[0];
      const firstCm = tpl ? (parseFloat(tpl.firstLineIndentCm) || 0) : 1.25;
      const hangCm = tpl ? (parseFloat(tpl.hangingIndentCm) || 0) : 0;

      setTimeout(() => initInteractiveRulerDrag(), 0);

      return `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Daftar Template Kiri (4 Kolom) -->
          <div class="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-extrabold text-slate-900">Daftar Template Surat</h3>
              <button type="button" onclick="createNewTemplateSurat()" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Template Baru</button>
            </div>
            <div class="space-y-2">
              ${appData.templateSurat.map(t => `
                <div onclick="uiState.editingTemplateId='${t.id}'; renderApp();"
                  class="p-3 rounded-xl border cursor-pointer transition ${tpl && tpl.id === t.id ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-200 hover:bg-slate-50'}">
                  <div class="text-xs font-extrabold text-slate-900">${escapeHtml(t.nama)}</div>
                  <div class="text-[11px] text-slate-500">Kode: ${escapeHtml(t.kodeKlasifikasi)} • ${t.isNikah ? 'Formulir Nikah N1-N4' : 'Surat Umum'}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Editor & Mistar Interaktif Kanan (8 Kolom) -->
          ${tpl ? `
            <form onsubmit="saveTemplateSuratEditor(event, '${tpl.id}')" class="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="sm:col-span-2">
                  <label class="block text-xs font-bold mb-1">Nama Template Surat *</label>
                  <input id="tplNama" type="text" required value="${escapeHtml(tpl.nama)}" class="w-full px-3 py-2 rounded-xl border text-xs font-bold" />
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Kode Klasifikasi</label>
                  <input id="tplKode" type="text" value="${escapeHtml(tpl.kodeKlasifikasi)}" class="w-full px-3 py-2 rounded-xl border text-xs font-mono" />
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Mode Kop Surat</label>
                  <select id="tplKopMode" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                    <option value="otomatis" ${tpl.kopMode === 'otomatis' ? 'selected' : ''}>Kop Otomatis Desa</option>
                    <option value="gambar" ${tpl.kopMode === 'gambar' ? 'selected' : ''}>Banner Kop Gambar</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Font & Ukuran (pt)</label>
                  <div class="flex gap-1.5">
                    <select id="tplFont" class="flex-1 px-2 py-2 rounded-xl border text-xs bg-white">
                      <option value="Times New Roman" ${tpl.fontFamily === 'Times New Roman' ? 'selected' : ''}>Times New Roman</option>
                      <option value="Arial" ${tpl.fontFamily === 'Arial' ? 'selected' : ''}>Arial</option>
                    </select>
                    <input id="tplSize" type="number" value="${tpl.fontSizePt || 12}" class="w-16 px-2 py-2 rounded-xl border text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Layout Tanda Tangan</label>
                  <select id="tplTtdLayout" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                    <option value="single" ${tpl.ttdLayout === 'single' ? 'selected' : ''}>1 Tanda Tangan (Kanan)</option>
                    <option value="double" ${tpl.ttdLayout === 'double' ? 'selected' : ''}>2 Tanda Tangan Sejajar</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Jabatan Pejabat 1</label>
                  <input id="tplP1Jab" type="text" value="${escapeHtml(tpl.pejabat1Jabatan)}" class="w-full px-3 py-2 rounded-xl border text-xs" />
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Nama Pejabat 1</label>
                  <input id="tplP1Nama" type="text" value="${escapeHtml(tpl.pejabat1Nama)}" class="w-full px-3 py-2 rounded-xl border text-xs font-bold" />
                </div>
                <div class="flex items-end pb-2">
                  <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input id="tplIsNikah" type="checkbox" ${tpl.isNikah ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
                    <span>Aktifkan Panel Calon Pasangan (N1–N4)</span>
                  </label>
                </div>
              </div>

              <!-- MISTAR PARAGRAF INTERAKTIF 0 - 16 CM (MOUSE & TOUCH) -->
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-extrabold text-slate-800"><i class="fa-solid fa-ruler-horizontal text-emerald-600 mr-1"></i> Mistar Paragraf Interaktif (0 – 16 cm)</span>
                  <span id="rulerReadoutText" class="font-mono text-emerald-700 font-bold">First Line: ${firstCm.toFixed(2)} cm | Hanging: ${hangCm.toFixed(2)} cm</span>
                </div>
                <div id="interactiveRulerTrack" class="ruler-track w-full">
                  ${Array.from({ length: 17 }).map((_, cm) => `
                    <div style="left:${(cm / 16) * 100}%;" class="absolute top-0 bottom-0 border-l border-slate-400/60 pointer-events-none">
                      <span class="text-[9px] font-mono text-slate-600 ml-0.5">${cm}</span>
                    </div>
                  `).join('')}
                  <!-- Marker First Line Indent (Segitiga Atas) -->
                  <div id="markerFirstLine" style="left:${(firstCm / 16) * 100}%; top:1px;" title="Seret First Line Indent" class="ruler-marker text-emerald-700">
                    <i class="fa-solid fa-caret-down text-base"></i>
                  </div>
                  <!-- Marker Hanging Indent (Segitiga Bawah) -->
                  <div id="markerHanging" style="left:${(hangCm / 16) * 100}%; bottom:1px;" title="Seret Hanging Indent" class="ruler-marker text-sky-700">
                    <i class="fa-solid fa-caret-up text-base"></i>
                  </div>
                </div>
                <input id="tplFirstIndent" type="hidden" value="${firstCm}" />
                <input id="tplHangIndent" type="hidden" value="${hangCm}" />
              </div>

              <!-- Klik-Sisip 36 Variabel Mail-Merge -->
              <div>
                <div class="text-xs font-bold text-slate-700 mb-1.5">Klik Variabel Mail-Merge Untuk Menyisipkan ke Naskah:</div>
                <div class="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 rounded-xl bg-slate-50 border border-slate-200">
                  ${MAIL_MERGE_VARIABLES.map(v => `
                    <button type="button" onclick="insertMailMergeVar('${v}')" class="px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-emerald-500 hover:bg-emerald-50 text-[10px] font-mono font-bold text-slate-700">
                      ${v}
                    </button>
                  `).join('')}
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold mb-1">Naskah Isi Surat (HTML / Teks Terformat)</label>
                <textarea id="tplIsiHtml" rows="10" class="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono leading-relaxed">${escapeHtml(tpl.isiHtml)}</textarea>
              </div>

              <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                Simpan Template ke APP_TEMPLATE_SURAT
              </button>
            </form>
          ` : ''}
        </div>
      `;
    }

    function initInteractiveRulerDrag() {
      const track = document.getElementById('interactiveRulerTrack');
      const mFirst = document.getElementById('markerFirstLine');
      const mHang = document.getElementById('markerHanging');
      if (!track || !mFirst || !mHang) return;

      let activeMarker = null;

      function updatePosition(clientX) {
        if (!activeMarker) return;
        const rect = track.getBoundingClientRect();
        let ratio = (clientX - rect.left) / rect.width;
        ratio = Math.max(0, Math.min(1, ratio));
        const cmVal = Math.round(ratio * 16 * 4) / 4; // kelipatan 0.25 cm
        const pct = (cmVal / 16) * 100;

        if (activeMarker === 'first') {
          mFirst.style.left = pct + '%';
          document.getElementById('tplFirstIndent').value = cmVal;
        } else {
          mHang.style.left = pct + '%';
          document.getElementById('tplHangIndent').value = cmVal;
        }
        const fVal = parseFloat(document.getElementById('tplFirstIndent').value) || 0;
        const hVal = parseFloat(document.getElementById('tplHangIndent').value) || 0;
        const readout = document.getElementById('rulerReadoutText');
        if (readout) readout.textContent = `First Line: ${fVal.toFixed(2)} cm | Hanging: ${hVal.toFixed(2)} cm`;
      }

      mFirst.addEventListener('mousedown', () => activeMarker = 'first');
      mHang.addEventListener('mousedown', () => activeMarker = 'hang');
      mFirst.addEventListener('touchstart', (e) => { e.preventDefault(); activeMarker = 'first'; }, { passive: false });
      mHang.addEventListener('touchstart', (e) => { e.preventDefault(); activeMarker = 'hang'; }, { passive: false });

      window.addEventListener('mousemove', (e) => updatePosition(e.clientX));
      window.addEventListener('touchmove', (e) => {
        if (activeMarker && e.touches[0]) updatePosition(e.touches[0].clientX);
      }, { passive: true });
      window.addEventListener('mouseup', () => activeMarker = null);
      window.addEventListener('touchend', () => activeMarker = null);
    }

    function insertMailMergeVar(variableText) {
      const ta = document.getElementById('tplIsiHtml');
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = ta.value.substring(0, start) + variableText + ta.value.substring(end);
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + variableText.length;
    }

    function createNewTemplateSurat() {
      const id = 'TPL-' + Date.now();
      appData.templateSurat.push({
        id,
        nama: 'Surat Keterangan Baru',
        kodeKlasifikasi: '470',
        aktif: true,
        isNikah: false,
        kopMode: 'otomatis',
        fontFamily: 'Times New Roman',
        fontSizePt: 12,
        lineHeight: 1.5,
        textAlign: 'justify',
        firstLineIndentCm: 1.25,
        hangingIndentCm: 0,
        ttdLayout: 'single',
        pejabat1Jabatan: `Kepala Desa ${appData.config.namaDesa}`,
        pejabat1Nama: 'H. SUPARMAN, S.Sos',
        isiHtml: `<p style="text-align:center; font-weight:bold; text-decoration:underline;">SURAT KETERANGAN</p>\n<p style="text-align:center;">Nomor : {{NOMOR_SURAT}}</p>\n<p>Yang bertanda tangan di bawah ini menerangkan bahwa <strong>{{NAMA}}</strong> (NIK: {{NIK}}) adalah benar warga Desa {{NAMA_DESA}}.</p>`
      });
      uiState.editingTemplateId = id;
      renderApp();
    }

    async function saveTemplateSuratEditor(e, id) {
      e.preventDefault();
      const idx = appData.templateSurat.findIndex(t => t.id === id);
      if (idx === -1) return;
      appData.templateSurat[idx] = {
        ...appData.templateSurat[idx],
        nama: document.getElementById('tplNama').value.trim(),
        kodeKlasifikasi: document.getElementById('tplKode').value.trim(),
        kopMode: document.getElementById('tplKopMode').value,
        fontFamily: document.getElementById('tplFont').value,
        fontSizePt: parseInt(document.getElementById('tplSize').value, 10) || 12,
        ttdLayout: document.getElementById('tplTtdLayout').value,
        pejabat1Jabatan: document.getElementById('tplP1Jab').value.trim(),
        pejabat1Nama: document.getElementById('tplP1Nama').value.trim(),
        isNikah: document.getElementById('tplIsNikah').checked,
        firstLineIndentCm: parseFloat(document.getElementById('tplFirstIndent').value) || 0,
        hangingIndentCm: parseFloat(document.getElementById('tplHangIndent').value) || 0,
        isiHtml: document.getElementById('tplIsiHtml').value
      };
      renderApp();
      await syncAppStateTabs({ APP_TEMPLATE_SURAT: appData.templateSurat });
      showToast('Template surat berhasil disimpan ke APP_TEMPLATE_SURAT!', 'success');
    }

    // Manajemen Akun, Wilayah & Hak Akses (APP_USERS)
    function findUserByIdentifier(identifier) {
      const target = String(identifier || '').trim();
      if (!target) return { user: null, index: -1 };
      const idx = appData.users.findIndex(x =>
        String(x.id || '').trim() === target ||
        String(x.username || '').trim().toLowerCase() === target.toLowerCase()
      );
      return { user: idx !== -1 ? appData.users[idx] : null, index: idx };
    }

    function renderPengaturanAkunAkses() {
      return `
        <div class="space-y-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">Manajemen Akun Pengguna, Cakupan Wilayah & Hak Akses (APP_USERS)</h2>
              <p class="text-xs text-slate-500">Atur cakupan wilayah fleksibel (ALL / DUSUN / RW / RT/RW), modul menu, verifikator data, dan pengelola pengumuman.</p>
            </div>
            <button type="button" onclick="openUserAccessModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow">
              + Buat Akun Baru
            </button>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                    <th class="p-3">Nama & Jabatan</th>
                    <th class="p-3">Username & NIK</th>
                    <th class="p-3">Cakupan Wilayah</th>
                    <th class="p-3">Hak Khusus</th>
                    <th class="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${appData.users.map((u, idx) => {
                    const safeId = escapeHtml(String(u.id || u.username || idx));
                    const isCurrentUser = currentUser && (
                      (u.id && String(u.id) === String(currentUser.id)) ||
                      (u.username && String(u.username).toLowerCase() === String(currentUser.username).toLowerCase())
                    );
                    return `
                    <tr class="border-b border-slate-100 hover:bg-slate-50">
                      <td class="p-3 font-bold text-slate-900">${escapeHtml(u.nama)}<div class="text-[11px] font-normal text-slate-500">${escapeHtml(u.jabatan || u.role)}</div></td>
                      <td class="p-3 font-mono">${escapeHtml(u.username)}<div class="text-[11px] text-slate-400">NIK: ${escapeHtml(u.nik || '-')}</div></td>
                      <td class="p-3 text-slate-600">${escapeHtml(formatUserScopeSummary(u))}</td>
                      <td class="p-3 space-x-1">
                        ${(u.role === 'admin_lengkap' || u.canVerifyPenduduk) ? `<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold">Verifikator</span>` : ''}
                        ${(u.role === 'admin_lengkap' || u.canManagePengumuman) ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">Pengumuman</span>` : ''}
                        ${(u.role === 'admin_lengkap' || u.canManageStruktur) ? `<span class="px-2 py-0.5 rounded bg-violet-100 text-violet-800 text-[10px] font-bold">Struktur</span>` : ''}
                      </td>
                      <td class="p-3 text-right space-x-1 whitespace-nowrap">
                        <button type="button" onclick="openUserAccessModal('${safeId}')" class="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 font-bold hover:bg-amber-600 hover:text-white">Ubah Hak Akses</button>
                        <button type="button" onclick="resetUserPassword12345('${safeId}')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold hover:bg-slate-700 hover:text-white">Reset 12345</button>
                        ${!isCurrentUser ? `<button type="button" onclick="deleteUserAccount('${safeId}')" class="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 font-bold hover:bg-rose-600 hover:text-white">Hapus</button>` : ''}
                      </td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    function buildScopeListsFromWilayah() {
      const wilayahArr = Array.isArray(appData?.wilayah) ? appData.wilayah : [];
      const dusunList = [...new Set(
        wilayahArr.map(w => String(w.dusun || '').trim().toUpperCase()).filter(Boolean)
      )];

      const rwSet = new Set();
      const rtrwSet = new Set();

      wilayahArr.forEach(w => {
        const dusun = String(w.dusun || '').trim().toUpperCase();
        if (!dusun) return;

        // 1. Pecah field w.rw jika berisi beberapa RW dipisah koma (misal "001, 002, 003, 014")
        String(w.rw || '')
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
          .forEach(rwItem => {
            const rwNorm = /^\d+$/.test(rwItem) ? rwItem.padStart(3, '0') : rwItem.toUpperCase();
            rwSet.add(`${dusun}|${rwNorm}`);
          });

        // 2. Pastikan juga setiap RW dari daftar rtList ikut terdaftar satuan
        (Array.isArray(w.rtList) ? w.rtList : []).forEach(rtRaw => {
          const rtClean = String(rtRaw || '').trim().toUpperCase();
          if (!rtClean) return;
          rtrwSet.add(`${dusun}|${rtClean}`);
          if (rtClean.includes('/')) {
            const rwPart = rtClean.split('/')[1].trim();
            if (rwPart) {
              const rwNorm = /^\d+$/.test(rwPart) ? rwPart.padStart(3, '0') : rwPart;
              rwSet.add(`${dusun}|${rwNorm}`);
            }
          }
        });
      });

      return {
        dusunList,
        rwList: [...rwSet],
        rtrwList: [...rtrwSet]
      };
    }

    function openUserAccessModal(userId = null) {
      const found = userId ? findUserByIdentifier(userId).user : null;
      if (userId && !found) {
        showToast('Data akun tidak ditemukan. Silakan muat ulang halaman.', 'error');
        return;
      }
      const effectiveId = found ? String(found.id || found.username) : '';
      const u = found ? {
        ...found,
        scopeType: found.scopeType || 'ALL',
        scopeValues: Array.isArray(found.scopeValues) ? found.scopeValues : ['ALL'],
        allowedMenus: Array.isArray(found.allowedMenus) ? found.allowedMenus : ALL_MENU_ITEMS.map(m => m.id),
        allowedRegisters: Array.isArray(found.allowedRegisters) ? found.allowedRegisters : ['pelayanan', 'keluar', 'masuk', 'sk', 'waris', 'custom']
      } : {
        id: '',
        username: '',
        password: '123',
        nama: '',
        nik: '',
        jabatan: '',
        role: 'operator_wilayah',
        scopeType: 'ALL',
        scopeValues: ['ALL'],
        allowedMenus: ['beranda', 'master_penduduk', 'input_penduduk', 'permohonan_rtrw', 'profil_saya'],
        allowedRegisters: ['pelayanan', 'keluar', 'masuk', 'sk', 'waris', 'custom'],
        canVerifyPenduduk: false,
        canManagePengumuman: false,
        canManageStruktur: false,
        canAjukanPengantar: false,
        canKirimInfoRtRw: false
      };

      const { dusunList, rwList, rtrwList } = buildScopeListsFromWilayah();

      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">${found ? 'Ubah Hak Akses & Cakupan Wilayah Akun' : 'Buat Akun Pengguna Baru'}</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="saveUserAccountModal(event, '${escapeHtml(effectiveId)}')" class="p-5 overflow-y-auto space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold mb-1">Nama Lengkap *</label>
              <input id="usrNama" type="text" required value="${escapeHtml(u.nama)}" class="w-full px-3 py-2 rounded-xl border text-xs font-bold" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Jabatan *</label>
              <input id="usrJabatan" type="text" required value="${escapeHtml(u.jabatan || '')}" class="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Username Login *</label>
              <input id="usrUsername" type="text" required value="${escapeHtml(u.username)}" class="w-full px-3 py-2 rounded-xl border text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">NIK (16 Digit - Sinkron Foto Profil)</label>
              <input id="usrNik" type="text" maxlength="16" value="${escapeHtml(u.nik || '')}" class="w-full px-3 py-2 rounded-xl border text-xs font-mono" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Peran Utama</label>
              <select id="usrRole" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                <option value="admin_lengkap" ${u.role === 'admin_lengkap' ? 'selected' : ''}>Admin Lengkap (Superuser)</option>
                <option value="operator_pelayanan" ${u.role === 'operator_pelayanan' ? 'selected' : ''}>Operator Pelayanan Desa</option>
                <option value="ketua_rt" ${u.role === 'ketua_rt' ? 'selected' : ''}>Ketua RT</option>
                <option value="ketua_rw" ${u.role === 'ketua_rw' ? 'selected' : ''}>Ketua RW</option>
                <option value="kasun" ${u.role === 'kasun' ? 'selected' : ''}>Kasun</option>
                ${(Array.isArray(appData?.permohonanRoleConfig) ? appData.permohonanRoleConfig : [])
                  .filter(r => !['admin_lengkap', 'operator_pelayanan', 'ketua_rt', 'ketua_rw', 'kasun'].includes(String(r.kode || '')))
                  .map(r => `<option value="${escapeHtml(r.kode)}" ${String(u.role || '') === String(r.kode) ? 'selected' : ''}>${escapeHtml(r.label)}</option>`)
                  .join('')}
              </select>
              ${renderTombolKelolaRoleUsr()}
            </div>
            ${!found ? `
              <div>
                <label class="block text-xs font-bold mb-1">Kata Sandi Awal *</label>
                <input id="usrPassword" type="text" required value="12345" class="w-full px-3 py-2 rounded-xl border text-xs" />
              </div>
            ` : ''}
          </div>

          <!-- 1. Pohon Centang Cakupan Wilayah Fleksibel -->
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div class="flex items-center justify-between">
              <label class="text-xs font-extrabold text-slate-800">1. Cakupan Wilayah Kerja</label>
              <select id="usrScopeType" onchange="toggleScopeTreeBoxes(this.value)" class="px-2.5 py-1 rounded-lg border text-xs font-bold bg-white">
                <option value="ALL" ${u.scopeType === 'ALL' ? 'selected' : ''}>Seluruh Desa (ALL)</option>
                <option value="DUSUN" ${u.scopeType === 'DUSUN' ? 'selected' : ''}>Per Dusun</option>
                <option value="RW" ${u.scopeType === 'RW' ? 'selected' : ''}>Per RW</option>
                <option value="RTRW" ${u.scopeType === 'RTRW' ? 'selected' : ''}>Per RT/RW</option>
              </select>
            </div>
            <div id="scopeCheckboxesContainer" class="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto pt-1">
              ${renderScopeCheckboxesInner(u.scopeType, u.scopeValues || [], dusunList, rwList, rtrwList)}
            </div>
          </div>

          <!-- 2. Centang Hak Akses Modul Menu -->
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div class="text-xs font-extrabold text-slate-800">2. Hak Akses Modul Menu</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              ${ALL_MENU_ITEMS.map(m => `
                <label class="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" name="usrAllowedMenus" value="${m.id}" ${(u.allowedMenus || []).includes(m.id) ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
                  <span>${escapeHtml(m.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <!-- 2b. Centang Hak Akses Sub-Register Surat & Arsip -->
          <div class="p-3.5 rounded-xl bg-violet-50/60 border border-violet-200 space-y-2">
            <div class="text-xs font-extrabold text-violet-900">2b. Hak Akses Sub-Register Surat & Arsip</div>
            <div class="text-[11px] text-violet-700/80">Pilih buku register mana saja yang boleh dibuka oleh akun ini (jika menu <em>Register Surat & Arsip</em> dicentang).</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              ${[
                { id: 'pelayanan', label: 'Surat Pelayanan' },
                { id: 'keluar', label: 'Surat Keluar Desa' },
                { id: 'masuk', label: 'Surat Masuk Desa' },
                { id: 'sk', label: 'Surat Keputusan (SK)' },
                { id: 'waris', label: 'Register Waris' },
                { id: 'nikah', label: 'Register Nikah' }
              ].map(r => `
                <label class="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" name="usrAllowedRegisters" value="${r.id}" ${(u.allowedRegisters || ['pelayanan', 'keluar', 'masuk', 'sk', 'waris', 'custom']).includes(r.id) ? 'checked' : ''} class="w-4 h-4 rounded text-violet-600" />
                  <span>${escapeHtml(r.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <!-- 3, 4 & 5. Hak Khusus Verifikasi, Pengumuman & Struktur Desa -->
          <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <label class="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanVerify" type="checkbox" ${u.canVerifyPenduduk ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>3. Berhak Memverifikasi Data Penduduk (canVerifyPenduduk)</span>
            </label>
            <label class="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanPengumuman" type="checkbox" ${u.canManagePengumuman ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>4. Berhak Mengelola Panel Informasi / Pengumuman Desa (canManagePengumuman)</span>
            </label>
            <label class="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanStruktur" type="checkbox" ${u.canManageStruktur ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>5. Berhak Mengelola Struktur & Lembaga Desa (canManageStruktur)</span>
            </label>
            <label class="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanAjukanPengantar" type="checkbox" ${u.canAjukanPengantar ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>6. Berhak Mengajukan Permohonan Pengantar RT/RW (canAjukanPengantar)</span>
            </label>
            <label class="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanInfoRtRw" type="checkbox" ${u.canKirimInfoRtRw ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>7. Berhak Mengirim Info / Instruksi ke RT/RW (canKirimInfoRtRw)</span>
            </label>
          </div>

          <div class="pt-3 border-t flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border text-xs font-bold">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">Simpan Akun ke APP_USERS</button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    function renderScopeCheckboxesInner(scopeType, selectedVals, dusunList, rwList, rtrwList) {
      if (scopeType === 'ALL') {
        return `<div class="col-span-full text-xs text-emerald-700 font-semibold">Akun ini dapat mengakses data seluruh Dusun & RT/RW di Desa ${escapeHtml(appData.config.namaDesa)}.</div>`;
      }
      const items = scopeType === 'DUSUN' ? dusunList : (scopeType === 'RW' ? rwList : rtrwList);
      return items.map(val => `
        <label class="flex items-center gap-1.5 text-xs bg-white p-2 rounded-lg border border-slate-200 cursor-pointer">
          <input type="checkbox" name="usrScopeVals" value="${escapeHtml(val)}" ${selectedVals.includes(val) ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
          <span class="truncate">${escapeHtml(val.replace('|', ' - '))}</span>
        </label>
      `).join('');
    }

    function toggleScopeTreeBoxes(newScopeType) {
      const box = document.getElementById('scopeCheckboxesContainer');
      if (!box) return;
      const { dusunList, rwList, rtrwList } = buildScopeListsFromWilayah();
      box.innerHTML = renderScopeCheckboxesInner(newScopeType, [], dusunList, rwList, rtrwList);
    }

    async function saveUserAccountModal(e, editId) {
      e.preventDefault();
      const scopeType = document.getElementById('usrScopeType').value;
      const scopeValues = scopeType === 'ALL'
        ? ['ALL']
        : Array.from(document.querySelectorAll('input[name="usrScopeVals"]:checked')).map(cb => cb.value);
      const allowedMenus = Array.from(document.querySelectorAll('input[name="usrAllowedMenus"]:checked')).map(cb => cb.value);
      const allowedRegisters = Array.from(document.querySelectorAll('input[name="usrAllowedRegisters"]:checked')).map(cb => cb.value);
      const allRegisterIds = ['pelayanan', 'keluar', 'masuk', 'sk', 'waris', 'nikah'];
      const role = document.getElementById('usrRole').value;
      const nik = document.getElementById('usrNik').value.trim();

      const payload = {
        id: editId || 'USR-' + Date.now(),
        nama: document.getElementById('usrNama').value.trim(),
        jabatan: document.getElementById('usrJabatan').value.trim(),
        username: document.getElementById('usrUsername').value.trim(),
        nik,
        role,
        scopeType,
        scopeValues,
        allowedMenus: role === 'admin_lengkap' ? ALL_MENU_ITEMS.map(m => m.id) : allowedMenus,
        allowedRegisters: role === 'admin_lengkap' ? allRegisterIds : allowedRegisters,
        canVerifyPenduduk: role === 'admin_lengkap' ? true : document.getElementById('usrCanVerify').checked,
        canManagePengumuman: role === 'admin_lengkap' ? true : document.getElementById('usrCanPengumuman').checked,
        canManageStruktur: role === 'admin_lengkap' ? true : document.getElementById('usrCanStruktur').checked,
        canAjukanPengantar: Boolean(document.getElementById('usrCanAjukanPengantar')?.checked),
        canKirimInfoRtRw: Boolean(document.getElementById('usrCanInfoRtRw')?.checked),
        foto: nik ? `FOTO_INDIVIDU/${nik}.jpg` : ''
      };

      if (editId) {
        const { index: idx } = findUserByIdentifier(editId);
        if (idx !== -1) {
          payload.id = appData.users[idx].id || payload.id;
          appData.users[idx] = { ...appData.users[idx], ...payload };
          if (currentUser && (String(currentUser.id) === String(editId) || String(currentUser.username).toLowerCase() === String(editId).toLowerCase())) {
            currentUser = appData.users[idx];
          }
        }
      } else {
        payload.password = document.getElementById('usrPassword').value.trim() || '12345';
        appData.users.push(payload);
      }

      closeGlobalModal();
      renderApp();
      await syncAppStateTabs({ APP_USERS: appData.users });
      showToast('Data akun & hak akses tersimpan ke APP_USERS!', 'success');
    }
    
    function renderTombolKelolaRoleUsr() {
      return `
        <div class="inline-flex items-center gap-1.5 mt-1.5">
          <button type="button" onclick="tambahRoleKeUsrRole()" title="Tambah Peran Baru"
            class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">
            + Tambah Peran
          </button>
          <button type="button" onclick="hapusRoleDariUsrRole()" title="Hapus Peran Terpilih"
            class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[11px] font-bold transition">
            Hapus Peran
          </button>
        </div>
      `;
    }
    
    async function tambahRoleKeUsrRole() {
      const sel = document.getElementById('usrRole');
      const nama = prompt('Masukkan nama peran baru (contoh: Sekretaris Desa / Kaur Pelayanan):');
      if (!nama || !nama.trim()) return;

      const label = nama.trim();
      const kode = label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || ('role_' + Date.now());

      const roles = typeof getMasterRolePermohonan === 'function' ? getMasterRolePermohonan() : [];
      if (!roles.some(r => String(r.kode) === kode)) {
        roles.push({
          id: 'role_' + Date.now(),
          kode,
          label,
          jenjang: 'rw_kasun',
          bisaHapusPermohonan: false,
          bawaan: false
        });
      }

      if (sel && !Array.from(sel.options).some(opt => opt.value === kode)) {
        const opt = document.createElement('option');
        opt.value = kode;
        opt.textContent = label;
        sel.appendChild(opt);
        sel.value = kode;
      }

      if (typeof saveLocalCache === 'function') {
        try { saveLocalCache(); } catch (err) { console.error(err); }
      }
      appData.permohonanRoleConfig = roles;
      await simpanConfigRoleKeSheet();
      if (typeof showToast === 'function') {
        showToast(`Peran "${label}" ditambahkan ke pilihan Peran Utama.`, 'success');
      }
    }

    async function hapusRoleDariUsrRole() {
      const sel = document.getElementById('usrRole');
      const kode = sel?.value;
      if (!kode) return;

      if (['admin_lengkap', 'operator_pelayanan'].includes(String(kode))) {
        if (typeof showToast === 'function') {
          showToast('Peran utama sistem tidak dapat dihapus.', 'warning');
        }
        return;
      }

      const labelDipilih = sel.options[sel.selectedIndex]?.text || kode;
      if (!confirm(`Hapus peran "${labelDipilih}" dari daftar pilihan?`)) return;

      if (Array.isArray(appData?.permohonanRoleConfig)) {
        appData.permohonanRoleConfig = appData.permohonanRoleConfig.filter(r => String(r.kode) !== String(kode));
      }

      if (sel) {
        const optToRemove = Array.from(sel.options).find(opt => opt.value === kode);
        if (optToRemove) optToRemove.remove();
        if (sel.options.length > 0) sel.selectedIndex = 0;
      }

      if (typeof saveLocalCache === 'function') {
        try { saveLocalCache(); } catch (err) { console.error(err); }
      }
      await simpanConfigRoleKeSheet();
      if (typeof showToast === 'function') {
        showToast(`Peran "${labelDipilih}" dihapus dari pilihan.`, 'info');
      }
    }
    
    async function simpanConfigRoleKeSheet() {
      if (!appData.config || typeof appData.config !== 'object') {
        appData.config = {};
      }
      appData.config.permohonanRoleConfig = Array.isArray(appData.permohonanRoleConfig)
        ? appData.permohonanRoleConfig
        : [];

      if (typeof saveLocalCache === 'function') {
        try { saveLocalCache(); } catch (err) { console.error(err); }
      }

      if (typeof syncAppStateTabs === 'function') {
        await syncAppStateTabs({ APP_CONFIG: appData.config });
      } else if (typeof sendToGasBackend === 'function') {
        await sendToGasBackend({
          action: 'saveAppState',
          tabs: { APP_CONFIG: appData.config }
        });
      }
    }

    async function resetUserPassword12345(userId) {
      const { user: u } = findUserByIdentifier(userId);
      if (!u) {
        showToast('Akun tidak ditemukan.', 'error');
        return;
      }
      u.password = '12345';
      await syncAppStateTabs({ APP_USERS: appData.users });
      showToast(`Kata sandi akun ${u.username} berhasil di-reset menjadi 12345.`, 'success');
    }

    async function deleteUserAccount(userId) {
      const { user: targetUser, index: idx } = findUserByIdentifier(userId);
      if (idx === -1) {
        showToast('Akun tidak ditemukan atau sudah terhapus.', 'warning');
        return;
      }
      appData.users.splice(idx, 1);
      renderApp();
      await syncAppStateTabs({ APP_USERS: appData.users });
      showToast(`Akun pengguna "${targetUser ? targetUser.nama : userId}" dihapus dari APP_USERS.`, 'info');
    }
