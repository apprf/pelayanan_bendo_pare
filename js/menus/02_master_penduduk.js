    /*************************************************************************
     * 10. MODUL KEPENDUDUKAN: MASTER DATA PENDUDUK (55 KOLOM + FOTO + PISAH KK)
     *************************************************************************/

    function canUserExportImportPenduduk() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canExportImportPenduduk);
    }

    function canUserEditPendudukMaster() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canEditPendudukMaster);
    }

    function canUserPisahKkMaster() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canPisahKkMaster);
    }

    function getFilteredMasterPenduduk() {
      let source = [];
      if (uiState.masterSubTab === 'aktif') source = appData.pendudukAktif;
      else if (uiState.masterSubTab === 'pindah') source = appData.pendudukPindah;
      else source = appData.pendudukMeninggal;

      let list = filterByUserScope(source);
      const q = (uiState.masterSearch || '').toLowerCase().trim();
      if (q) {
        list = list.filter(r =>
          String(r['NAMA'] || '').toLowerCase().includes(q) ||
          String(r['NIK'] || '').toLowerCase().includes(q) ||
          String(r['KK'] || '').toLowerCase().includes(q) ||
          String(r['NO'] || '').toLowerCase().includes(q) ||
          String(r['DUSUN'] || '').toLowerCase().includes(q)
        );
      }
      if (uiState.masterFilterDusun) {
        list = list.filter(r => String(r['DUSUN'] || '').toUpperCase() === uiState.masterFilterDusun.toUpperCase());
      }
      if (uiState.masterFilterRtRw) {
        list = list.filter(r => String(r['RT/RW'] || '').toUpperCase() === uiState.masterFilterRtRw.toUpperCase());
      }
      if (uiState.masterFilterJk) {
        list = list.filter(r => normalizeJenisKelamin(r['JENIS KELAMIN']) === normalizeJenisKelamin(uiState.masterFilterJk));
      }
      if (uiState.masterFilterAsal) {
        list = list.filter(r => String(r['ASAL_PENDUDUK'] || '').toUpperCase() === uiState.masterFilterAsal.toUpperCase());
      }

      const f = uiState.masterSortField;
      const asc = uiState.masterSortAsc ? 1 : -1;

      // Default: ikuti urutan asli dari backend/sheet untuk Aktif, Pindah, maupun Meninggal.
      // Hanya lakukan sort ulang jika user sudah mengklik header kolom secara manual.
      const pakaiSortManual = Boolean(f) && (f !== 'No Urut' || !uiState.masterSortAsc);
      if (pakaiSortManual) {
        list = [...list].sort((a, b) => {
          const va = a[f] || '';
          const vb = b[f] || '';
          if (f === 'No Urut' || f === 'Umur') {
            return ((parseInt(va, 10) || 0) - (parseInt(vb, 10) || 0)) * asc;
          }
          return String(va).localeCompare(String(vb)) * asc;
        });
      }

      return list;
    }

    function renderMasterTableBodyAndPagination() {
      const filtered = getFilteredMasterPenduduk();
      const total = filtered.length;
      const perPage = uiState.masterPerPage;
      const totalPages = Math.max(1, Math.ceil(total / perPage));
      if (uiState.masterPage > totalPages) uiState.masterPage = totalPages;
      const start = (uiState.masterPage - 1) * perPage;
      const pageItems = filtered.slice(start, start + perPage);
      const bolehEditMaster = canUserEditPendudukMaster();
      const bolehPisahKkMaster = canUserPisahKkMaster();

      const tbody = document.getElementById('masterPendudukTbody');
      const mobileCards = document.getElementById('masterPendudukMobileCards');
      const pagInfo = document.getElementById('masterPaginationContainer');
      if (!tbody || !pagInfo) return;

      if (pageItems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="px-4 py-10 text-center text-slate-400 text-sm">Tidak ada data penduduk yang sesuai kriteria filter.</td></tr>`;
        if (mobileCards) {
          mobileCards.innerHTML = `<div class="p-8 text-center text-slate-400 text-sm">Tidak ada data penduduk yang sesuai kriteria filter.</div>`;
        }
      } else {
        tbody.innerHTML = pageItems.map(r => {
          const fotoUrl = resolveDriveImageUrl(getIndividuPhotoRaw(r), 'user');
          const umur = getEffectiveUmur(r);
          const jkNorm = normalizeJenisKelamin(r['JENIS KELAMIN']);
          const jkLabel = jkNorm === 'LAKI-LAKI' ? 'L' : (jkNorm === 'PEREMPUAN' ? 'P' : '-');
          return `
            <tr class="hover:bg-slate-50 border-b border-slate-100 transition">
              <td class="px-1 py-2 w-[66px] text-[11px] font-mono text-slate-500 whitespace-nowrap">${escapeHtml(r['No Urut'] || '-')}<div class="text-[10px] text-emerald-700 font-bold">${escapeHtml(r['NO'])}</div></td>
              <td class="px-1 py-2 min-w-[160px]">
                <div class="flex items-center gap-1.5 min-w-0">
                  <img src="${escapeHtml(fotoUrl)}" alt="Foto" class="w-8 h-8 rounded-lg object-cover bg-slate-200 shrink-0 border border-slate-200" onerror="this.src='https://placehold.co/100x100/e2e8f0/475569?text=FOTO'" />
                  <div class="min-w-0">
                    <div class="text-[11px] font-bold text-slate-900 truncate" title="${escapeHtml(r['NAMA'])}">${escapeHtml(r['NAMA'])}</div>
                    <div class="text-[10px] font-mono text-slate-500 truncate">${escapeHtml(r['NIK'])}</div>
                  </div>
                </div>
              </td>
              <td class="px-1 py-2 w-[116px] text-[11px] font-mono text-slate-700 whitespace-nowrap">${escapeHtml(r['KK'])}<div class="text-[10px] font-sans font-semibold text-slate-500 truncate max-w-[100px]">${escapeHtml(r['SHDK'])}</div></td>
              <td class="px-1 py-2 w-[114px] text-[11px] text-slate-700 whitespace-nowrap"><span class="font-bold ${jkLabel === 'L' ? 'text-sky-700' : 'text-rose-700'}">${jkLabel}</span> • ${umur} Thn<div class="text-[10px] text-slate-400 truncate max-w-[100px]">${escapeHtml(r['TEMPAT LAHIR'])}, ${escapeHtml(r['TANGGAL LAHIR'])}</div></td>
              <td class="px-1 py-2 text-[11px] font-semibold text-slate-700 whitespace-nowrap">${escapeHtml(r['DUSUN'])}<div class="text-[10px] text-slate-500">RT/RW ${escapeHtml(r['RT/RW'])}</div></td>
              <td class="px-1 py-2 text-[11px] text-slate-600 max-w-[95px] truncate" title="${escapeHtml(r['PEKERJAAN'])}">${escapeHtml(r['PEKERJAAN'])}</td>
              <td class="px-1 py-2 w-[136px] whitespace-nowrap">
                <span title="${escapeHtml(r['STATUS KEPENDUDUKAN'] || uiState.masterSubTab.toUpperCase())}"
                  class="inline-block max-w-[132px] truncate align-middle px-2 py-0.5 rounded-full text-[10px] font-bold ${uiState.masterSubTab === 'aktif' ? 'bg-emerald-100 text-emerald-800' : (uiState.masterSubTab === 'pindah' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700')}">
                  ${escapeHtml(r['STATUS KEPENDUDUKAN'] || uiState.masterSubTab.toUpperCase())}
                </span>
              </td>
              <td class="px-1 py-2 text-left w-[124px]">
                <div class="grid grid-cols-2 gap-1 w-[120px]">
                  <button type="button" onclick="openDetailPendudukModal('${escapeHtml(r['NIK'])}', '${uiState.masterSubTab}')" title="Detail 55 Kolom & Galeri Foto"
                    class="px-1 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white text-[10px] font-bold transition whitespace-nowrap">
                    <i class="fa-solid fa-eye"></i> Detail
                  </button>
                  <button type="button" onclick="cetakKartuKeluarga('${escapeHtml(r['KK'])}', '${uiState.masterSubTab}')" title="Lihat & Cetak Salinan Kartu Keluarga"
                    class="px-1 py-1 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white text-[10px] font-bold transition whitespace-nowrap">
                    <i class="fa-solid fa-print"></i> KK
                  </button>
                  ${uiState.masterSubTab === 'aktif' ? `
                    ${bolehEditMaster ? `
                     <button type="button" onclick="editPendudukByNik('${escapeHtml(r['NIK'])}')"
                       class="px-1 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold hover:bg-amber-600 hover:text-white transition whitespace-nowrap">
                      <i class="fa-solid fa-pen-to-square"></i> Edit
                     </button>
                    ` : `
                      <button type="button" disabled title="Tidak memiliki hak akses Edit di Master Penduduk"
                        class="px-1 py-1 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-[10px] font-bold cursor-not-allowed opacity-60 whitespace-nowrap">
                        <i class="fa-solid fa-lock"></i> Edit
                     </button>
                    `}
                    ${bolehPisahKkMaster ? `
                     <button type="button" onclick="openPisahKKModal('${escapeHtml(r['NIK'])}')" title="Pisah KK (Pecah Keluarga)"
                       class="px-1 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-[10px] font-bold transition whitespace-nowrap">
                       <i class="fa-solid fa-code-branch"></i> Pisah
                     </button>
                    ` : `
                      <button type="button" disabled title="Tidak memiliki hak akses Pisah KK"
                        class="px-1 py-1 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-[10px] font-bold cursor-not-allowed opacity-60 whitespace-nowrap">
                        <i class="fa-solid fa-lock"></i> Pisah
                     </button>
                    `}
                  ` : ''}
                </div>
              </td>
            </tr>
          `;
        }).join('');

        if (mobileCards) {
          mobileCards.innerHTML = pageItems.map(r => {
            const fotoUrl = resolveDriveImageUrl(getIndividuPhotoRaw(r), 'user');
            const umur = getEffectiveUmur(r);
            const jkNorm = normalizeJenisKelamin(r['JENIS KELAMIN']);
            const jkLabel = jkNorm === 'LAKI-LAKI' ? 'Laki-laki' : (jkNorm === 'PEREMPUAN' ? 'Perempuan' : '-');
            const statusClass = uiState.masterSubTab === 'aktif'
              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
              : (uiState.masterSubTab === 'pindah'
                ? 'bg-amber-100 text-amber-800 border-amber-200'
                : 'bg-slate-200 text-slate-700 border-slate-300');

            return `
              <div class="p-4 border-b border-slate-200/80 bg-white hover:bg-slate-50/70 transition space-y-3">
                <!-- Header Kartu: Foto, Nama, NIK & Status -->
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <img src="${escapeHtml(fotoUrl)}" alt="Foto" class="w-12 h-12 rounded-2xl object-cover bg-slate-100 shrink-0 border border-slate-200 shadow-2xs" onerror="this.src='https://placehold.co/100x100/e2e8f0/475569?text=FOTO'" />
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">#${escapeHtml(r['No Urut'] || '-')}</span>
                        <span class="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">${escapeHtml(r['NO'])}</span>
                      </div>
                      <h3 class="text-sm font-extrabold text-slate-900 truncate mt-1">${escapeHtml(r['NAMA'])}</h3>
                      <div class="text-xs font-mono text-slate-500 truncate">NIK: ${escapeHtml(r['NIK'])}</div>
                    </div>
                  </div>
                  <span class="px-2.5 py-1 rounded-full border text-[10px] font-extrabold shrink-0 ${statusClass}">
                    ${escapeHtml(r['STATUS KEPENDUDUKAN'] || uiState.masterSubTab.toUpperCase())}
                  </span>
                </div>

                <!-- Grid Metadata Ringkas 2 Kolom -->
                <div class="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                  <div class="min-w-0">
                    <div class="text-[10px] font-bold uppercase text-slate-400">No. KK & SHDK</div>
                    <div class="font-mono font-semibold text-slate-800 truncate">${escapeHtml(r['KK'] || '-')}</div>
                    <div class="text-[11px] font-semibold text-emerald-700 truncate">${escapeHtml(r['SHDK'] || '-')}</div>
                  </div>
                  <div class="min-w-0">
                    <div class="text-[10px] font-bold uppercase text-slate-400">Wilayah Domisili</div>
                    <div class="font-bold text-slate-800 truncate">${escapeHtml(r['DUSUN'] || '-')}</div>
                    <div class="text-[11px] text-slate-600">RT/RW ${escapeHtml(r['RT/RW'] || '-')}</div>
                  </div>
                  <div class="min-w-0">
                    <div class="text-[10px] font-bold uppercase text-slate-400">JK & Usia</div>
                    <div class="font-semibold ${jkNorm === 'LAKI-LAKI' ? 'text-sky-700' : 'text-rose-700'}">${jkLabel} â€¢ ${umur} Thn</div>
                    <div class="text-[10px] text-slate-500 truncate">${escapeHtml(r['TEMPAT LAHIR'] || '-')}, ${escapeHtml(r['TANGGAL LAHIR'] || '-')}</div>
                  </div>
                  <div class="min-w-0">
                    <div class="text-[10px] font-bold uppercase text-slate-400">Pekerjaan</div>
                    <div class="font-medium text-slate-700 truncate">${escapeHtml(r['PEKERJAAN'] || '-')}</div>
                  </div>
                </div>

                <!-- Tombol Aksi Sentuh Ramah Mobile -->
                <div class="grid ${uiState.masterSubTab === 'aktif' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'} gap-2 pt-0.5">
                  <button type="button" onclick="openDetailPendudukModal('${escapeHtml(r['NIK'])}', '${uiState.masterSubTab}')"
                    class="py-2.5 px-3 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-600 hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-eye"></i> Detail
                  </button>
                  <button type="button" onclick="cetakKartuKeluarga('${escapeHtml(r['KK'])}', '${uiState.masterSubTab}')"
                    class="py-2.5 px-3 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-600 hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-print"></i> Salinan KK
                  </button>
                  ${uiState.masterSubTab === 'aktif' ? `
                    ${bolehEditMaster ? `
                     <button type="button" onclick="editPendudukByNik('${escapeHtml(r['NIK'])}')"
                       class="py-2.5 px-3 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold hover:bg-amber-600 hover:text-white transition flex items-center justify-center gap-1.5">
                      <i class="fa-solid fa-pen-to-square"></i> Edit
                     </button>
                    ` : `
                      <button type="button" disabled title="Tidak memiliki hak akses Edit di Master Penduduk"
                        class="py-2.5 px-3 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-xs font-bold cursor-not-allowed opacity-60 flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-lock"></i> Edit
                     </button>
                    `}
                    ${bolehPisahKkMaster ? `
                     <button type="button" onclick="openPisahKKModal('${escapeHtml(r['NIK'])}')"
                       class="py-2.5 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5">
                       <i class="fa-solid fa-code-branch"></i> Pisah KK
                     </button>
                    ` : `
                      <button type="button" disabled title="Tidak memiliki hak akses Pisah KK"
                        class="py-2.5 px-3 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-xs font-bold cursor-not-allowed opacity-60 flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-lock"></i> Pisah KK
                     </button>
                    `}
                  ` : ''}
                </div>
              </div>
            `;
          }).join('');
        }
      }

      pagInfo.innerHTML = `
        <div class="text-xs text-slate-500 text-center sm:text-left">
          Menampilkan <strong>${total === 0 ? 0 : start + 1}</strong> - <strong>${Math.min(start + perPage, total)}</strong> dari <strong>${total}</strong> data penduduk
        </div>
        <div class="flex items-center justify-center sm:justify-end gap-1.5 w-full sm:w-auto">
          <button type="button" ${uiState.masterPage <= 1 ? 'disabled' : ''} onclick="uiState.masterPage--; renderMasterTableBodyAndPagination();"
            class="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold disabled:opacity-40 hover:bg-slate-100">Prev</button>
          <span class="px-3 py-2 text-xs font-bold text-slate-700">Hal ${uiState.masterPage} / ${totalPages}</span>
          <button type="button" ${uiState.masterPage >= totalPages ? 'disabled' : ''} onclick="uiState.masterPage++; renderMasterTableBodyAndPagination();"
            class="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold disabled:opacity-40 hover:bg-slate-100">Next</button>
        </div>
      `;
    }

    // Pencarian real-time tanpa kehilangan fokus kursor
    function handleMasterSearchInput(val) {
      uiState.masterSearch = val;
      uiState.masterPage = 1;
      renderMasterTableBodyAndPagination();
    }

    function toggleMasterSort(field) {
      if (uiState.masterSortField === field) {
        uiState.masterSortAsc = !uiState.masterSortAsc;
      } else {
        uiState.masterSortField = field;
        uiState.masterSortAsc = true;
      }
      renderMasterTableBodyAndPagination();
    }

    function renderMasterPendudukView() {
      const bisaImportExportPenduduk = canUserExportImportPenduduk();
      const wilayahList = Array.isArray(appData?.wilayah) ? appData.wilayah : [];

      const scopeType = String(currentUser?.scopeType || 'ALL').toUpperCase();
      const scopeValues = Array.isArray(currentUser?.scopeValues)
        ? currentUser.scopeValues.map(v => String(v || '').trim().toUpperCase()).filter(Boolean)
        : [];
      const isGlobalScope = !currentUser || currentUser.role === 'admin_lengkap' || scopeType === 'ALL' || scopeValues.includes('ALL');

      const canInputOrUpdatePenduduk = Boolean(
        currentUser && (
          currentUser.role === 'admin_lengkap' ||
          (Array.isArray(currentUser.allowedMenus) && currentUser.allowedMenus.includes('input_penduduk'))
        )
      );

      const normRw = (rw) => {
        const s = String(rw || '').trim().toUpperCase();
        return /^\d+$/.test(s) ? s.padStart(3, '0') : s;
      };

      const dusunSet = new Set();
      const rtrwSet = new Set();

      wilayahList.forEach(w => {
        const wDusun = String(w.dusun || '').trim().toUpperCase();
        const rtList = Array.isArray(w.rtList) ? w.rtList : [];
        if (isGlobalScope) {
          if (wDusun) dusunSet.add(wDusun);
          rtList.forEach(rt => rtrwSet.add(String(rt || '').trim().toUpperCase()));
          return;
        }
        if (scopeType === 'DUSUN') {
          if (scopeValues.includes(wDusun)) {
            dusunSet.add(wDusun);
            rtList.forEach(rt => rtrwSet.add(String(rt || '').trim().toUpperCase()));
          }
        } else if (scopeType === 'RW') {
          rtList.forEach(rtRaw => {
            const rtClean = String(rtRaw || '').trim().toUpperCase();
            const rwPart = rtClean.includes('/') ? normRw(rtClean.split('/')[1]) : normRw(w.rw);
            if (scopeValues.includes(`${wDusun}|${rwPart}`)) {
              dusunSet.add(wDusun);
              rtrwSet.add(rtClean);
            }
          });
        } else if (scopeType === 'RTRW') {
          rtList.forEach(rtRaw => {
            const rtClean = String(rtRaw || '').trim().toUpperCase();
            if (scopeValues.includes(`${wDusun}|${rtClean}`)) {
              dusunSet.add(wDusun);
              rtrwSet.add(rtClean);
            }
          });
        }
      });

      const dusunOptions = [...dusunSet];
      const rtrwOptions = [...rtrwSet];

      if (!isGlobalScope && dusunOptions.length === 1) uiState.masterFilterDusun = dusunOptions[0];
      if (!isGlobalScope && rtrwOptions.length === 1) uiState.masterFilterRtRw = rtrwOptions[0];

      setTimeout(() => renderMasterTableBodyAndPagination(), 0);

      return `
        <div class="space-y-4 sm:space-y-5">
          <!-- Header & Action Buttons -->
          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 class="text-lg sm:text-xl font-extrabold text-slate-900">Master Data Kependudukan</h1>
              <p class="text-xs text-slate-500 mt-0.5">Terhubung langsung dengan Google Sheets tab <strong>${SHEET_DB_ACTIVE}</strong> & folder Google Drive.</p>
            </div>
            ${bisaImportExportPenduduk ? `
              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <label class="cursor-pointer px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-2 transition">
                  <i class="fa-solid fa-file-import text-emerald-700"></i>
                  <span>Import CSV (55 Kolom)</span>
                  <input type="file" accept=".csv,text/csv" onchange="importPendudukCsv(event)" class="hidden" />
                </label>
                <button type="button" onclick="exportPendudukCsv()" class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-2 transition">
                  <i class="fa-solid fa-file-export text-emerald-700"></i>
                  <span>Export CSV (55 Kolom)</span>
                </button>
              </div>
            ` : ''}
          </div>

          <!-- 3 Sub-Tabs Database (Scrollable di layar kecil) -->
          <div class="flex items-center gap-2 overflow-x-auto pb-1">
            <button type="button" onclick="uiState.masterSubTab='aktif'; uiState.masterPage=1; uiState.masterSortField='No Urut'; uiState.masterSortAsc=true; renderApp();"
              class="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition ${uiState.masterSubTab === 'aktif' ? 'bg-emerald-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}">
              <i class="fa-solid fa-user-check mr-1"></i> Penduduk Aktif (${filterByUserScope(appData.pendudukAktif).length})
            </button>
            <button type="button" onclick="uiState.masterSubTab='pindah'; uiState.masterPage=1; uiState.masterSortField='No Urut'; uiState.masterSortAsc=true; renderApp();"
              class="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition ${uiState.masterSubTab === 'pindah' ? 'bg-amber-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}">
              <i class="fa-solid fa-truck-moving mr-1"></i> Database Pindah (${filterByUserScope(appData.pendudukPindah).length})
            </button>
            <button type="button" onclick="uiState.masterSubTab='meninggal'; uiState.masterPage=1; uiState.masterSortField='No Urut'; uiState.masterSortAsc=true; renderApp();"
              class="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition ${uiState.masterSubTab === 'meninggal' ? 'bg-slate-800 text-white shadow' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}">
              <i class="fa-solid fa-book-skull mr-1"></i> Database Meninggal (${filterByUserScope(appData.pendudukMeninggal).length})
            </button>
          </div>

          <!-- Filter Multi-Kriteria, Urutkan Mobile & Pencarian -->
          <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div class="sm:col-span-2 lg:col-span-2 relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400"><i class="fa-solid fa-magnifying-glass"></i></span>
              <input type="text" value="${escapeHtml(uiState.masterSearch)}" oninput="handleMasterSearchInput(this.value)"
                placeholder="Cari Nama, NIK, No. KK, atau Kode NO..."
                class="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
            </div>
            <select onchange="uiState.masterFilterDusun=this.value; uiState.masterPage=1; renderMasterTableBodyAndPagination();"
              class="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white">
              ${(isGlobalScope || dusunOptions.length > 1) ? `<option value="">Semua Dusun</option>` : ''}
              ${dusunOptions.map(d => `<option value="${escapeHtml(d)}" ${uiState.masterFilterDusun === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
            </select>
            <select onchange="uiState.masterFilterRtRw=this.value; uiState.masterPage=1; renderMasterTableBodyAndPagination();"
              class="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white">
              ${(isGlobalScope || rtrwOptions.length > 1) ? `<option value="">Semua RT/RW</option>` : ''}
              ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}" ${uiState.masterFilterRtRw === rt ? 'selected' : ''}>RT/RW ${escapeHtml(rt)}</option>`).join('')}
            </select>
            <select onchange="uiState.masterFilterJk=this.value; uiState.masterPage=1; renderMasterTableBodyAndPagination();"
              class="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white">
              <option value="">Semua Jenis Kelamin</option>
              <option value="LAKI-LAKI" ${uiState.masterFilterJk === 'LAKI-LAKI' ? 'selected' : ''}>LAKI-LAKI</option>
              <option value="PEREMPUAN" ${uiState.masterFilterJk === 'PEREMPUAN' ? 'selected' : ''}>PEREMPUAN</option>
            </select>
            <div class="grid grid-cols-2 lg:grid-cols-1 gap-2">
              <select onchange="uiState.masterPerPage=parseInt(this.value,10); uiState.masterPage=1; renderMasterTableBodyAndPagination();"
                class="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white">
                <option value="25" ${uiState.masterPerPage === 25 ? 'selected' : ''}>25 / Hal</option>
                <option value="50" ${uiState.masterPerPage === 50 ? 'selected' : ''}>50 / Hal</option>
                <option value="100" ${uiState.masterPerPage === 100 ? 'selected' : ''}>100 / Hal</option>
              </select>
              <select onchange="toggleMasterSort(this.value)"
                class="lg:hidden px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white">
                <option value="No Urut" ${uiState.masterSortField === 'No Urut' ? 'selected' : ''}>Urut: No Urut</option>
                <option value="NAMA" ${uiState.masterSortField === 'NAMA' ? 'selected' : ''}>Urut: Nama</option>
                <option value="KK" ${uiState.masterSortField === 'KK' ? 'selected' : ''}>Urut: No. KK</option>
                <option value="Umur" ${uiState.masterSortField === 'Umur' ? 'selected' : ''}>Urut: Umur</option>
                <option value="DUSUN" ${uiState.masterSortField === 'DUSUN' ? 'selected' : ''}>Urut: Dusun</option>
              </select>
            </div>
          </div>

          <!-- Kontainer Adaptif: Kartu Mobile (< lg) & Tabel Desktop (>= lg) -->
          <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <!-- Tampilan Kartu Adaptif untuk Ponsel & Tablet Kecil -->
            <div id="masterPendudukMobileCards" class="lg:hidden divide-y divide-slate-200"></div>

            <!-- Tampilan Tabel Lengkap untuk Layar Lebar (>= lg) -->
            <div class="hidden lg:block overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    <th onclick="toggleMasterSort('No Urut')" class="px-3 py-3 cursor-pointer hover:text-emerald-700">Urut / NO <i class="fa-solid fa-sort ml-1"></i></th>
                    <th onclick="toggleMasterSort('NAMA')" class="px-3 py-3 cursor-pointer hover:text-emerald-700">Nama & NIK <i class="fa-solid fa-sort ml-1"></i></th>
                    <th onclick="toggleMasterSort('KK')" class="px-3 py-3 cursor-pointer hover:text-emerald-700">No. KK & SHDK <i class="fa-solid fa-sort ml-1"></i></th>
                    <th onclick="toggleMasterSort('Umur')" class="px-3 py-3 cursor-pointer hover:text-emerald-700">JK / Umur / TTL <i class="fa-solid fa-sort ml-1"></i></th>
                    <th onclick="toggleMasterSort('DUSUN')" class="px-3 py-3 cursor-pointer hover:text-emerald-700">Wilayah <i class="fa-solid fa-sort ml-1"></i></th>
                    <th class="px-3 py-3">Pekerjaan</th>
                    <th class="px-3 py-3">Status</th>
                    <th class="px-3 py-3 text-left">Aksi</th>
                  </tr>
                </thead>
                <tbody id="masterPendudukTbody"></tbody>
              </table>
            </div>
            <div id="masterPaginationContainer" class="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3"></div>
          </div>
        </div>
      `;
    }

    // Helper modal layar penuh untuk Foto Individu & Foto Rumah
    function closeFotoFullscreen() {
      const overlay = document.getElementById('fotoFullscreenOverlay');
      if (overlay) overlay.remove();
    }

    function openFotoFullscreen(url, title = 'Pratinjau Foto') {
      const safeUrl = escapeHtml(String(url || '').trim());
      if (!safeUrl) return;
      closeFotoFullscreen();

      const overlay = document.createElement('div');
      overlay.id = 'fotoFullscreenOverlay';
      overlay.className = 'fixed inset-0 z-[9999] bg-black/90 flex flex-col';
      overlay.innerHTML = `
        <div class="p-4 flex items-center justify-between text-white border-b border-white/10 shrink-0">
          <h3 class="text-sm font-extrabold truncate pr-4">${escapeHtml(title)}</h3>
          <button type="button" onclick="closeFotoFullscreen()"
            class="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 text-white flex items-center justify-center transition">
            <i class="fa-solid fa-xmark text-base"></i>
          </button>
        </div>
        <div onclick="if(event.target === this) closeFotoFullscreen()"
          class="flex-1 p-4 flex items-center justify-center overflow-auto">
          <img src="${safeUrl}" alt="${escapeHtml(title)}"
            class="max-h-[85vh] max-w-full object-contain rounded-xl shadow-2xl" />
        </div>
      `;
      document.body.appendChild(overlay);
    }

    function normalizeBerkasPendukungPath(rawItem) {
      const raw = String(rawItem || '').trim();
      if (!raw) return '';
      if (/^https?:\/\//i.test(raw)) return raw;
      const clean = raw.replace(/^\/+/, '');
      if (clean.toUpperCase().startsWith('BERKAS_PENDUKUNG/')) {
        return 'BERKAS_PENDUKUNG/' + clean.slice('BERKAS_PENDUKUNG/'.length);
      }
      return `BERKAS_PENDUKUNG/${clean}`;
    }

    function resolveBerkasPendukungUrl(rawItem) {
      const raw = String(rawItem || '').trim();
      if (!raw) return '';
      if (/^https?:\/\//i.test(raw)) return raw;

      const relPath = normalizeBerkasPendukungPath(raw);
      if (typeof resolveDriveImageUrl === 'function') {
        const resolved = resolveDriveImageUrl(relPath, 'doc');
        if (resolved && !String(resolved).includes('placehold.co')) {
          return resolved;
        }
      }
      if (typeof appData === 'object' && appData) {
        if (appData.photoUrlMap && appData.photoUrlMap[relPath]) return appData.photoUrlMap[relPath];
        if (appData.photoUrlMap && appData.photoUrlMap[raw]) return appData.photoUrlMap[raw];
      }
      return '';
    }

    async function openBerkasPendukungPreview(rawItem, labelTitle = '') {
      const relPath = normalizeBerkasPendukungPath(rawItem);
      const fileName = relPath.split('/').pop() || relPath;
      const isPdf = /\.pdf(\?|$)/i.test(fileName) || /\.pdf(\?|$)/i.test(rawItem);

      let previewUrl = '';
      let externalUrl = '';

      // 1. Cek jika sudah URL penuh
      if (/^https?:\/\//i.test(relPath) || relPath.startsWith('data:')) {
        previewUrl = relPath;
        externalUrl = relPath;
      }

      // 2. Cek indeks lokal driveFileIndexMap / photoUrlMap
      if (!previewUrl && typeof driveFileIndexMap === 'object' && driveFileIndexMap) {
        const hit = driveFileIndexMap[relPath] || driveFileIndexMap[relPath.toLowerCase()] || driveFileIndexMap[fileName] || driveFileIndexMap[fileName.toLowerCase()];
        if (hit && /^https?:\/\//i.test(hit)) {
          previewUrl = hit;
          externalUrl = hit;
        }
      }

      // 3. Jika belum terindeks, panggil GAS GET ?action=getDriveFile&includeBase64=1
      if (!previewUrl) {
        const gasUrl = (appData?.config?.gasWebAppUrl) || DEFAULT_GAS_WEB_APP_URL;
        const folderId = (appData?.config?.driveMainFolderId) || DEFAULT_DRIVE_MAIN_FOLDER_ID;
        if (gasUrl) {
          showToast(`Memuat berkas ${fileName} dari Drive...`, 'info');
          try {
            const sep = gasUrl.includes('?') ? '&' : '?';
            const reqUrl = `${gasUrl}${sep}action=getDriveFile&mainFolderId=${encodeURIComponent(folderId)}&relativePath=${encodeURIComponent(relPath)}&includeBase64=1`;
            const resp = await fetch(reqUrl);
            const res = await resp.json();

            if (res && res.status === 'success') {
              if (res.base64Data) {
                const mime = res.mimeType || (isPdf ? 'application/pdf' : (/\.png(\?|$)/i.test(fileName) ? 'image/png' : 'image/jpeg'));
                previewUrl = String(res.base64Data).startsWith('data:')
                  ? String(res.base64Data)
                  : `data:${mime};base64,${res.base64Data}`;
                // Simpan ke driveFileIndexMap agar klik berikutnya instan
                if (typeof driveFileIndexMap === 'object' && driveFileIndexMap) {
                  driveFileIndexMap[relPath] = previewUrl;
                }
              } else if (res.thumbnailUrl) {
                previewUrl = res.thumbnailUrl;
              }
              externalUrl = res.viewUrl || res.webViewLink || res.thumbnailUrl || previewUrl;
            }
          } catch (err) {
            console.warn('Gagal memuat getDriveFile:', err);
          }
        }
      }

      const bodyPreview = !previewUrl
        ? `<div class="p-6 text-center text-xs text-slate-600 space-y-2">
             <div class="font-bold text-slate-800">Berkas <span class="font-mono">${escapeHtml(fileName)}</span> tidak ditemukan di folder Drive.</div>
             <div>Pastikan file tersimpan di <span class="font-mono">${escapeHtml(relPath)}</span> pada folder utama Google Drive desa.</div>
           </div>`
        : isPdf
          ? `<iframe src="${escapeHtml(previewUrl)}" class="w-full h-[68vh] rounded-xl border border-slate-200 bg-slate-50"></iframe>`
          : `<div class="flex justify-center bg-slate-950/90 p-3 rounded-xl">
               <img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(fileName)}"
                 onerror="this.outerHTML='<div class=\\'p-6 text-center text-xs text-rose-200\\'>Pratinjau gambar tidak dapat dirender langsung. Silakan klik tombol <strong>Buka Tab Baru</strong> di kanan atas.</div>';"
                 class="max-h-[68vh] w-auto object-contain rounded-lg" />
             </div>`;

      const html = `
        <div class="p-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
          <div class="min-w-0">
            <h3 class="text-sm font-extrabold text-slate-900 truncate">
              ${labelTitle ? `${escapeHtml(labelTitle)}: ` : ''}${escapeHtml(fileName)}
            </h3>
            <div class="text-[11px] font-mono text-slate-500 truncate">${escapeHtml(relPath)}</div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${externalUrl ? `
              <a href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer"
                class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Tab Baru
              </a>
            ` : ''}
            <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400 hover:bg-slate-200">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
        <div class="p-4">${bodyPreview}</div>
      `;

      openGlobalModal(html);
    }

    function hapusItemBerkasPendukungForm(idx) {
      const list = String(formDraft55['FILE_PENDUKUNG'] || '').split(';').map(s => s.trim()).filter(Boolean);
      if (idx < 0 || idx >= list.length) return;
      list.splice(idx, 1);
      formDraft55['FILE_PENDUKUNG'] = list.join('; ');
      renderApp();
    }

    function openDetailPendudukModal(nik, subTab = 'aktif') {
      const pool = subTab === 'aktif' ? appData.pendudukAktif : (subTab === 'pindah' ? appData.pendudukPindah : appData.pendudukMeninggal);
      const r = pool.find(item => String(item['NIK']) === String(nik));
      if (!r) return;

      const fotoIndividu = resolveDriveImageUrl(getIndividuPhotoRaw(r), 'user');
      const fotoRumah = resolveDriveImageUrl(r['FOTO RUMAH'], 'house');
      const isAktifTab = subTab === 'aktif';
      const gps = isAktifTab ? String(r['KOORDINAT_GPS'] || '').trim() : '';
      const filesPendukung = isAktifTab
        ? String(r['FILE_PENDUKUNG'] || '').split(';').map(s => s.trim()).filter(Boolean)
        : [];

      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">${escapeHtml(r['NAMA'])}</h3>
            <p class="text-xs text-slate-500">NIK: ${escapeHtml(r['NIK'])} • No. KK: ${escapeHtml(r['KK'])} • Kode NO: ${escapeHtml(r['NO'])}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto space-y-6">
          <!-- Galeri Foto Individu, Foto Rumah & GPS -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
              <div class="text-xs font-bold text-slate-600 mb-2">Foto Individu</div>
              <img src="${escapeHtml(fotoIndividu)}" alt="Foto Individu"
                onclick="openFotoFullscreen('${escapeHtml(fotoIndividu)}', 'Foto Individu - ${escapeHtml(r['NAMA'])}')"
                title="Klik untuk tampilan penuh"
                class="w-36 h-36 mx-auto rounded-2xl object-cover border border-slate-300 bg-white cursor-zoom-in hover:opacity-90 transition" />
              <div class="text-[10px] text-slate-400 mt-1.5 truncate">${escapeHtml(getIndividuPhotoRaw(r) || 'Belum ada foto')}</div>
            </div>
            <div class="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
              <div class="text-xs font-bold text-slate-600 mb-2">Foto Rumah & GPS</div>
              <img src="${escapeHtml(fotoRumah)}" alt="Foto Rumah"
                onclick="openFotoFullscreen('${escapeHtml(fotoRumah)}', 'Foto Rumah - ${escapeHtml(r['NAMA'])}')"
                title="Klik untuk tampilan penuh"
                class="w-full h-36 mx-auto rounded-2xl object-cover border border-slate-300 bg-white cursor-zoom-in hover:opacity-90 transition" />
              <div class="mt-2 flex items-center justify-center gap-2">
                ${gps ? `
                  <a href="https://www.google.com/maps?q=${encodeURIComponent(gps)}" target="_blank" rel="noopener"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                    <i class="fa-solid fa-map-location-dot"></i> Buka Google Maps (${escapeHtml(gps)})
                  </a>
                ` : `<span class="text-[11px] text-slate-400">${isAktifTab ? 'Koordinat GPS belum terkunci' : 'GPS tidak tersedia di data mutasi'}</span>`}
              </div>
            </div>
            <div class="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div class="text-xs font-bold text-slate-600 mb-2">Berkas Pendukung Drive (${filesPendukung.length})</div>
              ${filesPendukung.length === 0 ? `<div class="text-xs text-slate-400 py-8 text-center">${isAktifTab ? 'Tidak ada berkas lampiran' : 'Berkas pendukung tidak tersedia di data mutasi'}</div>` : `
                <ul class="space-y-1.5">
                  ${filesPendukung.map((fp, i) => {
                    const normPath = normalizeBerkasPendukungPath(fp);
                    const fileName = normPath.split('/').pop() || normPath;
                    return `
                      <li>
                        <button type="button" onclick="openBerkasPendukungPreview('${escapeHtml(normPath)}', 'Berkas #${i + 1}')"
                          class="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition text-xs text-left">
                          <span class="truncate font-semibold text-slate-800">
                            <i class="fa-solid fa-paperclip text-emerald-600 mr-1.5"></i>
                            Berkas #${i + 1}: <span class="font-mono">${escapeHtml(fileName)}</span>
                          </span>
                          <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[11px] shrink-0">
                            <i class="fa-solid fa-eye mr-1"></i> Lihat
                          </span>
                        </button>
                      </li>
                    `;
                  }).join('')}
                </ul>
              `}
            </div>
          </div>

          <!-- Rincian Lengkap 55 Kolom -->
          <div>
            ${(() => {
              const base51 = KOLOM_55_PENDUDUK.slice(0, 51);
              const isPindah = subTab === 'pindah';
              const isMeninggal = subTab === 'meninggal';

              const extraPindah = [
                { label: 'JENIS TUJUAN PINDAH', keys: ['JENIS TUJUAN PINDAH'] },
                { label: 'TUJUAN RT/RW', keys: ['TUJUAN RT/RW'] },
                { label: 'TUJUAN DUSUN', keys: ['TUJUAN DUSUN'] },
                { label: 'TUJUAN DESA', keys: ['TUJUAN DESA'] },
                { label: 'TUJUAN KECAMATAN', keys: ['TUJUAN KECAMATAN'] },
                { label: 'TUJUAN KABUPATEN', keys: ['TUJUAN KABUPATEN'] },
                { label: 'TUJUAN PROVINSI', keys: ['TUJUAN PROVINSI'] },
                { label: 'TANGGAL PINDAH', keys: ['TANGGAL PINDAH'] },
                { label: 'KETERANGAN PINDAH', keys: ['KETERANGAN PINDAH'] },
                { label: 'PENDATA MUTASI', keys: ['PENDATA MUTASI'] },
                { label: 'WAKTU INPUT MUTASI', keys: ['WAKTU INPUT MUTASI'] }
              ];

              const extraMeninggal = [
                { label: 'TANGGAL MENINGGAL', keys: ['TANGGAL MENINGGAL'] },
                { label: 'SEBAB MENINGGAL', keys: ['SEBAB MENINGGAL'] },
                { label: 'TANGGAL PELAPORAN', keys: ['TANGGAL PELAPORAN'] },
                { label: 'PENDATA MUTASI', keys: ['PENDATA MUTASI'] },
                { label: 'WAKTU INPUT MUTASI', keys: ['WAKTU INPUT MUTASI'] }
              ];;

              const extraAktif = KOLOM_55_PENDUDUK.slice(51).map(col => ({ label: col, keys: [col] }));
              const extraCols = isPindah ? extraPindah : (isMeninggal ? extraMeninggal : extraAktif);

              const judulRincian = isPindah
                ? 'Rincian Lengkap Database Pindah (MUTASI KELUAR)'
                : (isMeninggal
                  ? 'Rincian Lengkap Database Meninggal (KEMATIAN)'
                  : `Rincian Seluruh 55 Kolom Database (${SHEET_DB_ACTIVE})`);

              const formatVal = (colLabel, rawVal) => {
                let displayVal = rawVal || '-';
                if (displayVal !== '-') {
                  if (colLabel === 'PENDAPATAN/BULAN') {
                    const fmt = formatDigitSeparator(displayVal);
                    displayVal = fmt ? `Rp ${fmt}` : displayVal;
                  } else if (colLabel === 'LUAS KEPEMILIKAN TANAH PEKARANGAN (m2)' || colLabel === 'LUAS KEPEMILIKAN TANAH SAWAH (m2)') {
                    const fmt = formatDigitSeparator(displayVal);
                    displayVal = fmt ? `${fmt} m²` : displayVal;
                  }
                }
                return displayVal;
              };

              const pickExtraVal = (keys) => {
                for (const k of keys) {
                  if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') {
                    return r[k];
                  }
                }
                return '-';
              };

              return `
                <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">${escapeHtml(judulRincian)}</h4>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  ${base51.map((col, idx) => `
                    <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div class="text-[10px] font-bold text-slate-400">${idx + 1}. ${escapeHtml(col)}</div>
                      <div class="text-xs font-semibold text-slate-800 break-words mt-0.5">${escapeHtml(formatVal(col, r[col]))}</div>
                    </div>
                  `).join('')}
                  ${extraCols.map((item, idx) => `
                    <div class="p-2.5 rounded-xl ${isPindah ? 'bg-amber-50/70 border-amber-200/80' : (isMeninggal ? 'bg-rose-50/70 border-rose-200/80' : 'bg-slate-50 border-slate-200/80')} border">
                      <div class="text-[10px] font-bold ${isPindah ? 'text-amber-700' : (isMeninggal ? 'text-rose-700' : 'text-slate-400')}">${52 + idx}. ${escapeHtml(item.label)}</div>
                      <div class="text-xs font-semibold text-slate-800 break-words mt-0.5">${escapeHtml(pickExtraVal(item.keys))}</div>
                    </div>
                  `).join('')}
                </div>
              `;
            })()}
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    function openPisahKKModal(nik) {
      if (!canUserPisahKkMaster()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk memproses Pisah KK.', 'error');
        return;
      }
      const r = appData.pendudukAktif.find(item => String(item['NIK']) === String(nik));
      if (!r) return;
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-lg font-extrabold text-slate-900">Pisah Kartu Keluarga (Pecah KK)</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400 hover:bg-slate-100"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="submitPisahKK(event, '${escapeHtml(r['NIK'])}')" class="p-5 space-y-4">
          <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            Warga <strong>${escapeHtml(r['NAMA'])}</strong> (NIK: ${escapeHtml(r['NIK'])}) akan dipisahkan dari KK lama (<strong>${escapeHtml(r['KK'])}</strong>) dan ditetapkan sebagai <strong>KEPALA KELUARGA</strong> baru.
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Nomor Kartu Keluarga (KK) Baru (16 Digit) *</label>
            <input id="pisahKkBaru" type="text" required minlength="16" maxlength="16" pattern="\\d{16}" placeholder="Masukkan 16 digit No. KK baru"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Alamat / Catatan Domisili KK Baru</label>
            <input id="pisahKkAlamat" type="text" value="${escapeHtml(r['CATATAN'] || '')}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">Proses Pisah KK & Sinkron Cloud</button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    async function submitPisahKK(e, nik) {
      e.preventDefault();
      if (!canUserPisahKkMaster()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk memproses Pisah KK.', 'error');
        return;
      }
      const newKk = document.getElementById('pisahKkBaru').value.trim();
      const newAlamat = document.getElementById('pisahKkAlamat').value.trim();
      const idx = appData.pendudukAktif.findIndex(item => String(item['NIK']) === String(nik));
      if (idx === -1) return;

      appData.pendudukAktif[idx]['KK'] = newKk;
      appData.pendudukAktif[idx]['SHDK'] = 'KEPALA KELUARGA';
      appData.pendudukAktif[idx]['CATATAN'] = newAlamat;
      appData.pendudukAktif[idx]['TANGGAL PENDATAAN'] = new Date().toISOString().slice(0, 10);

      // Optimistic UI Update: langsung simpan cache & tampilkan di layar
      if (typeof saveLocalCache === 'function') saveLocalCache();
      closeGlobalModal();
      renderApp();
      showToast(`Pisah KK ${newKk} diterapkan! Menyinkronkan ke ${SHEET_DB_ACTIVE}...`, 'info');

      // Background atomic sync (hanya kirim 1 baris yang berubah)
      const rowUpdated = appData.pendudukAktif[idx];
      if (typeof upsertPendudukAtomicKeGas === 'function') {
        upsertPendudukAtomicKeGas([rowUpdated]).then(() => {
          showToast(`Pisah KK berhasil! No. KK baru ${newKk} telah tersinkron ke ${SHEET_DB_ACTIVE}.`, 'success');
        }).catch(() => {});
      } else {
        fullSyncPendudukKeGas(true);
      }
    }

    function getShdkRank(shdk) {
      const s = String(shdk || '').trim().toUpperCase();
      if (s === 'KEPALA KELUARGA') return 1;
      if (s === 'SUAMI') return 2;
      if (s === 'ISTRI') return 3;
      if (s === 'ANAK') return 4;
      if (s === 'MENANTU') return 5;
      if (s === 'CUCU') return 6;
      if (s === 'ORANG TUA') return 7;
      if (s === 'MERTUA') return 8;
      if (s === 'FAMILI LAIN') return 9;
      if (s === 'PEMBANTU') return 10;
      return 11;
    }

    function sortMembersByShdk(members) {
      return [...members].sort((a, b) => {
        const rankDiff = getShdkRank(a['SHDK']) - getShdkRank(b['SHDK']);
        if (rankDiff !== 0) return rankDiff;
        const dateA = parseFlexibleDate(a['TANGGAL LAHIR']);
        const dateB = parseFlexibleDate(b['TANGGAL LAHIR']);
        if (dateA && dateB) return dateA.getTime() - dateB.getTime();
        return (parseInt(a['No Urut'], 10) || 0) - (parseInt(b['No Urut'], 10) || 0);
      });
    }

    function cetakKartuKeluarga(noKK, subTab = 'aktif') {
      const cleanKK = String(noKK || '').trim();
      if (!cleanKK) {
        showToast('Nomor Kartu Keluarga (KK) warga ini masih kosong.', 'warning');
        return;
      }

      const pool = subTab === 'pindah'
        ? appData.pendudukPindah
        : (subTab === 'meninggal' ? appData.pendudukMeninggal : appData.pendudukAktif);

      let anggotaRaw = pool.filter(r => String(r['KK'] || '').trim() === cleanKK);
      if (!anggotaRaw.length) {
        anggotaRaw = [
          ...appData.pendudukAktif,
          ...appData.pendudukPindah,
          ...appData.pendudukMeninggal
        ].filter(r => String(r['KK'] || '').trim() === cleanKK);
      }

      if (!anggotaRaw.length) {
        showToast(`Data anggota untuk No. KK ${cleanKK} tidak ditemukan.`, 'warning');
        return;
      }

      const anggota = sortMembersByShdk(anggotaRaw);
      const kkHead = anggota.find(a => String(a['SHDK'] || '').toUpperCase() === 'KEPALA KELUARGA') || anggota[0];

      const kkDocumentHtml = `
        <div style="padding:8mm; font-family:Arial, sans-serif; color:#000; background:#fff;">
          <h2 style="text-align:center; margin:0; font-size:15pt; font-weight:bold;">SALINAN DATA KARTU KELUARGA (DESA ${escapeHtml(appData.config.namaDesa)})</h2>
          <p style="text-align:center; margin:4px 0 14px; font-size:12pt; font-weight:bold;">No. KK : ${escapeHtml(cleanKK)}</p>
          <table style="width:100%; font-size:9.5pt; margin-bottom:10px; border-collapse:collapse;">
            <tr>
              <td style="width:155px; padding:2px 0;">Nama Kepala Keluarga</td>
              <td style="padding:2px 0;">: <strong>${escapeHtml(kkHead['NAMA'])}</strong></td>
              <td style="width:120px; padding:2px 0;">Dusun</td>
              <td style="padding:2px 0;">: ${escapeHtml(kkHead['DUSUN'] || '-')}</td>
            </tr>
            <tr>
              <td style="padding:2px 0;">Alamat / Catatan</td>
              <td style="padding:2px 0;">: ${escapeHtml(kkHead['CATATAN'] || '-')}</td>
              <td style="padding:2px 0;">RT / RW</td>
              <td style="padding:2px 0;">: ${escapeHtml(kkHead['RT/RW'] || '-')}</td>
            </tr>
            <tr>
              <td style="padding:2px 0;">Desa / Kelurahan</td>
              <td style="padding:2px 0;">: ${escapeHtml(appData.config.namaDesa)}</td>
              <td style="padding:2px 0;">Kecamatan / Kab.</td>
              <td style="padding:2px 0;">: ${escapeHtml(appData.config.kecamatan)} / ${escapeHtml(appData.config.kabupaten)}</td>
            </tr>
          </table>
          <table style="width:100%; border-collapse:collapse; font-size:8.5pt;" border="1" cellpadding="5">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="border:1px solid #334155;">No</th>
                <th style="border:1px solid #334155;">Nama Lengkap</th>
                <th style="border:1px solid #334155;">NIK</th>
                <th style="border:1px solid #334155;">JK</th>
                <th style="border:1px solid #334155;">Tempat, Tgl Lahir</th>
                <th style="border:1px solid #334155;">Agama</th>
                <th style="border:1px solid #334155;">Pendidikan</th>
                <th style="border:1px solid #334155;">Pekerjaan</th>
                <th style="border:1px solid #334155;">Status Kawin</th>
                <th style="border:1px solid #334155;">SHDK</th>
                <th style="border:1px solid #334155;">Nama Ayah</th>
                <th style="border:1px solid #334155;">Nama Ibu</th>
              </tr>
            </thead>
            <tbody>
              ${anggota.map((a, i) => `
                <tr>
                  <td style="border:1px solid #334155; text-align:center;">${i + 1}</td>
                  <td style="border:1px solid #334155; font-weight:bold;">${escapeHtml(a['NAMA'])}</td>
                  <td style="border:1px solid #334155; font-family:monospace;">${escapeHtml(a['NIK'])}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(normalizeJenisKelamin(a['JENIS KELAMIN']))}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['TEMPAT LAHIR'] || '-')}, ${escapeHtml(formatTanggalIndo(a['TANGGAL LAHIR']))}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['AGAMA'] || '-')}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['PENDIDIKAN AKHIR'] || '-')}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['PEKERJAAN'] || '-')}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['STATUS PERKAWINAN'] || '-')}</td>
                  <td style="border:1px solid #334155; font-weight:bold;">${escapeHtml(a['SHDK'] || '-')}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['NAMA AYAH'] || '-')}</td>
                  <td style="border:1px solid #334155;">${escapeHtml(a['NAMA IBU'] || '-')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      const modalHtml = `
        <div class="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Salinan Kartu Keluarga • No. KK: ${escapeHtml(cleanKK)}</h3>
            <p class="text-xs text-slate-500">Kepala Keluarga: <strong>${escapeHtml(kkHead['NAMA'])}</strong> • ${anggota.length} Anggota (Diurutkan sesuai SHDK)</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="triggerPrintKartuKeluarga()" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center gap-1.5 shadow-xs">
              <i class="fa-solid fa-print"></i> Cetak / Simpan PDF
            </button>
            <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
        <div id="kkModalPrintableContent" class="p-4 overflow-auto bg-slate-100">
          <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-x-auto">
            ${kkDocumentHtml}
          </div>
        </div>
      `;
      openGlobalModal(modalHtml);
    }

    function triggerPrintKartuKeluarga() {
      const contentEl = document.getElementById('kkModalPrintableContent');
      const printEl = document.getElementById('printAreaContainer');
      if (!contentEl || !printEl) return;
      printEl.innerHTML = contentEl.innerHTML;
      printEl.classList.remove('hidden');
      window.print();
      setTimeout(() => printEl.classList.add('hidden'), 500);
    }
   
    function exportPendudukCsv() {
      if (!canUserExportImportPenduduk()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak akses untuk export data penduduk.', 'error');
        }
        return;
      }
      const rows = getFilteredMasterPenduduk();
      const sep = ';';
      const header = KOLOM_55_PENDUDUK.join(sep);
      const kolomTeksAngka = ['NIK', 'KK', 'NO_KK', 'NO KK', 'NO_HP', 'NO. HP', 'NO_TELP', 'NO TELP'];
      const lines = rows.map(r =>
        KOLOM_55_PENDUDUK.map(col => {
          const valStr = String(r[col] ?? '');
          const isNomorPanjang = kolomTeksAngka.includes(col) && /^\d{8,}$/.test(valStr.trim());
          const cellVal = isNomorPanjang ? `="${valStr.replace(/"/g, '""')}"` : `"${valStr.replace(/"/g, '""')}"`;
          return cellVal;
        }).join(sep)
      );
      const csvContent = `\uFEFFsep=${sep}\r\n` + [header, ...lines].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const tgl = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `PENDATAAN_DESA_${appData.config.namaDesa}_${tgl}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Berhasil mengekspor ${rows.length} baris ke CSV 55 kolom.`, 'success');
    }

    function importPendudukCsv(event) {
      if (!canUserExportImportPenduduk()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak akses untuk import data penduduk.', 'error');
        }
        return;
      }

      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async function (e) {
        const text = e.target.result.replace(/^\uFEFF/, '');
        const rawLines = text.split(/\r?\n/).filter(l => l.trim());
        if (rawLines.length < 2) {
          showToast('File CSV kosong atau tidak memiliki baris data.', 'error');
          return;
        }

        const hasSepDirective = /^sep=(;|,)$/i.test(rawLines[0].trim());
        const dataLines = hasSepDirective ? rawLines.slice(1) : rawLines;
        if (dataLines.length < 2) {
          showToast('File CSV kosong atau tidak memiliki baris data.', 'error');
          return;
        }

        const sep = hasSepDirective
          ? rawLines[0].trim().slice(4)
          : (dataLines[0].includes(';') && !dataLines[0].includes(',') ? ';' : ',');

        const parseCsvLine = (line, delimiter) => {
          const result = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
              } else {
                inQuotes = !inQuotes;
              }
            } else if (ch === delimiter && !inQuotes) {
              result.push(current.trim());
              current = '';
            } else {
              current += ch;
            }
          }
          result.push(current.trim());
          return result;
        };

        const bersihkanSelCsv = (s) => String(s || '').trim().replace(/^="?|"?$/g, '').trim();
        const headers = parseCsvLine(dataLines[0], sep).map(h => bersihkanSelCsv(h));
        const importedRecords = [];

        for (let i = 1; i < dataLines.length; i++) {
          const cols = parseCsvLine(dataLines[i], sep);
          const rawObj = {};
          headers.forEach((h, idx) => {
            rawObj[h] = bersihkanSelCsv(cols[idx] || '');
          });

          const nikClean = String(rawObj['NIK'] || '').trim();
          const namaClean = String(rawObj['NAMA'] || '').trim();
          if (nikClean && namaClean) {
            const existingIdx = appData.pendudukAktif.findIndex(p => String(p['NIK']).trim() === nikClean);
            const fallbackUrut = existingIdx !== -1
              ? (appData.pendudukAktif[existingIdx]['No Urut'] || existingIdx + 1)
              : appData.pendudukAktif.length + 1;
            const normalized = normalizePendudukRow(rawObj, fallbackUrut);

            if (existingIdx !== -1) {
              normalized['No Urut'] = appData.pendudukAktif[existingIdx]['No Urut'] || normalized['No Urut'];
              normalized['NO'] = appData.pendudukAktif[existingIdx]['NO'] || normalized['NO'];
              appData.pendudukAktif[existingIdx] = normalized;
            } else {
              appData.pendudukAktif.push(normalized);
            }
            importedRecords.push(normalized);
          }
        }

        if (importedRecords.length === 0) {
          showToast('Tidak ada baris valid (kolom NIK dan NAMA wajib terisi).', 'warning');
          return;
        }

        if (typeof saveLocalCache === 'function') saveLocalCache();
        renderApp();
        showToast(`Berhasil mengimpor ${importedRecords.length} data penduduk. Menyinkronkan ke Cloud...`, 'info');

        if (typeof upsertPendudukAtomicKeGas === 'function') {
          await upsertPendudukAtomicKeGas(importedRecords);
        } else if (typeof fullSyncPendudukKeGas === 'function') {
          await fullSyncPendudukKeGas(true);
        }
        showToast(`Sinkronisasi ${importedRecords.length} data hasil impor CSV selesai!`, 'success');
      };

      reader.readAsText(file);
      event.target.value = '';
    }
