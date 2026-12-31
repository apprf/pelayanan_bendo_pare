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


    // Editor Template Surat WYSIWYG Basic, Hapus, Multi-Halaman, Import .docx & Mistar Paragraf 0-16 cm
    function renderPengaturanTemplateSurat() {
      if (!uiState.editingTemplateId && appData.templateSurat.length > 0) {
        uiState.editingTemplateId = appData.templateSurat[0].id;
      }
      const tpl = appData.templateSurat.find(t => t.id === uiState.editingTemplateId) || appData.templateSurat[0];
      const cfg = appData.config || {};
      const firstCm = tpl ? (parseFloat(tpl.firstLineIndentCm) || 0) : 1.25;
      const hangCm = tpl ? (parseFloat(tpl.hangingIndentCm) || 0) : 0;

      setTimeout(() => initInteractiveRulerDrag(), 0);

      return `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Daftar Template Kiri (4 Kolom) -->
          <div class="lg:col-span-4 space-y-4">
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-extrabold text-slate-900">Daftar Template Surat</h3>
                <button type="button" onclick="createNewTemplateSurat()" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Baru</button>
              </div>
              <div class="space-y-2 max-h-96 overflow-y-auto">
                ${appData.templateSurat.map(t => `
                  <div class="p-3 rounded-xl border transition flex items-center justify-between gap-2 ${tpl && tpl.id === t.id ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-200 hover:bg-slate-50'}">
                    <div onclick="uiState.editingTemplateId='${t.id}'; renderApp();" class="flex-1 cursor-pointer min-w-0">
                      <div class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(t.nama)}</div>
                      <div class="text-[11px] text-slate-500">Kode: ${escapeHtml(t.kodeKlasifikasi)} • ${t.isNikah ? 'Nikah N1-N6' : 'Surat Umum'}</div>
                    </div>
                    <button type="button" onclick="deleteTemplateSurat('${t.id}')" title="Hapus Template"
                      class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white text-xs shrink-0">
                      <i class="fa-solid fa-trash"></i>
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Pengaturan Kop Surat Global (APP_CONFIG) -->
            <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-2.5">
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700"><i class="fa-solid fa-heading mr-1 text-emerald-600"></i> Kop & Format Nomor Global</h3>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Kode Desa (Nomor Surat)</label>
                <input id="kopKodeDesaSurat" type="text" value="${escapeHtml(cfg.kodeDesaSurat || '418.76.06')}" class="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Baris 1 Kop</label>
                <input id="kopBaris1" type="text" value="${escapeHtml(cfg.kopBaris1 || ('PEMERINTAH KABUPATEN ' + (cfg.kabupaten || '')))}" class="w-full px-2.5 py-1.5 rounded-lg border text-xs" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Baris 2 Kop</label>
                <input id="kopBaris2" type="text" value="${escapeHtml(cfg.kopBaris2 || ('KECAMATAN ' + (cfg.kecamatan || '')))}" class="w-full px-2.5 py-1.5 rounded-lg border text-xs" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Baris 3 Kop</label>
                <input id="kopBaris3" type="text" value="${escapeHtml(cfg.kopBaris3 || ('KANTOR DESA ' + (cfg.namaDesa || '')))}" class="w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Baris 4 (Alamat Kantor)</label>
                <input id="kopBaris4" type="text" value="${escapeHtml(cfg.kopBaris4 || (cfg.alamatKantor || ''))}" class="w-full px-2.5 py-1.5 rounded-lg border text-xs" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Baris 5 (Email / Website / Telp)</label>
                <input id="kopBaris5" type="text" value="${escapeHtml(cfg.kopBaris5 || '')}" placeholder="Contoh: Email: desa@example.go.id" class="w-full px-2.5 py-1.5 rounded-lg border text-xs" />
              </div>

              <!-- Edit Format Kop Surat -->
              <div class="pt-2 border-t border-slate-200 space-y-2">
                <div class="text-[11px] font-extrabold text-slate-700">Edit Format Kop Surat</div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Font Kop</label>
                    <select id="kopFontFamily" class="w-full px-2 py-1.5 rounded-lg border text-[11px] bg-white">
                      ${['Times New Roman', 'Arial', 'Calibri', 'Georgia', 'Garamond'].map(f => `<option value="${f}" ${(cfg.kopFontFamily || 'Times New Roman') === f ? 'selected' : ''}>${f}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Garis Bawah Kop</label>
                    <select id="kopBorderStyle" class="w-full px-2 py-1.5 rounded-lg border text-[11px] bg-white">
                      <option value="3px double #000" ${(cfg.kopBorderStyle || '3px double #000') === '3px double #000' ? 'selected' : ''}>Ganda (Double)</option>
                      <option value="2px solid #000" ${cfg.kopBorderStyle === '2px solid #000' ? 'selected' : ''}>Tebal Tunggal</option>
                      <option value="1px solid #000" ${cfg.kopBorderStyle === '1px solid #000' ? 'selected' : ''}>Tipis Tunggal</option>
                      <option value="none" ${cfg.kopBorderStyle === 'none' ? 'selected' : ''}>Tanpa Garis</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Uk. Baris 1-2 (pt)</label>
                    <input id="kopSize12" type="number" min="9" max="20" value="${escapeHtml(cfg.kopSize12 || 13)}" class="w-full px-2 py-1.5 rounded-lg border text-[11px]" />
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Uk. Baris 3 (pt)</label>
                    <input id="kopSize3" type="number" min="11" max="24" value="${escapeHtml(cfg.kopSize3 || 16)}" class="w-full px-2 py-1.5 rounded-lg border text-[11px]" />
                  </div>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-500 mb-0.5">URL Banner Kop Gambar (Opsional)</label>
                  <input id="kopGambarGlobalUrl" type="url" value="${escapeHtml(cfg.kopGambarGlobalUrl || '')}" placeholder="https://drive.google.com/..." class="w-full px-2.5 py-1.5 rounded-lg border text-[11px]" />
                </div>
              </div>

              <button type="button" onclick="saveKopSuratGlobal()" class="w-full py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900">
                Simpan Kop & Format ke APP_CONFIG
              </button>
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
                      <option value="Calibri" ${tpl.fontFamily === 'Calibri' ? 'selected' : ''}>Calibri</option>
                      <option value="Georgia" ${tpl.fontFamily === 'Georgia' ? 'selected' : ''}>Georgia</option>
                    </select>
                    <input id="tplSize" type="number" value="${tpl.fontSizePt || 12}" class="w-16 px-2 py-2 rounded-xl border text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Layout Tanda Tangan</label>
                  <select id="tplTtdLayout" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                    <option value="single" ${tpl.ttdLayout === 'single' ? 'selected' : ''}>1 Tanda Tangan (Kanan)</option>
                    <option value="double" ${tpl.ttdLayout === 'double' ? 'selected' : ''}>2 Tanda Tangan Sejajar</option>
                    <option value="none" ${tpl.ttdLayout === 'none' ? 'selected' : ''}>Diatur Manual di Editor</option>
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
                <div class="flex flex-col justify-end gap-1.5 pb-1">
                  <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input id="tplTampilkanKop" type="checkbox" ${(tpl.tampilkanKop === undefined || tpl.tampilkanKop === null || String(tpl.tampilkanKop).trim() === '') ? 'checked' : (tpl.tampilkanKop === true || String(tpl.tampilkanKop).trim().toUpperCase() === 'TRUE' || String(tpl.tampilkanKop).trim() === '1' ? 'checked' : '')} class="w-4 h-4 rounded text-emerald-600" />
                    <span>Tampilkan Kop Surat</span>
                  </label>
                  <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input id="tplIsNikah" type="checkbox" ${(tpl.isNikah === true || String(tpl.isNikah).trim().toUpperCase() === 'TRUE' || String(tpl.isNikah).trim() === '1') ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
                    <span>Panel Calon Pasangan (N1–N6)</span>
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
                  <div id="markerFirstLine" style="left:${(firstCm / 16) * 100}%; top:1px;" title="Seret First Line Indent" class="ruler-marker text-emerald-700">
                    <i class="fa-solid fa-caret-down text-base"></i>
                  </div>
                  <div id="markerHanging" style="left:${(hangCm / 16) * 100}%; bottom:1px;" title="Seret Hanging Indent" class="ruler-marker text-sky-700">
                    <i class="fa-solid fa-caret-up text-base"></i>
                  </div>
                </div>
                <input id="tplFirstIndent" type="hidden" value="${firstCm}" />
                <input id="tplHangIndent" type="hidden" value="${hangCm}" />
              </div>

              <!-- Klik-Sisip Variabel Mail-Merge -->
              <div>
                <div class="text-xs font-bold text-slate-700 mb-1.5">Klik Variabel Mail-Merge (Masuk di Posisi Kursor):</div>
                <div class="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 rounded-xl bg-slate-50 border border-slate-200">
                  ${MAIL_MERGE_VARIABLES.map(v => `
                    <button type="button" onclick="insertMailMergeVar('${v}')" class="px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-emerald-500 hover:bg-emerald-50 text-[10px] font-mono font-bold text-slate-700">
                      ${v}
                    </button>
                  `).join('')}
                </div>
              </div>

              <!-- Toolbar WYSIWYG Basic Mirip Word -->
              <div class="rounded-xl border border-slate-300 overflow-hidden">
                <div class="flex flex-wrap items-center gap-1 p-2 bg-slate-100 border-b border-slate-300 text-xs">
                  <button type="button" onclick="execTplCmd('bold')" title="Bold" class="px-2 py-1 rounded hover:bg-white font-bold">B</button>
                  <button type="button" onclick="execTplCmd('italic')" title="Italic" class="px-2 py-1 rounded hover:bg-white italic">I</button>
                  <button type="button" onclick="execTplCmd('underline')" title="Underline" class="px-2 py-1 rounded hover:bg-white underline">U</button>
                  <span class="w-px h-5 bg-slate-300 mx-1"></span>
                  <button type="button" onclick="execTplCmd('justifyLeft')" title="Rata Kiri" class="px-2 py-1 rounded hover:bg-white"><i class="fa-solid fa-align-left"></i></button>
                  <button type="button" onclick="execTplCmd('justifyCenter')" title="Rata Tengah" class="px-2 py-1 rounded hover:bg-white"><i class="fa-solid fa-align-center"></i></button>
                  <button type="button" onclick="execTplCmd('justifyRight')" title="Rata Kanan" class="px-2 py-1 rounded hover:bg-white"><i class="fa-solid fa-align-right"></i></button>
                  <button type="button" onclick="execTplCmd('justifyFull')" title="Justify" class="px-2 py-1 rounded hover:bg-white"><i class="fa-solid fa-align-justify"></i></button>
                  <span class="w-px h-5 bg-slate-300 mx-1"></span>
                  <button type="button" onclick="execTplCmd('insertUnorderedList')" title="Bullet List" class="px-2 py-1 rounded hover:bg-white"><i class="fa-solid fa-list-ul"></i></button>
                  <button type="button" onclick="execTplCmd('insertOrderedList')" title="Numbered List" class="px-2 py-1 rounded hover:bg-white"><i class="fa-solid fa-list-ol"></i></button>
                  <span class="w-px h-5 bg-slate-300 mx-1"></span>
                  <select id="tplLineHeight" onchange="document.getElementById('tplVisualEditor').style.lineHeight=this.value;" class="px-1.5 py-1 rounded border bg-white text-[11px]" title="Spasi Baris">
                    <option value="1.15" ${String(tpl.lineHeight) === '1.15' ? 'selected' : ''}>Spasi 1.15</option>
                    <option value="1.5" ${!tpl.lineHeight || String(tpl.lineHeight) === '1.5' ? 'selected' : ''}>Spasi 1.5</option>
                    <option value="2" ${String(tpl.lineHeight) === '2' ? 'selected' : ''}>Spasi 2.0</option>
                  </select>
                  <span class="w-px h-5 bg-slate-300 mx-1"></span>
                  <button type="button" onclick="insertTplSignatureTable()" class="px-2 py-1 rounded bg-white border border-slate-300 hover:bg-emerald-50 font-semibold text-[11px]">
                    <i class="fa-solid fa-table mr-1"></i>+ Tabel TTD
                  </button>
                  <button type="button" onclick="insertTplPageBreak()" class="px-2 py-1 rounded bg-amber-50 border border-amber-300 text-amber-800 hover:bg-amber-100 font-semibold text-[11px]">
                    <i class="fa-solid fa-file-circle-plus mr-1"></i>+ Halaman Baru
                  </button>
                  <button type="button" onclick="applyDefaultSuketUmumTemplate()" class="px-2 py-1 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-semibold text-[11px]" title="Isi otomatis format Surat Keterangan Umum sesuai contoh resmi">
                    <i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Format Suket Umum
                  </button>
                  <button type="button" onclick="openTemplateEditorFullscreen()" class="px-2.5 py-1 rounded bg-slate-800 text-white hover:bg-slate-900 font-bold text-[11px]" title="Buka editor dalam mode layar penuh dengan pratinjau kertas nyata">
                    <i class="fa-solid fa-expand mr-1"></i>Buka Editor Full Screen
                  </button>
                  <label class="ml-auto px-2.5 py-1 rounded bg-sky-600 text-white hover:bg-sky-700 font-bold text-[11px] cursor-pointer">
                    <i class="fa-solid fa-file-word mr-1"></i>Import .docx
                    <input type="file" accept=".docx" onchange="importDocxToTemplateEditor(event)" class="hidden" />
                  </label>
                </div>
                <div id="tplVisualEditor" contenteditable="true"
                  style="font-family:'${escapeHtml(tpl.fontFamily || 'Times New Roman')}', serif; font-size:${tpl.fontSizePt || 12}pt; line-height:${(() => { let v = parseFloat(String(tpl.lineHeight || '1.5').replace(',', '.')); if (isNaN(v) || v <= 0 || v > 2.5) return 1.5; return v; })()};"
                  class="min-h-[300px] max-h-[520px] overflow-y-auto p-5 bg-white text-slate-900 focus:outline-none">
                  ${tpl.isiHtml || ''}
                </div>
              </div>

              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] text-slate-500">Tip: Variabel baru seperti <code>{{NAMA_USAHA}}</code> otomatis jadi kolom input di form Persuratan.</span>
                <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                  Simpan Template ke APP_TEMPLATE_SURAT
                </button>
              </div>
            </form>
          ` : ''}
        </div>
      `;
    }

    function execTplCmd(cmd, value = null) {
      const ed = document.getElementById('tplVisualEditor');
      if (!ed) return;
      ed.focus();
      document.execCommand(cmd, false, value);
    }

    function insertHtmlAtTplCursor(html) {
      const ed = document.getElementById('tplVisualEditor');
      if (!ed) return;
      ed.focus();
      document.execCommand('insertHTML', false, html);
    }

    function insertTplPageBreak() {
      insertHtmlAtTplCursor('<div style="page-break-after:always; break-after:page; border-top:2px dashed #94a3b8; margin:18px 0; text-align:center; font-size:9pt; color:#64748b;">--- BATAS HALAMAN BARU ---</div><p><br></p>');
    }

    function applyDefaultSuketUmumTemplate() {
      const ed = document.getElementById('tplVisualEditor');
      if (!ed) return;
      const html = `
        <p style="text-align:center; font-weight:bold; text-decoration:underline; font-size:14pt; margin-bottom:2px;">SURAT KETERANGAN</p>
        <p style="text-align:center; margin-top:0; margin-bottom:18px;">Nomor : {{NOMOR_SURAT}}</p>
        <p style="text-indent:1.25cm; margin-bottom:10px;">Yang bertanda tangan di bawah ini kami Kepala Desa {{NAMA_DESA}} Kecamatan {{KECAMATAN}} Kabupaten {{KABUPATEN}} menerangkan bahwa :</p>
        <table style="width:100%; border-collapse:collapse; margin-bottom:10px;">
          <tr>
            <td style="width:28px; vertical-align:top;">1.</td>
            <td style="width:180px; vertical-align:top;">Nama</td>
            <td style="width:14px; vertical-align:top;">:</td>
            <td style="vertical-align:top;"><b>{{NAMA}}</b></td>
          </tr>
          <tr><td></td><td>Jenis Kelamin</td><td>:</td><td>{{JENIS_KELAMIN}}</td></tr>
          <tr><td></td><td>Tempat, tanggal lahir</td><td>:</td><td>{{TTL}}</td></tr>
          <tr><td></td><td>Kewarganegaraan</td><td>:</td><td>{{KEWARGANEGARAAN}}</td></tr>
          <tr><td></td><td>Agama</td><td>:</td><td>{{AGAMA}}</td></tr>
          <tr><td></td><td>Status Perkawinan</td><td>:</td><td>{{STATUS_PERKAWINAN}}</td></tr>
          <tr><td></td><td>Pekerjaan</td><td>:</td><td>{{PEKERJAAN}}</td></tr>
          <tr><td></td><td>Nomor KTP</td><td>:</td><td><b>{{NIK}}</b></td></tr>
          <tr><td></td><td style="vertical-align:top;">Alamat</td><td style="vertical-align:top;">:</td><td>{{ALAMAT}}</td></tr>
        </table>
        <table style="width:100%; border-collapse:collapse; margin-bottom:10px;">
          <tr>
            <td style="width:28px; vertical-align:top;">2.</td>
            <td style="vertical-align:top;">{{PERNYATAAN_PENDUDUK}}</td>
          </tr>
          <tr>
            <td style="width:28px; vertical-align:top; padding-top:6px;">3.</td>
            <td style="vertical-align:top; padding-top:6px;">{{ISI_KETERANGAN_UMUM}}</td>
          </tr>
          <tr>
            <td style="width:28px; vertical-align:top; padding-top:6px;">4.</td>
            <td style="vertical-align:top; padding-top:6px;">Surat Keterangan ini dipergunakan untuk <b>{{KEPERLUAN_SURAT}}</b>.</td>
          </tr>
        </table>
        <p style="text-indent:1.25cm; margin-top:12px;">Demikian keterangan ini kami buat dengan sebenarnya untuk dipergunakan sebagaimana perlunya.</p>
      `;
      ed.innerHTML = html;
      const ttdSel = document.getElementById('tplTtdLayout');
      if (ttdSel) ttdSel.value = 'double';
      if (typeof showToast === 'function') {
        showToast('Format resmi Surat Keterangan Umum berhasil dimuat ke editor! Klik Simpan Template untuk menerapkan.', 'success');
      }
    }

    async function saveKopSuratGlobal() {
      appData.config.kodeDesaSurat = (document.getElementById('kopKodeDesaSurat')?.value || '418.76.06').trim();
      appData.config.kopBaris1 = (document.getElementById('kopBaris1')?.value || '').trim();
      appData.config.kopBaris2 = (document.getElementById('kopBaris2')?.value || '').trim();
      appData.config.kopBaris3 = (document.getElementById('kopBaris3')?.value || '').trim();
      appData.config.kopBaris4 = (document.getElementById('kopBaris4')?.value || '').trim();
      appData.config.kopBaris5 = (document.getElementById('kopBaris5')?.value || '').trim();
      appData.config.kopFontFamily = (document.getElementById('kopFontFamily')?.value || 'Times New Roman').trim();
      appData.config.kopBorderStyle = (document.getElementById('kopBorderStyle')?.value || '3px double #000').trim();
      appData.config.kopSize12 = parseInt(document.getElementById('kopSize12')?.value, 10) || 13;
      appData.config.kopSize3 = parseInt(document.getElementById('kopSize3')?.value, 10) || 16;
      appData.config.kopGambarGlobalUrl = (document.getElementById('kopGambarGlobalUrl')?.value || '').trim();
      await syncAppStateTabs({ APP_CONFIG: appData.config });
      showToast('Kop surat, format & kode desa berhasil disimpan ke APP_CONFIG!', 'success');
    }

    function openTemplateEditorFullscreen() {
      const ed = document.getElementById('tplVisualEditor');
      if (!ed) return;
      const existing = document.getElementById('tplEditorFullscreenOverlay');
      if (existing) existing.remove();

      const cfg = (appData && appData.config) || {};
      const ks = cfg.kertasSurat || { ukuran: 'A4', marginTop: 15, marginRight: 15, marginBottom: 15, marginLeft: 20 };
      const dimMap = { A4: { w: '210mm', h: '297mm' }, F4: { w: '215mm', h: '330mm' }, Legal: { w: '216mm', h: '356mm' }, Letter: { w: '216mm', h: '279mm' } };
      const dim = dimMap[ks.ukuran] || dimMap.A4;

      const showKop = document.getElementById('tplTampilkanKop')?.checked !== false;
      const kopMode = document.getElementById('tplKopMode')?.value || 'otomatis';
      const kopBanner = cfg.kopGambarGlobalUrl || '';
      const kopFont = cfg.kopFontFamily || 'Times New Roman';
      const kopBorder = cfg.kopBorderStyle || '3px double #000';
      const size12 = cfg.kopSize12 || 13;
      const size3 = cfg.kopSize3 || 16;

      const kopPreviewHtml = !showKop
        ? '<div class="text-[10px] text-slate-400 italic text-center mb-3 border border-dashed border-slate-200 py-2">(Kop Surat Dinonaktifkan untuk Template Ini)</div>'
        : (kopMode === 'gambar' && kopBanner
          ? `<div style="margin-bottom:12px;"><img src="${escapeHtml(resolveDriveImageUrl(kopBanner))}" style="width:100%; max-height:130px; object-fit:contain;" /></div>`
          : `
            <table style="width:100%; border-collapse:collapse; border-bottom:${escapeHtml(kopBorder)}; margin-bottom:14px; font-family:'${escapeHtml(kopFont)}', serif; line-height:1.25;">
              <tr>
                ${cfg.logoDesa ? `<td style="width:76px; vertical-align:middle; padding-bottom:8px;"><img src="${escapeHtml(resolveDriveImageUrl(cfg.logoDesa))}" style="width:68px; height:68px; object-fit:contain; display:block;" /></td>` : ''}
                <td style="text-align:center; vertical-align:middle; padding-bottom:8px;">
                  <div style="font-size:${size12}pt; font-weight:bold;">${escapeHtml(cfg.kopBaris1 || ('PEMERINTAH KABUPATEN ' + (cfg.kabupaten || '')))}</div>
                  <div style="font-size:${size12}pt; font-weight:bold;">${escapeHtml(cfg.kopBaris2 || ('KECAMATAN ' + (cfg.kecamatan || '')))}</div>
                  <div style="font-size:${size3}pt; font-weight:bold; letter-spacing:0.8px;">${escapeHtml(cfg.kopBaris3 || ('KANTOR DESA ' + (cfg.namaDesa || '')))}</div>
                  <div style="font-size:9pt; font-style:italic; margin-top:2px;">${escapeHtml(cfg.kopBaris4 || (cfg.alamatKantor || ''))}</div>
                  ${cfg.kopBaris5 ? `<div style="font-size:8.5pt; margin-top:1px;">${escapeHtml(cfg.kopBaris5)}</div>` : ''}
                </td>
                ${cfg.logoDesa ? `<td style="width:76px; padding-bottom:8px;"></td>` : ''}
              </tr>
            </table>
          `);

      const p1Jab = document.getElementById('tplP1Jab')?.value || `Kepala Desa ${cfg.namaDesa || ''}`;
      const p1Nama = document.getElementById('tplP1Nama')?.value || 'H. SUPARMAN, S.Sos';
      const ttdLayout = document.getElementById('tplTtdLayout')?.value || 'single';
      const font = document.getElementById('tplFont')?.value || 'Times New Roman';
      const sizePt = document.getElementById('tplSize')?.value || 12;
      const lineH = document.getElementById('tplLineHeight')?.value || '1.5';

      const ttdPreviewHtml = ttdLayout === 'none'
        ? ''
        : (ttdLayout === 'double'
          ? `
            <table style="width:100%; margin-top:24px; text-align:center; font-size:${sizePt}pt; border-collapse:collapse; opacity:0.85;">
              <tr>
                <td style="width:50%;"><div>&nbsp;</div><div>Yang bersangkutan,</div><div style="height:58px;"></div><div><b><u>{{NAMA}}</u></b></div></td>
                <td style="width:50%;"><div>${escapeHtml(cfg.namaDesa || '')}, {{TANGGAL_SURAT}}</div><div>${escapeHtml(p1Jab)}</div><div style="height:58px;"></div><div><b><u>${escapeHtml(p1Nama)}</u></b></div></td>
              </tr>
            </table>
          `
          : `
            <div style="width:48%; margin-left:52%; margin-top:24px; text-align:center; font-size:${sizePt}pt; opacity:0.85;">
              <div>${escapeHtml(cfg.namaDesa || '')}, {{TANGGAL_SURAT}}</div>
              <div>${escapeHtml(p1Jab)}</div>
              <div style="height:58px;"></div>
              <div><b><u>${escapeHtml(p1Nama)}</u></b></div>
            </div>
          `);

      const overlay = document.createElement('div');
      overlay.id = 'tplEditorFullscreenOverlay';
      overlay.className = 'fixed inset-0 z-[9999] bg-slate-900/95 flex flex-col';
      overlay.innerHTML = `
        <div class="px-5 py-3 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
          <div class="flex items-center gap-2 text-xs font-extrabold">
            <i class="fa-solid fa-file-word text-emerald-400 text-base"></i>
            <span>Editor Full Screen — Kertas ${escapeHtml(ks.ukuran)} (${dim.w} × ${dim.h})</span>
          </div>
          <div class="flex flex-wrap items-center gap-1 bg-slate-800 px-2 py-1 rounded-xl border border-white/10 text-xs">
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('bold',false,null);" class="px-2 py-1 rounded hover:bg-slate-700 font-bold">B</button>
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('italic',false,null);" class="px-2 py-1 rounded hover:bg-slate-700 italic">I</button>
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('underline',false,null);" class="px-2 py-1 rounded hover:bg-slate-700 underline">U</button>
            <span class="w-px h-4 bg-white/20 mx-1"></span>
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('justifyLeft',false,null);" class="px-2 py-1 rounded hover:bg-slate-700"><i class="fa-solid fa-align-left"></i></button>
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('justifyCenter',false,null);" class="px-2 py-1 rounded hover:bg-slate-700"><i class="fa-solid fa-align-center"></i></button>
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('justifyRight',false,null);" class="px-2 py-1 rounded hover:bg-slate-700"><i class="fa-solid fa-align-right"></i></button>
            <button type="button" onclick="document.getElementById('fsTplEditor').focus(); document.execCommand('justifyFull',false,null);" class="px-2 py-1 rounded hover:bg-slate-700"><i class="fa-solid fa-align-justify"></i></button>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="applyAndCloseTemplateEditorFullscreen()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              <i class="fa-solid fa-check mr-1"></i> Terapkan & Tutup
            </button>
            <button type="button" onclick="document.getElementById('tplEditorFullscreenOverlay')?.remove()" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 text-white flex items-center justify-center">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
        <div class="flex-1 overflow-auto p-6 flex justify-center items-start bg-slate-800">
          <div style="width:${dim.w}; min-width:${dim.w}; min-height:${dim.h}; padding:${ks.marginTop}mm ${ks.marginRight}mm ${ks.marginBottom}mm ${ks.marginLeft}mm; box-sizing:border-box; font-family:'${escapeHtml(font)}', serif; font-size:${sizePt}pt; line-height:${lineH}; color:#000;"
            class="bg-white shadow-2xl rounded-sm flex flex-col justify-between">
            <div>
              <div contenteditable="false" class="select-none pointer-events-none">${kopPreviewHtml}</div>
              <div id="fsTplEditor" contenteditable="true" class="min-h-[420px] focus:outline-none">${ed.innerHTML}</div>
            </div>
            <div contenteditable="false" class="select-none pointer-events-none pt-4">${ttdPreviewHtml}</div>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
    }

    function applyAndCloseTemplateEditorFullscreen() {
      const fsEd = document.getElementById('fsTplEditor');
      const mainEd = document.getElementById('tplVisualEditor');
      if (fsEd && mainEd) {
        mainEd.innerHTML = fsEd.innerHTML;
      }
      document.getElementById('tplEditorFullscreenOverlay')?.remove();
      if (typeof showToast === 'function') {
        showToast('Perubahan dari Editor Full Screen diterapkan. Jangan lupa klik Simpan Template.', 'success');
      }
    }

    async function deleteTemplateSurat(id) {
      if (appData.templateSurat.length <= 1) {
        showToast('Minimal harus tersisa 1 template surat.', 'warning');
        return;
      }
      if (!confirm('Hapus template surat ini?')) return;
      appData.templateSurat = appData.templateSurat.filter(t => t.id !== id);
      if (uiState.editingTemplateId === id) {
        uiState.editingTemplateId = appData.templateSurat[0]?.id || '';
      }
      renderApp();
      await syncAppStateTabs({ APP_TEMPLATE_SURAT: appData.templateSurat });
      showToast('Template surat dihapus dari APP_TEMPLATE_SURAT.', 'info');
    }

    function insertMailMergeVar(variableText) {
      const ed = document.getElementById('tplVisualEditor');
      if (ed) {
        insertHtmlAtTplCursor(variableText);
        return;
      }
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
        tampilkanKop: true,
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
        isiHtml: `<p style="text-align:center; font-weight:bold; text-decoration:underline;">SURAT KETERANGAN</p><p style="text-align:center;">Nomor : {{NOMOR_SURAT}}</p><p>Yang bertanda tangan di bawah ini menerangkan bahwa <strong>{{NAMA}}</strong> (NIK: {{NIK}}) adalah benar warga Desa {{NAMA_DESA}}.</p>`
      });
      uiState.editingTemplateId = id;
      renderApp();
    }

    async function saveTemplateSuratEditor(e, id) {
      e.preventDefault();
      const idx = appData.templateSurat.findIndex(t => t.id === id);
      if (idx === -1) return;
      const ed = document.getElementById('tplVisualEditor');
      let safeLineHeight = parseFloat(String(document.getElementById('tplLineHeight')?.value || '1.5').replace(',', '.'));
      if (isNaN(safeLineHeight) || safeLineHeight <= 0 || safeLineHeight > 2.5) safeLineHeight = 1.5;
      appData.templateSurat[idx] = {
        ...appData.templateSurat[idx],
        nama: document.getElementById('tplNama').value.trim(),
        kodeKlasifikasi: document.getElementById('tplKode').value.trim(),
        kopMode: document.getElementById('tplKopMode').value,
        tampilkanKop: document.getElementById('tplTampilkanKop')?.checked !== false,
        fontFamily: document.getElementById('tplFont').value,
        fontSizePt: parseInt(document.getElementById('tplSize').value, 10) || 12,
        lineHeight: safeLineHeight,
        ttdLayout: document.getElementById('tplTtdLayout').value,
        pejabat1Jabatan: document.getElementById('tplP1Jab').value.trim(),
        pejabat1Nama: document.getElementById('tplP1Nama').value.trim(),
        isNikah: document.getElementById('tplIsNikah').checked,
        firstLineIndentCm: parseFloat(document.getElementById('tplFirstIndent').value) || 0,
        hangingIndentCm: parseFloat(document.getElementById('tplHangIndent').value) || 0,
        isiHtml: ed ? ed.innerHTML : (document.getElementById('tplIsiHtml')?.value || '')
      };
      renderApp();
      await syncAppStateTabs({ APP_TEMPLATE_SURAT: appData.templateSurat });
      showToast('Template surat berhasil disimpan ke APP_TEMPLATE_SURAT!', 'success');
    }

    function insertTplSignatureTable() {
      insertHtmlAtTplCursor(`
        <table style="width:100%; margin-top:20px; text-align:center; border-collapse:collapse;">
          <tr>
            <td style="width:50%; vertical-align:top; padding:4px;">Mengetahui,<br>Yang Bersangkutan<br><br><br><br><u><b>{{NAMA}}</b></u></td>
            <td style="width:50%; vertical-align:top; padding:4px;">{{NAMA_DESA}}, {{TANGGAL_SURAT}}<br>{{JABATAN_TTD}}<br><br><br><br><u><b>{{NAMA_KADES}}</b></u></td>
          </tr>
        </table><p><br></p>
      `);
    }

    async function importDocxToTemplateEditor(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (typeof showToast === 'function') showToast('Membaca file Word (.docx)...', 'info');

      try {
        if (!window.mammoth) {
          await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
          });
        }
        const arrayBuffer = await file.arrayBuffer();
        const result = await window.mammoth.convertToHtml({ arrayBuffer });
        const ed = document.getElementById('tplVisualEditor');
        if (ed) ed.innerHTML = result.value || '';
        if (typeof showToast === 'function') showToast('File .docx berhasil diimpor ke editor! Silakan ganti data contoh dengan variabel Mail-Merge.', 'success');
      } catch (err) {
        console.error(err);
        if (typeof showToast === 'function') showToast('Gagal mengimpor file .docx. Pastikan format file valid.', 'error');
      } finally {
        event.target.value = '';
      }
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
        allowedRegisters: (() => {
          if (Array.isArray(found.allowedRegisters)) return found.allowedRegisters;
          if (typeof found.allowedRegisters === 'string' && found.allowedRegisters.trim()) {
            try {
              const parsed = JSON.parse(found.allowedRegisters);
              return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
              return found.allowedRegisters.split(',').map(s => s.trim()).filter(Boolean);
            }
          }
          return [];
        })(),
        canDeleteRegister: Boolean(found.canDeleteRegister),
        canExportRegister: Boolean(found.canExportRegister),
        canEditKodeDesa: Boolean(found.canEditKodeDesa),
        canDeletePermohonan: Boolean(found.canDeletePermohonan),
        canExportPermohonan: Boolean(found.canExportPermohonan),
        pbbPermissions: (found.pbbPermissions && typeof found.pbbPermissions === 'object') ? found.pbbPermissions : {},
        pbbScope: found.pbbScope === 'penarik' ? 'penarik' : 'semua'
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
        allowedRegisters: ['pelayanan', 'keluar', 'masuk', 'sk', 'waris', 'nikah'],
        canDeleteRegister: false,
        canExportRegister: false,
        canEditKodeDesa: false,
        canDeletePermohonan: false,
        canExportPermohonan: false,
        pbbPermissions: { inputEdit: false, splitNop: false, bayar: false, lihatRekap: false },
        pbbScope: 'semua',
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
          <div id="subHakRegister" class="${u.allowedMenus.includes('register_arsip') ? '' : 'hidden'} p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">            <div class="text-xs font-extrabold text-violet-900">2b. Hak Akses Sub-Register Surat & Arsip</div>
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
            <div class="pt-2.5 mt-2.5 border-t border-violet-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-700">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanDeleteRegister" ${u.canDeleteRegister ? 'checked' : ''} class="w-4 h-4 rounded text-violet-600" />
                <span>Hapus Data & Rentang</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanExportRegister" ${u.canExportRegister ? 'checked' : ''} class="w-4 h-4 rounded text-violet-600" />
                <span>Export Excel & Cetak</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanEditKodeDesa" ${u.canEditKodeDesa ? 'checked' : ''} class="w-4 h-4 rounded text-violet-600" />
                <span>Ubah Kode Desa</span>
              </label>
            </div>
          </div>
          
          <!-- 2c. Centang Hak Akses Sub-Modul & Cakupan Data PBB Desa -->
          <div id="subHakPbb" class="${u.allowedMenus.includes('pbb_desa') ? '' : 'hidden'} p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">            <div>
              <div class="text-xs font-extrabold text-teal-900">2c. Hak Akses Sub-Modul & Cakupan Data PBB Desa</div>
              <div class="text-[11px] text-teal-700/80">Pilih fitur PBB yang boleh diakses & cakupan data untuk akun ini (jika menu <em>PBB Desa</em> dicentang).</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <label class="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" id="usrPbbInputEdit" ${u.pbbPermissions?.inputEdit ? 'checked' : ''} class="w-4 h-4 rounded text-teal-600" />
                <span>Input & Edit Objek Pajak (SPPT + GPS + Foto)</span>
              </label>
              <label class="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" id="usrPbbSplitNop" ${u.pbbPermissions?.splitNop ? 'checked' : ''} class="w-4 h-4 rounded text-teal-600" />
                <span>Pemecahan (Split) NOP Induk</span>
              </label>
              <label class="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" id="usrPbbBayar" ${u.pbbPermissions?.bayar ? 'checked' : ''} class="w-4 h-4 rounded text-teal-600" />
                <span>Input Laporan Lunas / Belum Lunas</span>
              </label>
              <label class="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" id="usrPbbLihatRekap" ${u.pbbPermissions?.lihatRekap ? 'checked' : ''} class="w-4 h-4 rounded text-teal-600" />
                <span>Lihat Rekap & Cetak PBB</span>
              </label>
            </div>
            <div class="pt-2 border-t border-teal-200/80 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
              <span class="font-bold text-teal-900">Cakupan Data PBB:</span>
              <select id="usrPbbScope" class="px-3 py-1.5 rounded-lg border border-teal-300 bg-white font-semibold text-slate-800">
                <option value="semua" ${u.pbbScope !== 'penarik' ? 'selected' : ''}>Lihat Semua Data PBB Desa</option>
                <option value="penarik" ${u.pbbScope === 'penarik' ? 'selected' : ''}>Hanya Sesuai Nama Akun (Petugas Tarik)</option>
              </select>
            </div>
          </div>
          
          <!-- 2d. Hak Akses Sub-Modul Permohonan RT/RW -->
          <div id="subHakPermohonan" class="${u.allowedMenus.includes('permohonan_rtrw') ? '' : 'hidden'} p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2.5">
            <div>
              <div class="text-xs font-extrabold text-sky-900">2d. Hak Akses Sub-Modul Permohonan RT/RW</div>
              <div class="text-[11px] text-sky-700">Atur seluruh izin menu <em>Permohonan RT/RW</em> di satu tempat (otomatis tampil jika menu dicentang).</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanAjukanPengantar" ${u.canAjukanPengantar ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Ajukan Permohonan Pengantar RT/RW (canAjukanPengantar)</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanKirimInfoRtRw" ${u.canKirimInfoRtRw ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Kirim Info / Instruksi ke RT/RW (canKirimInfoRtRw)</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanDeletePermohonan" ${u.canDeletePermohonan ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Hapus Data & Periode (Permohonan & Instruksi)</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanExportPermohonan" ${u.canExportPermohonan ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Export Excel Riwayat Permohonan</span>
              </label>
            </div>
          </div>

              <!-- 2e. Hak Akses Sub-Modul Persuratan Desa -->
          <div id="subHakPersuratan" class="${u.allowedMenus.includes('persuratan') ? '' : 'hidden'} p-4 rounded-2xl bg-violet-50/70 border border-violet-200 space-y-2.5">
            <div>
              <div class="text-xs font-extrabold text-violet-900">2e. Hak Akses Sub-Modul Persuratan Desa</div>
              <div class="text-[11px] text-violet-700">Atur izin hapus & export/cetak arsip (otomatis tampil jika menu <em>Persuratan Desa</em> dicentang).</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanDeletePersuratan" ${u.canDeletePersuratan ? 'checked' : ''} class="w-4 h-4 rounded text-violet-600" />
                <span>Hapus Baris & Hapus Rentang Arsip (canDeletePersuratan)</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanExportPersuratan" ${u.canExportPersuratan ? 'checked' : ''} class="w-4 h-4 rounded text-violet-600" />
                <span>Export Excel & Cetak Tabel Arsip (canExportPersuratan)</span>
              </label>
            </div>
          </div>
          
          <!-- 2f. Hak Akses Sub-Modul Master Penduduk -->
          <div id="subHakMasterPenduduk" class="${(u.allowedMenus || []).includes('master_penduduk') ? '' : 'hidden'} p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2.5">
            <div>
              <div class="text-xs font-extrabold text-sky-900">2f. Hak Akses Sub-Modul Master Penduduk</div>
              <div class="text-[11px] text-sky-700">Atur izin fitur aksi di Master Penduduk (otomatis tampil jika menu <em>Master Penduduk</em> dicentang).</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-700">
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanExportImportPenduduk" ${u.canExportImportPenduduk ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Import & Export CSV</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanEditPendudukMaster" ${u.canEditPendudukMaster ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Tombol Edit Data</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanPisahKkMaster" ${u.canPisahKkMaster ? 'checked' : ''} class="w-4 h-4 rounded text-sky-600" />
                <span>Tombol Pisah KK</span>
              </label>
            </div>
          </div>
          
          <!-- 2g. Hak Akses Sub-Modul Layanan Posyandu -->
          <div id="subHakPosyandu" class="${(u.allowedMenus || []).includes('posyandu') ? '' : 'hidden'} p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3">
            <div>
              <div class="text-xs font-extrabold text-rose-900">2g. Hak Akses Sub-Modul Layanan Posyandu</div>
              <div class="text-[11px] text-rose-700">Atur Posyandu yang boleh diakses, mode hak akses, dan sub-menu yang tampil.</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold text-slate-700">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Posyandu yang Diizinkan</label>
                <input type="text" id="usrAllowedPosyandu" value="${escapeHtml(Array.isArray(u.allowedPosyandu) ? u.allowedPosyandu.join(', ') : (u.allowedPosyandu || 'ALL'))}"
                  placeholder="ALL atau POS_MAWAR, POS_MELATI"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold" />
                <div class="text-[10px] text-slate-500 mt-1">Isi <strong>ALL</strong> untuk semua Posyandu, atau pisahkan ID_POS dengan koma.</div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Mode Akses Posyandu</label>
                <select id="usrPosyanduMode" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
                  <option value="INPUT" ${(u.posyanduMode || 'INPUT') === 'INPUT' ? 'selected' : ''}>INPUT (Bisa Lihat, Tambah, Edit, Hapus & Arsip)</option>
                  <option value="VIEW" ${u.posyanduMode === 'VIEW' ? 'selected' : ''}>VIEW (Hanya Lihat, Filter & Cetak Laporan)</option>
                </select>
              </div>
            </div>
            <div class="pt-2 border-t border-rose-200/70">
              <div class="text-[11px] font-bold text-rose-900 mb-2">Sub-Menu Posyandu yang Diizinkan:</div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-700">
                ${[
                  { id: 'ringkasan', label: 'Ringkasan & Pantau' },
                  { id: 'bumil', label: '1. Bumil/Nifas/Busui' },
                  { id: 'balita', label: '2. Bayi & Balita' },
                  { id: 'remaja', label: '3. Sekolah & Remaja' },
                  { id: 'produktif', label: '4. Usia Produktif' },
                  { id: 'lansia', label: '5. Lansia' },
                  { id: 'skrining', label: '6. Deteksi Dini & TBC' },
                  { id: 'laporan', label: 'Laporan & Cetak' },
                  { id: 'master', label: 'Jadwal & Master' }
                ].map(st => {
                  const arrSub = Array.isArray(u.allowedPosyanduSubtabs)
                    ? u.allowedPosyanduSubtabs
                    : ['ringkasan', 'bumil', 'balita', 'remaja', 'produktif', 'lansia', 'skrining', 'laporan', 'master'];
                  const checked = arrSub.includes(st.id) ? 'checked' : '';
                  return `<label class="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="usrAllowedPosyanduSubtabs" value="${st.id}" ${checked} class="w-4 h-4 rounded text-rose-600" />
                    <span>${st.label}</span>
                  </label>`;
                }).join('')}
              </div>
            </div>
            <div class="pt-2 border-t border-rose-200/70">
              <div class="text-[11px] font-bold text-rose-900 mb-2">Hak Aksi Khusus Posyandu:</div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-700">
                <label class="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" id="usrCanEditPosyandu" ${u.canEditPosyandu !== false ? 'checked' : ''} class="w-4 h-4 rounded text-rose-600" />
                  <span>Edit Data Posyandu</span>
                </label>
                <label class="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" id="usrCanDeletePosyandu" ${u.canDeletePosyandu !== false ? 'checked' : ''} class="w-4 h-4 rounded text-rose-600" />
                  <span>Hapus Data Posyandu</span>
                </label>
                <label class="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" id="usrCanImportPosyandu" ${u.canImportPosyandu !== false ? 'checked' : ''} class="w-4 h-4 rounded text-rose-600" />
                  <span>Tarik / Import dari Database</span>
                </label>
              </div>
            </div>
          </div>
          
                    <!-- 2h. Hak Akses Sub-Modul Aset Desa -->
          <div id="subHakAset" class="${(u.allowedMenus || []).includes('aset_desa') ? '' : 'hidden'} p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
            <div>
              <div class="text-xs font-extrabold text-indigo-900">2h. Hak Akses Sub-Modul Aset Desa</div>
              <div class="text-[11px] text-indigo-700">Atur izin kelola & hapus aset (otomatis tampil jika menu <em>Aset Desa</em> dicentang).</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanManageAset" ${u.canManageAset !== false ? 'checked' : ''} class="w-4 h-4 rounded text-indigo-600" />
                <span>Kelola Aset, Pinjam, Serah Terima & Cetak Label (canManageAset)</span>
              </label>
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" id="usrCanDeleteAset" ${u.canDeleteAset ? 'checked' : ''} class="w-4 h-4 rounded text-indigo-600" />
                <span>Hapus Data Aset & Riwayat (canDeleteAset)</span>
              </label>
            </div>
          </div>
          
          <!-- 3, 4, 5 & 6. Hak Khusus Verifikasi, Pengumuman, Struktur & Ekspor Laporan -->
          <div id="subHakKhususWrap" class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <label id="subHakVerify" class="${(u.allowedMenus || []).includes('verifikasi_penduduk') ? '' : 'hidden'} flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanVerify" type="checkbox" ${u.canVerifyPenduduk ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>3. Berhak Memverifikasi Data Penduduk (canVerifyPenduduk)</span>
            </label>
            <label id="subHakPengumuman" class="${(u.allowedMenus || []).includes('beranda') ? '' : 'hidden'} flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanPengumuman" type="checkbox" ${u.canManagePengumuman ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>4. Berhak Mengelola Panel Informasi / Pengumuman Desa (canManagePengumuman)</span>
            </label>
            <label id="subHakStruktur" class="${(u.allowedMenus || []).includes('struktur_desa') ? '' : 'hidden'} flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanStruktur" type="checkbox" ${u.canManageStruktur ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>5. Berhak Mengelola Struktur & Lembaga Desa (canManageStruktur)</span>
            </label>
              <label id="subHakExportLaporan" class="${(u.allowedMenus || []).includes('laporan_penduduk') ? '' : 'hidden'} flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
              <input id="usrCanExportLaporan" type="checkbox" ${u.canExportLaporan ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
              <span>6. Berhak Ekspor Excel & Cetak Mutasi Laporan Rekap (canExportLaporan)</span>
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

    function toggleSubMenuHakAkses() {
      const checkedMenus = Array.from(document.querySelectorAll('input[name="usrAllowedMenus"]:checked'))
        .map(el => el.value);

      const mapSub = {
        register_arsip: 'subHakRegister',
        pbb_desa: 'subHakPbb',
        persuratan: 'subHakPersuratan',
        master_penduduk: 'subHakMasterPenduduk',
        posyandu: 'subHakPosyandu',
        aset_desa: 'subHakAset',
        permohonan_rtrw: 'subHakPermohonan',
        verifikasi_penduduk: 'subHakVerify',
        beranda: 'subHakPengumuman',
        struktur_desa: 'subHakStruktur',
        laporan_penduduk: 'subHakExportLaporan'
      };

      Object.entries(mapSub).forEach(([menuId, boxId]) => {
        const box = document.getElementById(boxId);
        if (!box) return;
        box.classList.toggle('hidden', !checkedMenus.includes(menuId));
      });

      // Sembunyikan kotak pembungkus hijau jika keempat menu (3, 4, 5, 6) tidak ada yang dipilih
      const wrapKhusus = document.getElementById('subHakKhususWrap');
      if (wrapKhusus) {
        const adaYangTampil = ['verifikasi_penduduk', 'beranda', 'struktur_desa', 'laporan_penduduk'].some(id => checkedMenus.includes(id));
        wrapKhusus.classList.toggle('hidden', !adaYangTampil);
      }
    }

    // Pasang listener otomatis setiap kali checkbox menu utama berubah
    document.addEventListener('change', (e) => {
      if (e.target && e.target.name === 'usrAllowedMenus') {
        toggleSubMenuHakAkses();
      }
    });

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
        canDeleteRegister: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanDeleteRegister')?.checked),
        canExportRegister: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanExportRegister')?.checked),
        canEditKodeDesa: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanEditKodeDesa')?.checked),
        canDeletePermohonan: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanDeletePermohonan')?.checked),
        canExportPermohonan: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanExportPermohonan')?.checked),
        canDeletePersuratan: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanDeletePersuratan')?.checked),
        canExportPersuratan: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanExportPersuratan')?.checked),
        pbbPermissions: role === 'admin_lengkap'
          ? { inputEdit: true, splitNop: true, bayar: true, lihatRekap: true }
          : {
              inputEdit: Boolean(document.getElementById('usrPbbInputEdit')?.checked),
              splitNop: Boolean(document.getElementById('usrPbbSplitNop')?.checked),
              bayar: Boolean(document.getElementById('usrPbbBayar')?.checked),
              lihatRekap: Boolean(document.getElementById('usrPbbLihatRekap')?.checked)
            },
        pbbScope: role === 'admin_lengkap'
          ? 'semua'
          : (document.getElementById('usrPbbScope')?.value === 'penarik' ? 'penarik' : 'semua'),
        canVerifyPenduduk: role === 'admin_lengkap' ? true : document.getElementById('usrCanVerify').checked,
        canManagePengumuman: role === 'admin_lengkap' ? true : document.getElementById('usrCanPengumuman').checked,
        canManageStruktur: role === 'admin_lengkap' ? true : document.getElementById('usrCanStruktur').checked,
        canExportLaporan: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanExportLaporan')?.checked),
        canExportImportPenduduk: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanExportImportPenduduk')?.checked),
        canEditPendudukMaster: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanEditPendudukMaster')?.checked),
        canPisahKkMaster: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanPisahKkMaster')?.checked),
        allowedPosyandu: role === 'admin_lengkap' ? 'ALL' : ((document.getElementById('usrAllowedPosyandu')?.value || 'ALL').trim().toUpperCase() || 'ALL'),
        posyanduMode: role === 'admin_lengkap' ? 'INPUT' : (document.getElementById('usrPosyanduMode')?.value || 'INPUT'),
        allowedPosyanduSubtabs: role === 'admin_lengkap'
          ? ['ringkasan', 'bumil', 'balita', 'remaja', 'produktif', 'lansia', 'skrining', 'laporan', 'master']
          : Array.from(document.querySelectorAll('input[name="usrAllowedPosyanduSubtabs"]:checked')).map(el => el.value),
                canEditPosyandu: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanEditPosyandu')?.checked),
        canDeletePosyandu: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanDeletePosyandu')?.checked),
        canImportPosyandu: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanImportPosyandu')?.checked),
        canManageAset: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanManageAset')?.checked),
        canDeleteAset: role === 'admin_lengkap' ? true : Boolean(document.getElementById('usrCanDeleteAset')?.checked),
        canAjukanPengantar: Boolean(document.getElementById('usrCanAjukanPengantar')?.checked),
        canKirimInfoRtRw: Boolean(document.getElementById('usrCanKirimInfoRtRw')?.checked),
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
