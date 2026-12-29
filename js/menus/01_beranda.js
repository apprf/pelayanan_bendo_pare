    /*************************************************************************
     * 9. MODUL BERANDA & KELOLA PANEL INFORMASI DESA (canManagePengumuman)
     *************************************************************************/
    function renderBerandaView() {
      const scopedPenduduk = filterByUserScope(appData.pendudukAktif);
      const uniqueKK = new Set(scopedPenduduk.map(r => r['KK']).filter(Boolean));
      const scopedPermohonan = filterByUserScope(appData.permohonanSurat);
      const antreanSurat = scopedPermohonan.filter(p => p.status !== 'Selesai / Terbit');
      const canManageInfo = canUserManagePengumuman();

      const hasMenuAccess = (menuId) =>
        currentUser?.role === 'admin_lengkap' ||
        (Array.isArray(currentUser?.allowedMenus) && currentUser.allowedMenus.includes(menuId));

      const canAccessMasterPenduduk = hasMenuAccess('master_penduduk');
      const canAccessStruktur = hasMenuAccess('struktur_desa');
      const canAccessPersuratan = hasMenuAccess('persuratan');
      const canAccessPermohonanRtRw = hasMenuAccess('permohonan_rtrw');

      const visibleStatCardsCount =
        (canAccessMasterPenduduk ? 1 : 0) +
        (canAccessStruktur ? 1 : 0) +
        (canAccessPersuratan ? 1 : 0) +
        (canAccessPermohonanRtRw ? 1 : 0);

      const statGridColsClass =
        visibleStatCardsCount >= 4
          ? 'xl:grid-cols-4'
          : visibleStatCardsCount === 3
            ? 'xl:grid-cols-3'
            : visibleStatCardsCount === 2
              ? 'xl:grid-cols-2'
              : 'xl:grid-cols-1';

      const pengumumanList = [...(appData.config.pengumumanDesa || [])].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return String(b.tanggal || '').localeCompare(String(a.tanggal || ''));
      });

      return `
        <div class="space-y-6">
          <!-- Welcome Banner -->
          <div class="bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="space-y-2 max-w-2xl">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <i class="fa-solid fa-map-location-dot text-emerald-300"></i>
                <span>Cakupan Akses: ${escapeHtml(formatUserScopeSummary(currentUser))}</span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Halo, ${escapeHtml(currentUser.nama)}!
              </h1>
              <p class="text-sm text-emerald-100 leading-relaxed">
                Selamat bertugas di Sistem Informasi Pelayanan Kantor Desa ${escapeHtml(appData.config.namaDesa)}. Seluruh data terhubung langsung ke Cloud.
              </p>
            </div>
          </div>

          <!-- Kartu Statistik Interaktif -->
          <div class="grid grid-cols-1 sm:grid-cols-2 ${statGridColsClass} gap-4">
            ${canAccessMasterPenduduk ? `
              <div onclick="switchTab('master_penduduk')" class="cursor-pointer bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-400 hover:shadow-md transition">
                <div class="flex items-center justify-between mb-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Penduduk Aktif & KK</span>
                  <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg">
                    <i class="fa-solid fa-users"></i>
                  </div>
                </div>
                <div class="text-2xl sm:text-3xl font-extrabold text-slate-900">${scopedPenduduk.length.toLocaleString('id-ID')} <span class="text-sm font-semibold text-slate-500">Jiwa</span></div>
                <div class="mt-1 text-xs font-semibold text-emerald-700">${uniqueKK.size.toLocaleString('id-ID')} Kepala Keluarga (KK) • ${SHEET_DB_ACTIVE}</div>
              </div>
            ` : ''}

            ${canAccessStruktur ? `
              <div onclick="switchTab('struktur_desa')" class="cursor-pointer bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-sky-400 hover:shadow-md transition">
                <div class="flex items-center justify-between mb-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Struktur & Lembaga</span>
                  <div class="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-lg">
                    <i class="fa-solid fa-sitemap"></i>
                  </div>
                </div>
                <div class="text-2xl sm:text-3xl font-extrabold text-slate-900">${appData.strukturDesa.length} <span class="text-sm font-semibold text-slate-500">Pengurus</span></div>
                <div class="mt-1 text-xs font-semibold text-sky-700">10 Kategori Lembaga Desa (APP_STRUKTUR)</div>
              </div>
            ` : ''}

            ${canAccessPersuratan ? `
              <div onclick="switchTab('persuratan'); uiState.suratSubTab='arsip'; renderApp();" class="cursor-pointer bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-violet-400 hover:shadow-md transition">
                <div class="flex items-center justify-between mb-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Surat Terbit</span>
                  <div class="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center text-lg">
                    <i class="fa-solid fa-file-circle-check"></i>
                  </div>
                </div>
                <div class="text-2xl sm:text-3xl font-extrabold text-slate-900">${appData.arsipSurat.length} <span class="text-sm font-semibold text-slate-500">Dokumen</span></div>
                <div class="mt-1 text-xs font-semibold text-violet-700">Tersimpan di APP_ARSIP_SURAT</div>
              </div>
            ` : ''}

            ${canAccessPermohonanRtRw ? `
              <div onclick="switchTab('permohonan_rtrw')" class="cursor-pointer bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-amber-400 hover:shadow-md transition">
                <div class="flex items-center justify-between mb-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Permohonan Masuk</span>
                  <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg">
                    <i class="fa-solid fa-inbox"></i>
                  </div>
                </div>
                <div class="text-2xl sm:text-3xl font-extrabold text-slate-900">${antreanSurat.length} <span class="text-sm font-semibold text-slate-500">Antrean</span></div>
                <div class="mt-1 text-xs font-semibold text-amber-700">Total ${scopedPermohonan.length} Permohonan RT/RW</div>
              </div>
            ` : ''}
          </div>

          <!-- Grid 2 Kolom: Papan Pengumuman Resmi Desa & Tindak Lanjut Antrean Surat RT/RW -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <!-- Papan Pengumuman Resmi Desa -->
            <div class="${canAccessPersuratan ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col">
              <div class="p-5 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                <div class="flex items-center gap-2.5">
                  <div class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <i class="fa-solid fa-bullhorn"></i>
                  </div>
                  <div>
                    <h2 class="text-base font-extrabold text-slate-900">Papan Pengumuman Resmi Desa</h2>
                    <p class="text-xs text-slate-500">Informasi publik & koordinasi internal tersinkron Cloud</p>
                  </div>
                </div>
                ${canManageInfo ? `
                  <button type="button" onclick="openPengumumanModal()" class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition inline-flex items-center gap-1.5 shadow-xs">
                    <i class="fa-solid fa-plus"></i> + Tambah Informasi
                  </button>
                ` : ''}
              </div>

              <div class="p-5 space-y-4">
                ${pengumumanList.length === 0 ? `
                  <div class="text-center py-8 text-slate-400 text-sm">
                    Belum ada informasi atau pengumuman desa yang dipublikasikan.
                  </div>
                ` : pengumumanList.map(info => `
                  <div class="p-4 rounded-xl border ${info.pinned ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'} space-y-2.5">
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-center gap-2 flex-wrap">
                        ${info.pinned ? `<span class="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold"><i class="fa-solid fa-thumbtack"></i> DISEMATKAN</span>` : ''}
                        <span class="px-2.5 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[11px] font-bold">${escapeHtml(info.kategori || 'Pelayanan Umum')}</span>
                        <span class="text-xs text-slate-500"><i class="fa-regular fa-calendar"></i> ${formatTanggalIndo(info.tanggal)}</span>
                      </div>
                      ${canManageInfo ? `
                        <div class="flex items-center gap-1 shrink-0">
                          <button type="button" onclick="togglePinPengumuman('${info.id}')" title="Sematkan / Lepas Pin"
                            class="px-2 py-1 rounded-lg text-xs font-semibold ${info.pinned ? 'bg-emerald-100 text-emerald-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}">
                            <i class="fa-solid fa-thumbtack"></i>
                          </button>
                          <button type="button" onclick="openPengumumanModal('${info.id}')" title="Edit Informasi"
                            class="px-2 py-1 rounded-lg bg-white border border-slate-200 text-sky-600 hover:bg-sky-50 text-xs font-semibold">
                            <i class="fa-solid fa-pen"></i>
                          </button>
                          <button type="button" onclick="deletePengumuman('${info.id}')" title="Hapus Informasi"
                            class="px-2 py-1 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold">
                            <i class="fa-solid fa-trash"></i>
                          </button>
                        </div>
                      ` : ''}
                    </div>
                    <h3 class="text-sm sm:text-base font-extrabold text-slate-900">${escapeHtml(info.judul)}</h3>
                    <p class="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">${escapeHtml(info.isi)}</p>
                    ${info.gambar ? `
                      <div class="pt-1">
                        <img src="${escapeHtml(info.gambar)}" alt="Poster Informasi" class="max-h-56 rounded-xl border border-slate-200 object-contain bg-white" />
                      </div>
                    ` : ''}
                    <div class="text-[11px] text-slate-400">Dipublikasikan oleh: ${escapeHtml(info.penulis || 'Admin Desa')}</div>
                  </div>
                `).join('')}
              </div>
            </div>

            ${canAccessPersuratan ? `
              <!-- Panel Tindak Lanjut Antrean Surat RT/RW (5 kolom) -->
              <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col">
                <div class="p-5 border-b border-slate-200 flex items-center justify-between">
                  <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <i class="fa-solid fa-clock-rotate-left"></i>
                    </div>
                    <div>
                      <h2 class="text-base font-extrabold text-slate-900">Tindak Lanjut Antrean Surat RT/RW</h2>
                      <p class="text-xs text-slate-500">Permohonan pengantar warga siap diproses</p>
                    </div>
                  </div>
                  <button type="button" onclick="switchTab('permohonan_rtrw')" class="text-xs font-bold text-emerald-700 hover:underline">Lihat Semua</button>
                </div>

                <div class="p-5 space-y-3 flex-1">
                  ${antreanSurat.length === 0 ? `
                    <div class="text-center py-10 text-slate-400 text-sm">
                      <i class="fa-regular fa-circle-check text-3xl text-emerald-400 mb-2 block"></i>
                      Tidak ada antrean permohonan surat yang tertunda.
                    </div>
                  ` : antreanSurat.slice(0, 6).map(item => `
                    <div class="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-300 transition flex items-center justify-between gap-3">
                      <div class="min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                          <span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">${escapeHtml(item.status || 'Menunggu Verifikasi RT/RW')}</span>
                          <span class="text-[11px] text-slate-400">${escapeHtml(item.tanggal || '')}</span>
                        </div>
                        <div class="text-sm font-bold text-slate-900 truncate">${escapeHtml(item.namaPemohon)}</div>
                        <div class="text-xs text-slate-600 truncate">${escapeHtml(item.jenisSurat)} • ${escapeHtml(item.dusun || '')} ${escapeHtml(item.rtrw || '')}</div>
                      </div>
                      <button type="button" onclick="prosesPermohonanKeSurat('${item.id}')"
                        class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shrink-0">
                        Proses
                      </button>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    function openPengumumanModal(editId = null) {
      if (!canUserManagePengumuman()) {
        showToast('Anda tidak memiliki hak akses mengelola pengumuman desa.', 'error');
        return;
      }
      const existing = editId ? (appData.config.pengumumanDesa || []).find(p => p.id === editId) : null;
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-lg font-extrabold text-slate-900">${existing ? 'Edit Informasi Desa' : 'Tambah Informasi / Pengumuman Desa'}</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400 hover:bg-slate-100"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="savePengumumanForm(event, '${editId || ''}')" class="p-5 overflow-y-auto space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Judul Informasi *</label>
            <input id="infoJudul" type="text" required value="${escapeHtml(existing ? existing.judul : '')}" placeholder="Contoh: Jadwal Penyaluran Bantuan Pangan Beras"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
              <select id="infoKategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                ${['Pelayanan Umum', 'Bantuan Sosial', 'Kegiatan Desa', 'Kependudukan', 'Darurat / Penting'].map(k =>
                  `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`
                ).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Publikasi</label>
              <input id="infoTanggal" type="date" required value="${escapeHtml(existing ? existing.tanggal : new Date().toISOString().slice(0, 10))}"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700">
                <input id="infoPinned" type="checkbox" ${existing && existing.pinned ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600" />
                <span>Sematkan di Atas (Pin)</span>
              </label>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Isi Pengumuman *</label>
            <textarea id="infoIsi" rows="4" required placeholder="Tuliskan rincian informasi resmi desa..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none">${escapeHtml(existing ? existing.isi : '')}</textarea>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Lampiran Gambar / Poster Opsional (Dikompresi Otomatis)</label>
            <input id="infoGambarFile" type="file" accept="image/*" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-bold" />
            <input id="infoGambarExisting" type="hidden" value="${escapeHtml(existing ? (existing.gambar || '') : '')}" />
          </div>
          <div class="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">Simpan & Publikasikan ke Cloud</button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    async function savePengumumanForm(e, editId) {
      e.preventDefault();
      if (!canUserManagePengumuman()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak akses mengelola pengumuman desa.', 'error');
        }
        return;
      }
      const judul = document.getElementById('infoJudul').value.trim();
      const kategori = document.getElementById('infoKategori').value;
      const tanggal = document.getElementById('infoTanggal').value;
      const pinned = document.getElementById('infoPinned').checked;
      const isi = document.getElementById('infoIsi').value.trim();
      let gambar = document.getElementById('infoGambarExisting').value;

      const fileInput = document.getElementById('infoGambarFile');
      if (fileInput && fileInput.files && fileInput.files[0]) {
        gambar = await compressImageFile(fileInput.files[0], 720, 0.72);
      }

      if (!Array.isArray(appData.config.pengumumanDesa)) appData.config.pengumumanDesa = [];
      if (editId) {
        const idx = appData.config.pengumumanDesa.findIndex(p => p.id === editId);
        if (idx !== -1) {
          appData.config.pengumumanDesa[idx] = { ...appData.config.pengumumanDesa[idx], judul, kategori, tanggal, pinned, isi, gambar };
        }
      } else {
        appData.config.pengumumanDesa.unshift({
          id: 'INF-' + Date.now(),
          judul,
          kategori,
          tanggal,
          pinned,
          isi,
          gambar,
          penulis: currentUser.nama
        });
      }

      closeGlobalModal();
      renderApp();
      await syncAppStateTabs({ APP_CONFIG: appData.config });
      showToast('Informasi desa berhasil disimpan & disinkronkan ke APP_CONFIG!', 'success');
    }

    async function togglePinPengumuman(id) {
      if (!canUserManagePengumuman()) return;
      const item = (appData.config.pengumumanDesa || []).find(p => p.id === id);
      if (item) {
        item.pinned = !item.pinned;
        renderApp();
        await syncAppStateTabs({ APP_CONFIG: appData.config }, true);
        showToast(item.pinned ? 'Pengumuman disematkan.' : 'Pin pengumuman dilepas.', 'info');
      }
    }

    function deletePengumuman(id) {
      if (!canUserManagePengumuman()) return;
      const target = (appData.config.pengumumanDesa || []).find(p => p.id === id);
      const judul = target ? target.judul : 'pengumuman ini';
      window.__onConfirmHapusPengumuman = async () => {
        appData.config.pengumumanDesa = (appData.config.pengumumanDesa || []).filter(p => p.id !== id);
        if (typeof saveLocalCache === 'function') saveLocalCache();
        renderApp();
        await syncAppStateTabs({ APP_CONFIG: appData.config });
        showToast('Informasi desa dihapus.', 'success');
      };

      const html = `
        <div class="p-5 space-y-4">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Konfirmasi Hapus Pengumuman</h3>
              <p class="text-xs text-slate-600 mt-1">Yakin ingin menghapus informasi <strong>${escapeHtml(judul)}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeGlobalModal()"
              class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50">
              Batal
            </button>
            <button type="button" onclick="closeGlobalModal(); if(typeof window.__onConfirmHapusPengumuman==='function'){ window.__onConfirmHapusPengumuman(); window.__onConfirmHapusPengumuman=null; }"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
              Ya, Hapus
            </button>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

