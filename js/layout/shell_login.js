    function renderLoginView() {
      const cfg = appData.config || getDefaultConfig();
      const theme = cfg.loginTheme || getDefaultConfig().loginTheme;
      const isRealMode = cfg.modeAplikasi === 'REAL';

      const effectiveLogo = window.__tempLoginPreview?.logoDesa || cfg.logoDesa || '';
      const effectiveBanner = window.__tempLoginPreview?.bannerImage || theme.bannerImage || '';

      // Pastikan URL Google Drive selalu menggunakan format thumbnail langsung agar tidak diblokir
      const normalizeLoginMediaUrl = (raw, size = 'w1000') => {
        if (!raw) return '';
        const str = String(raw).trim();
        if (str.startsWith('data:')) return str;
        const resolved = typeof resolveDriveImageUrl === 'function' ? resolveDriveImageUrl(str) : str;
        const idMatch = resolved.match(/[?&]id=([a-zA-Z0-9_-]+)/) || resolved.match(/\/d\/([a-zA-Z0-9_-]+)/);
        if (idMatch && idMatch[1] && resolved.includes('drive.google.com')) {
          return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=${size}`;
        }
        return resolved;
      };

      const resolvedLogoUrl = normalizeLoginMediaUrl(effectiveLogo, 'w600');
      const resolvedBannerUrl = normalizeLoginMediaUrl(effectiveBanner, 'w1200');

      // Kurangi kepekatan overlay agar banner terlihat jelas & lepas bg-gradient-to-br saat banner ada
      const bannerStyle = resolvedBannerUrl
        ? `background-image: linear-gradient(135deg, rgba(6, 78, 59, 0.5), rgba(15, 23, 42, 0.7)), url('${escapeHtml(resolvedBannerUrl)}'); background-size: cover; background-position: center;`
        : '';

    return `
      <div class="min-h-screen flex flex-col lg:flex-row bg-slate-50">
        <!-- Panel Kiri: Identitas Desa & Tema Kustom -->
        <div style="${bannerStyle}" class="lg:w-7/12 ${resolvedBannerUrl ? 'bg-emerald-950' : `bg-gradient-to-br ${escapeHtml(theme.gradientClass || 'from-emerald-900 via-teal-800 to-slate-900')}`} text-white p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div class="relative z-10 flex items-center justify-between gap-3 flex-wrap">
            <div class="flex items-center gap-3">
              ${resolvedLogoUrl
                ? `<img src="${escapeHtml(resolvedLogoUrl)}" alt="Logo Desa" class="w-12 h-12 object-contain shrink-0" onerror="this.onerror=null; this.src='${escapeHtml(effectiveLogo)}';" />`
                : `<div class="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-xl font-extrabold shadow-md">
                    <i class="fa-solid fa-landmark text-emerald-300"></i>
                  </div>`
              }
              <div>
                <span class="text-xs uppercase tracking-widest text-emerald-200 font-semibold block">Pemerintah Kabupaten ${escapeHtml(cfg.kabupaten)}</span>
                    <h2 class="text-lg sm:text-xl font-extrabold tracking-tight">DESA ${escapeHtml(cfg.namaDesa)} • KEC. ${escapeHtml(cfg.kecamatan)}</h2>
                  </div>
                </div>
                <div id="headerSyncBadge">${renderSyncBadgeInner()}</div>
              </div>

              <div class="relative z-10 my-10 lg:my-0 max-w-2xl">
                <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs font-semibold tracking-wide mb-5">
                  <i class="fa-solid fa-shield-halved text-emerald-300"></i>
                  <span>SIMDESA CLOUD • KODE KEMENDAGRI: ${escapeHtml(cfg.kodeKemendagri)}</span>
                </div>
                <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight mb-4">
                  ${escapeHtml(theme.welcomeTitle)}
                </h1>
                <p class="text-base sm:text-lg text-slate-200 leading-relaxed mb-6">
                  ${escapeHtml(theme.welcomeSubtitle)}
                </p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-100/90">
                  <div class="flex items-start gap-2.5 bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/15">
                    <i class="fa-solid fa-location-dot text-emerald-300 mt-1"></i>
                    <span>${escapeHtml(cfg.alamatKantor)}</span>
                  </div>
                  <div class="flex items-start gap-2.5 bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/15">
                    <i class="fa-solid fa-clock text-emerald-300 mt-1"></i>
                    <span>${escapeHtml(cfg.jamLayanan)}</span>
                  </div>
                </div>
              </div>

              <div class="relative z-10 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300">
                <span>${escapeHtml(theme.footerNote)}</span>
                <span>Database Aktif: <strong>${SHEET_DB_ACTIVE}</strong></span>
              </div>
            </div>

            <!-- Panel Kanan: Form Login -->
            <div class="lg:w-5/12 flex items-center justify-center p-6 sm:p-10 bg-white">
              <div class="w-full max-w-md">
                <!-- Lencana Status Mode Aplikasi -->
                <div class="mb-6 flex items-center justify-between gap-2 flex-wrap">
                  ${isRealMode
                    ? `<span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <i class="fa-solid fa-cloud-arrow-up"></i> MODE REAL (GOOGLE SHEETS CLOUD)
                      </span>`
                    : `<span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <i class="fa-solid fa-flask"></i> MODE DEMO SIMULASI
                    </span>`
                  }
                  <div class="flex items-center gap-1.5">
                    <button type="button" onclick="triggerInstallPwaApp()" class="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition">
                      <i class="fa-solid fa-download"></i> Instal Aplikasi
                    </button>
                    <button type="button" onclick="loadFromGasBackend(true)" class="text-xs font-semibold text-slate-600 hover:text-emerald-700 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition">
                      <i class="fa-solid fa-arrows-rotate"></i> Sinkron Cloud
                    </button>
                  </div>
                </div>

                <h2 class="text-2xl font-extrabold text-slate-900 mb-1">Masuk ke Workspace</h2>
                <p class="text-sm text-slate-500 mb-6">Gunakan akun perangkat desa, operator pelayanan, atau pengurus RT/RW yang terdaftar.</p>

                <form onsubmit="handleLoginSubmit(event)" class="space-y-4">
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Username / NIK</label>
                    <div class="relative">
                      <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                        <i class="fa-solid fa-user"></i>
                      </span>
                      <input id="loginUsername" type="text" required autocomplete="username" placeholder="Masukkan username atau NIK"
                        class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition" />
                    </div>
                  </div>

                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Kata Sandi</label>
                    <div class="relative">
                      <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                        <i class="fa-solid fa-lock"></i>
                      </span>
                      <input id="loginPassword" type="password" required autocomplete="current-password" placeholder="••••••••"
                        class="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition" />
                      <button type="button" onclick="toggleLoginPasswordVisibility()" class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600">
                        <i id="loginEyeIcon" class="fa-solid fa-eye"></i>
                      </button>
                    </div>
                  </div>

                  <button type="submit" style="background-color: ${escapeHtml(theme.accentColor || '#059669')}"
                    class="w-full py-3.5 px-5 rounded-xl text-white font-bold text-sm shadow-lg hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-right-to-bracket"></i>
                    <span>Masuk ke Sistem Pelayanan</span>
                  </button>
                </form>

                <!-- ATURAN MUTLAK MODE REAL: Panel Demo HILANG TOTAL saat modeAplikasi === 'REAL' -->
                ${!isRealMode ? `
                  <div id="quickLoginDemoPanel" class="mt-8 pt-6 border-t border-slate-200">
                    <div class="flex items-center justify-between mb-3">
                      <span class="text-xs font-bold uppercase tracking-wider text-amber-700">Akses Cepat Simulasi Peran</span>
                      <button type="button" onclick="resetDemoFromLogin()" class="text-xs font-semibold text-rose-600 hover:underline">
                        <i class="fa-solid fa-rotate-left"></i> Reset Demo
                      </button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button type="button" onclick="quickDemoLogin('admin')" class="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left transition">
                        <div class="text-xs font-bold text-slate-800">Admin Lengkap</div>
                        <div class="text-[11px] text-slate-500">Semua Wilayah</div>
                      </button>
                      <button type="button" onclick="quickDemoLogin('pelayanan')" class="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left transition">
                        <div class="text-xs font-bold text-slate-800">Kasi Pelayanan</div>
                        <div class="text-[11px] text-slate-500">Surat & Verifikasi</div>
                      </button>
                      <button type="button" onclick="quickDemoLogin('rt01')" class="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-left transition">
                        <div class="text-xs font-bold text-slate-800">Ketua RT 01</div>
                        <div class="text-[11px] text-slate-500">Dusun Bendo</div>
                      </button>
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }

    function toggleLoginPasswordVisibility() {
      const inp = document.getElementById('loginPassword');
      const icon = document.getElementById('loginEyeIcon');
      if (!inp) return;
      if (inp.type === 'password') {
        inp.type = 'text';
        icon.className = 'fa-solid fa-eye-slash';
      } else {
        inp.type = 'password';
        icon.className = 'fa-solid fa-eye';
      }
    }

    function handleLoginSubmit(e) {
      e.preventDefault();
      const u = (document.getElementById('loginUsername').value || '').trim();
      const p = (document.getElementById('loginPassword').value || '').trim();
      const found = appData.users.find(usr =>
        (String(usr.username).toLowerCase() === u.toLowerCase() || String(usr.nik) === u) &&
        String(usr.password) === p
      );
      if (!found) {
        showToast('Username/NIK atau kata sandi tidak sesuai!', 'error');
        return;
      }
      currentUser = found;
      saveUserSession(found);
      activeTab = (found.allowedMenus && found.allowedMenus.length) ? found.allowedMenus[0] : 'beranda';
      startAutoSyncScheduler();
      if (appData.config.modeAplikasi === 'REAL') {
        if (typeof loadDataByUserRole === 'function') {
          loadDataByUserRole(found);
        } else {
          loadFromGasBackend(false);
        }
      }
      showToast(`Selamat datang kembali, ${found.nama}! (Sinkron otomatis aktif tiap 10 menit)`, 'success');
      renderApp();
    }

    function quickDemoLogin(username) {
      if (appData.config.modeAplikasi === 'REAL') return;
      const found = appData.users.find(u => u.username === username);
      if (found) {
        currentUser = found;
        saveUserSession(found);
        activeTab = 'beranda';
        startAutoSyncScheduler();
        showToast(`Masuk sebagai simulasi: ${found.nama}`, 'info');
        renderApp();
      }
    }

    function resetDemoFromLogin() {
      if (appData.config.modeAplikasi === 'REAL') return;
      generate50KKDemoPenduduk();
      showToast('Data demo 50 KK berhasil di-reset ulang.', 'success');
      renderApp();
    }

    function logoutUser() {
      stopAutoSyncScheduler();
      stopGpsWatch();
      clearUserSession();
      currentUser = null;
      renderApp();
    }

    /*************************************************************************
     * 8. KERANGKA WORKSPACE & NAVIGASI GANDA (SIDEBAR / TOPBAR 2 BARIS)
     *************************************************************************/
    function getVisibleMenus() {
      if (!currentUser) return [];
      if (currentUser.role === 'admin_lengkap') return ALL_MENU_ITEMS;
      const allowed = currentUser.allowedMenus || ['beranda'];
      return ALL_MENU_ITEMS.filter(m => allowed.includes(m.id));
    }

    function switchTab(tabId) {
      if (activeTab === 'input_penduduk' && tabId !== 'input_penduduk') {
        stopGpsWatch();
      }
      activeTab = tabId;
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function toggleNavMode() {
      appData.config.navMode = appData.config.navMode === 'sidebar' ? 'topbar' : 'sidebar';
      saveLocalCache();
      renderApp();
    }

    function renderWorkspaceShell() {
      const cfg = appData.config;
      const menus = getVisibleMenus();
      const pendingSuratCount = filterByUserScope(appData.permohonanSurat).filter(p => p.status !== 'Selesai / Terbit').length;
      const pendingVerifCount = canUserVerifyPenduduk() ? appData.antreanVerifikasiPenduduk.length : 0;
      const userPhoto = resolveDriveImageUrl(currentUser.foto || `FOTO_INDIVIDU/${currentUser.nik}.jpg`, 'user');
      const isTopbar = cfg.navMode === 'topbar';

      let activeContentHtml = '';
      switch (activeTab) {
        case 'beranda': activeContentHtml = renderBerandaView(); break;
        case 'master_penduduk': activeContentHtml = renderMasterPendudukView(); break;
        case 'input_penduduk': activeContentHtml = renderInputPendudukView(); break;
        case 'verifikasi_penduduk': activeContentHtml = renderAntreanVerifikasiPendudukView(); break;
        case 'mutasi_penduduk': activeContentHtml = renderMutasiPendudukView(); break;
        case 'laporan_penduduk': activeContentHtml = renderLaporanPendudukView(); break;
        case 'persuratan': activeContentHtml = renderPersuratanPage(); break;
        case 'register_arsip': activeContentHtml = renderRegisterArsipView(); break;
        case 'permohonan_rtrw': activeContentHtml = renderPermohonanRtRwPage(); break;
        case 'pbb_desa': activeContentHtml = renderPbbDesaView(); break;
        case 'posyandu': activeContentHtml = typeof renderPosyanduView === 'function' ? renderPosyanduView() : ''; break;  
        case 'aset_desa': activeContentHtml = typeof renderAsetDesaView === 'function' ? renderAsetDesaView() : ''; break;
        case 'struktur_desa': activeContentHtml = renderStrukturDesaView(); break;
        case 'profil_saya': activeContentHtml = renderProfilSayaView(); break;
        case 'pengaturan': activeContentHtml = renderPengaturanView(); break;
        default: activeContentHtml = renderBerandaView();
      }

      const headerBar = `
        <header class="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            ${!isTopbar ? `
              <button type="button" onclick="toggleMobileDrawer()" class="lg:hidden p-2.5 rounded-xl text-slate-600 hover:bg-slate-100">
                <i class="fa-solid fa-bars text-lg"></i>
              </button>
            ` : ''}
            <button type="button" onclick="switchTab('beranda')" class="flex items-center gap-2.5 text-left min-w-0 group">
              <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-extrabold shadow-sm group-hover:bg-emerald-700 transition shrink-0">
                <i class="fa-solid fa-landmark"></i>
              </div>
              <div class="min-w-0">
                <div class="text-sm sm:text-base font-extrabold text-slate-900 truncate group-hover:text-emerald-700 transition">
                  SIMDESA ${escapeHtml(cfg.namaDesa)}
                </div>
                <div class="text-[11px] text-slate-500 truncate hidden sm:block">
                  Kec. ${escapeHtml(cfg.kecamatan)} • Kab. ${escapeHtml(cfg.kabupaten)}
                </div>
              </div>
            </button>
          </div>

          <div class="flex items-center gap-2 sm:gap-3">
            <div id="headerSyncBadge" class="hidden md:block">${renderSyncBadgeInner()}</div>

            <!-- Tombol Instal Aplikasi (PWA) -->
            <button type="button" onclick="triggerInstallPwaApp()" title="Instal Aplikasi ke HP / Komputer"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-bold transition">
              <i class="fa-solid fa-download"></i>
              <span class="hidden sm:inline">Instal App</span>
            </button>

            <!-- Tombol Sync Manual -->
            <button
              type="button"
              id="headerManualSyncBtn"
              onclick="if (!syncStatus || syncStatus.state !== 'syncing') { if (typeof manualSyncCurrentMenu === 'function') manualSyncCurrentMenu(); }"
              class="w-9 h-9 rounded-xl border flex items-center justify-center transition shrink-0 ${
                (syncStatus && syncStatus.state === 'syncing')
                  ? 'bg-sky-50 text-sky-700 border-sky-200 cursor-wait'
                  : ((syncStatus && syncStatus.state === 'online')
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100')
              }"
              title="${(syncStatus && syncStatus.state === 'syncing') ? 'Sedang menyinkronkan...' : 'Sinkronisasi manual sesuai menu aktif'}"
              ${(syncStatus && syncStatus.state === 'syncing') ? 'disabled' : ''}
            >
              <i class="fa-solid fa-rotate text-sm ${(syncStatus && syncStatus.state === 'syncing') ? 'fa-spin' : ''}"></i>
            </button>

            <!-- Notifikasi Antrean Surat -->
            <button type="button" onclick="switchTab('permohonan_rtrw')" title="Antrean Permohonan Surat RT/RW"
              class="relative p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition">
              <i class="fa-solid fa-bell"></i>
              ${pendingSuratCount > 0 ? `<span class="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">${pendingSuratCount}</span>` : ''}
            </button>

            <!-- Switcher Mode Navigasi -->
            <button type="button" onclick="toggleNavMode()" title="Ganti Tata Letak Navigasi (Sidebar / Topbar 2 Baris)"
              class="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition">
              <i class="fa-solid ${isTopbar ? 'fa-table-columns' : 'fa-window-maximize'} text-emerald-600"></i>
              <span>${isTopbar ? 'Mode Sidebar' : 'Mode Topbar'}</span>
            </button>

            <!-- Profil User -->
            <button type="button" onclick="switchTab('profil_saya')" class="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-slate-50 transition">
              <img src="${escapeHtml(userPhoto)}" alt="Foto Profil" class="w-8 h-8 rounded-lg object-cover bg-slate-200" onerror="this.src='https://placehold.co/100x100/e2e8f0/475569?text=USER'" />
              <div class="text-left hidden md:block max-w-[140px]">
                <div class="text-xs font-bold text-slate-800 truncate">${escapeHtml(currentUser.nama)}</div>
                <div class="text-[10px] font-semibold text-emerald-700 truncate">${escapeHtml(currentUser.jabatan || currentUser.role)}</div>
              </div>
            </button>

            <button type="button" onclick="logoutUser()" title="Keluar" class="p-2.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition">
              <i class="fa-solid fa-right-from-bracket"></i>
            </button>
          </div>
        </header>
      `;

      if (isTopbar) {
        return `
          <div class="min-h-screen flex flex-col bg-slate-50">
            <div class="sticky top-0 z-40">
              ${headerBar}
              <!-- Baris Kedua: Topbar Navigasi -->
              <nav class="bg-white border-b border-slate-200 px-3 sm:px-6 py-2 overflow-x-auto">
                <div class="flex items-center gap-1.5 min-w-max">
                  ${menus.map(m => {
                    const isActive = activeTab === m.id;
                    const badge = m.id === 'verifikasi_penduduk' && pendingVerifCount > 0 ? pendingVerifCount : (m.id === 'permohonan_rtrw' && pendingSuratCount > 0 ? pendingSuratCount : 0);
                    return `
                      <button type="button" onclick="switchTab('${m.id}')"
                        class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${isActive ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">
                        <i class="fa-solid ${m.icon}"></i>
                        <span>${escapeHtml(m.label)}</span>
                        ${badge > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white text-emerald-700' : 'bg-rose-600 text-white'}">${badge}</span>` : ''}
                      </button>
                    `;
                  }).join('')}
                </div>
              </nav>
            </div>
            <main class="flex-1 p-3 sm:p-6 max-w-[1600px] w-full mx-auto">
              ${activeContentHtml}
            </main>
          </div>
        `;
      }

      // Default: Sidebar Layout + Mobile Drawer
      return `
        <div class="min-h-screen flex bg-slate-50">
          <!-- Mobile Backdrop -->
          <div id="mobileDrawerBackdrop" onclick="toggleMobileDrawer()" class="fixed inset-0 bg-slate-900/50 z-40 hidden lg:hidden"></div>

          <!-- Sidebar -->
          <aside id="workspaceSidebar" class="fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform duration-300 -translate-x-full lg:translate-x-0 shrink-0">
            <div class="p-4 border-b border-slate-800 flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-extrabold">
                  <i class="fa-solid fa-landmark"></i>
                </div>
                <div>
                  <div class="text-sm font-extrabold text-white tracking-tight">SIMDESA CLOUD</div>
                  <div class="text-[11px] text-emerald-400 font-semibold">${cfg.modeAplikasi === 'REAL' ? 'MODE REAL SHEETS' : 'MODE DEMO'}</div>
                </div>
              </div>
              <button type="button" onclick="toggleMobileDrawer()" class="lg:hidden text-slate-400 hover:text-white p-1.5">
                <i class="fa-solid fa-xmark text-lg"></i>
              </button>
            </div>

            <div class="flex-1 overflow-y-auto p-3 space-y-1">
              ${menus.map(m => {
                const isActive = activeTab === m.id;
                const badge = m.id === 'verifikasi_penduduk' && pendingVerifCount > 0 ? pendingVerifCount : (m.id === 'permohonan_rtrw' && pendingSuratCount > 0 ? pendingSuratCount : 0);
                return `
                  <button type="button" onclick="switchTab('${m.id}')"
                    class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${isActive ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}">
                    <span class="flex items-center gap-3">
                      <i class="fa-solid ${m.icon} w-4 text-center ${isActive ? 'text-white' : 'text-emerald-400'}"></i>
                      <span>${escapeHtml(m.label)}</span>
                    </span>
                    ${badge > 0 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isActive ? 'bg-white text-emerald-700' : 'bg-rose-500 text-white'}">${badge}</span>` : ''}
                  </button>
                `;
              }).join('')}
            </div>

            <div id="sidebarSyncStatus" class="p-3 border-t border-slate-800/80 bg-slate-950/60">
              ${typeof renderSidebarSyncInner === 'function'
                ? renderSidebarSyncInner()
                : `<div class="text-[11px] text-slate-300">Status Cloud: <strong class="text-emerald-400">Siap</strong></div>
                   <div class="text-[11px] text-slate-400 mt-0.5">Total Warga: ${(appData?.pendudukAktif || []).length} Jiwa</div>`
              }
            </div>
          </aside>

          <!-- Main Area -->
          <div class="flex-1 flex flex-col min-w-0">
            ${headerBar}
            <main class="flex-1 p-3 sm:p-6 max-w-[1600px] w-full mx-auto">
              ${activeContentHtml}
            </main>
          </div>
        </div>
      `;
    }

    function toggleMobileDrawer() {
      const sb = document.getElementById('workspaceSidebar');
      const bd = document.getElementById('mobileDrawerBackdrop');
      if (!sb || !bd) return;
      sb.classList.toggle('-translate-x-full');
      bd.classList.toggle('hidden');
    }

    /*************************************************************************
     * 20. GLOBAL MODAL & MAIN RENDER ENGINE
     *************************************************************************/
    function openGlobalModal(innerHtml) {
      const modal = document.getElementById('globalModal');
      const content = document.getElementById('globalModalContent');
      if (!modal || !content) return;
      content.innerHTML = innerHtml;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeGlobalModal() {
      const modal = document.getElementById('globalModal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function renderApp() {
      const root = document.getElementById('appRoot');
      if (!root) return;
      if (!currentUser) {
        root.innerHTML = renderLoginView();
      } else {
        root.innerHTML = renderWorkspaceShell();
      }
    }

    // Bootstrapping Cloud-First & Pemulihan Sesi 7x24 Jam
    window.addEventListener('DOMContentLoaded', () => {
      try {
        if (typeof initPwaInstallSupport === 'function') {
          initPwaInstallSupport();
        }
        if (typeof loadLocalCache === 'function') {
          loadLocalCache();
        }
        if (typeof applyDynamicPrintPageCss === 'function') {
          applyDynamicPrintPageCss();
        }

        // Pulihkan sesi login jika masih dalam rentang 7x24 jam dari aktivitas terakhir
        const restoredUser = restoreUserSessionIfValid();
        if (restoredUser) {
          currentUser = restoredUser;
          if (typeof activeTab !== 'undefined' && Array.isArray(restoredUser.allowedMenus) && restoredUser.allowedMenus.length) {
            activeTab = restoredUser.allowedMenus[0];
          }
          if (typeof startAutoSyncScheduler === 'function') {
            startAutoSyncScheduler();
          }
        }

        renderApp();
        hydrateCacheDariIndexedDb();

        // Jika belum login -> hanya muat APP_CONFIG & APP_USERS (Bootstrap Auth ringan)
        // Jika sesi login dipulihkan -> muat data sesuai hak akses akun
        if (!currentUser) {
          if (typeof loadBootstrapAuth === 'function') {
            loadBootstrapAuth(false);
          }
        } else if (typeof loadDataByUserRole === 'function') {
          loadDataByUserRole(currentUser);
        } else if (typeof loadFromGasBackend === 'function') {
          const maybePromise = loadFromGasBackend(false);
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(() => {
              if (typeof syncActiveUserWithLoadedUsers === 'function') {
                syncActiveUserWithLoadedUsers();
              }
              if (currentUser && typeof renderApp === 'function') renderApp();
            }).catch(() => {});
          }
        }
      } catch (err) {
        console.error('Gagal menginisialisasi aplikasi SIMDESA:', err);
      }
    });

