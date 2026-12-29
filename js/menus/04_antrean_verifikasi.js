    /*************************************************************************
     * 12. ANTREAN VERIFIKASI INPUT/UPDATE PENDUDUK
     *************************************************************************/
    function getVerifikasiFilterState() {
      if (typeof uiState !== 'object' || !uiState) {
        window.__verifikasiFilter = window.__verifikasiFilter || { search: '', petugas: '', dusun: '', rtrw: '', status: '' };
        return window.__verifikasiFilter;
      }
      if (!uiState.verifikasiFilter) {
        uiState.verifikasiFilter = { search: '', petugas: '', dusun: '', rtrw: '', status: '' };
      }
      return uiState.verifikasiFilter;
    }

    function setVerifikasiFilterField(key, val) {
      const f = getVerifikasiFilterState();
      f[key] = val;
      if (key === 'dusun') {
        f.rtrw = '';
      }
      renderApp();
    }

    function resetVerifikasiFilter() {
      const f = getVerifikasiFilterState();
      f.search = '';
      f.petugas = '';
      f.dusun = '';
      f.rtrw = '';
      f.status = '';
      renderApp();
    }

    function renderAntreanVerifikasiPendudukView() {
      const allList = Array.isArray(appData.antreanVerifikasiPenduduk) ? appData.antreanVerifikasiPenduduk : [];
      const canVerify = canUserVerifyPenduduk();
      const myName = String(currentUser?.nama || '').trim().toUpperCase();
      const f = getVerifikasiFilterState();

      // 1. Batasi visibilitas berdasarkan hak akses
      // - canVerify: dapat melihat seluruh pengajuan
      // - petugas biasa: hanya melihat yang dia input sendiri
      const scopedList = canVerify
        ? allList
        : allList.filter(item => {
            const pengaju = String(item.pengaju || item.dataBaru?.['NAMA PENDATA'] || '').trim().toUpperCase();
            return myName && pengaju === myName;
          });

      // 2. Kumpulkan opsi dropdown unik dari data yang dapat dilihat
      const petugasOptions = [...new Set(
        scopedList
          .map(item => String(item.pengaju || item.dataBaru?.['NAMA PENDATA'] || '').trim())
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b));

      const dusunOptions = [...new Set(
        scopedList
          .map(item => String(item.dataBaru?.['DUSUN'] || item.dataLama?.['DUSUN'] || '').trim().toUpperCase())
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b));

      const rtrwSource = f.dusun
        ? scopedList.filter(item => String(item.dataBaru?.['DUSUN'] || item.dataLama?.['DUSUN'] || '').trim().toUpperCase() === f.dusun)
        : scopedList;

      const rtrwOptions = [...new Set(
        rtrwSource
          .map(item => String(item.dataBaru?.['RT/RW'] || item.dataLama?.['RT/RW'] || '').trim().toUpperCase())
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b));

      // 3. Terapkan pencarian dan filter
      const q = String(f.search || '').trim().toLowerCase();
      const filteredList = scopedList.filter(item => {
        const dBaru = item.dataBaru || {};
        const dLama = item.dataLama || {};
        const pengaju = String(item.pengaju || dBaru['NAMA PENDATA'] || '').trim();
        const dusun = String(dBaru['DUSUN'] || dLama['DUSUN'] || '').trim().toUpperCase();
        const rtrw = String(dBaru['RT/RW'] || dLama['RT/RW'] || '').trim().toUpperCase();
        const st = String(item.status || 'MENUNGGU').toUpperCase();

        if (f.status && st !== f.status) return false;
        if (f.petugas && pengaju !== f.petugas) return false;
        if (f.dusun && dusun !== f.dusun) return false;
        if (f.rtrw && rtrw !== f.rtrw) return false;

        if (q) {
          const hay = [
            item.nama,
            item.nik,
            dBaru['KK'] || dLama['KK'],
            pengaju,
            dusun,
            rtrw,
            item.jenisPerubahan
          ].map(v => String(v || '').toLowerCase()).join(' ');
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      return `
        <div class="space-y-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">Antrean Verifikasi Input / Update Penduduk</h1>
              <p class="text-xs text-slate-500">
                Status Fitur Verifikasi: <strong>${appData.config.verifikasiPendudukAktif ? 'AKTIF' : 'NONAKTIF'}</strong> •
                Tab Cloud: <strong>APP_VERIFIKASI_PENDUDUK</strong> •
                Menampilkan <strong>${filteredList.length}</strong> dari <strong>${scopedList.length}</strong> data
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="syncVerifikasiPendudukManual()"
                class="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold hover:bg-sky-600 hover:text-white transition">
                <i class="fa-solid fa-rotate mr-1"></i> Sync Tab Verifikasi
              </button>
              <span class="px-3 py-1.5 rounded-xl text-xs font-bold ${canVerify ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}">
                ${canVerify ? 'Anda Berhak Memverifikasi (Semua Data)' : 'Mode Lihat Pengajuan Saya'}
              </span>
            </div>
          </div>

          <!-- Bar Pencarian & Filter -->
          <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div class="${canVerify ? 'lg:col-span-3' : 'lg:col-span-4'}">
                <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Pencarian (Nama / NIK / KK)</label>
                <div class="relative">
                  <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                  <input type="text" value="${escapeHtml(f.search || '')}"
                    oninput="setVerifikasiFilterField('search', this.value)"
                    placeholder="Ketik nama, NIK, atau No. KK..."
                    class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-emerald-500" />
                </div>
              </div>

              <div class="lg:col-span-2">
                <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Status</label>
                <select onchange="setVerifikasiFilterField('status', this.value)"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="" ${!f.status ? 'selected' : ''}>Semua Status</option>
                  <option value="MENUNGGU" ${f.status === 'MENUNGGU' ? 'selected' : ''}>Menunggu</option>
                  <option value="REVISI" ${f.status === 'REVISI' ? 'selected' : ''}>Perlu Revisi</option>
                </select>
              </div>

              ${canVerify ? `
                <div class="lg:col-span-2">
                  <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Filter Nama Petugas</label>
                  <select onchange="setVerifikasiFilterField('petugas', this.value)"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="">Semua Petugas</option>
                    ${petugasOptions.map(p => `<option value="${escapeHtml(p)}" ${f.petugas === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
                  </select>
                </div>
              ` : ''}

              <div class="lg:col-span-2">
                <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Filter Dusun</label>
                <select onchange="setVerifikasiFilterField('dusun', this.value)"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="">Semua Dusun</option>
                  ${dusunOptions.map(d => `<option value="${escapeHtml(d)}" ${f.dusun === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                </select>
              </div>

              <div class="lg:col-span-2">
                <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Filter RT/RW</label>
                <select onchange="setVerifikasiFilterField('rtrw', this.value)"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="">Semua RT/RW</option>
                  ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}" ${f.rtrw === rt ? 'selected' : ''}>${escapeHtml(rt)}</option>`).join('')}
                </select>
              </div>

              <div class="${canVerify ? 'lg:col-span-1' : 'lg:col-span-2'} flex justify-end">
                <button type="button" onclick="resetVerifikasiFilter()" title="Reset Filter"
                  class="w-full px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                  <i class="fa-solid fa-rotate-left"></i>${canVerify ? '' : ' Reset'}
                </button>
              </div>
            </div>
          </div>

          ${filteredList.length === 0 ? `
            <div class="bg-white rounded-2xl p-12 border border-slate-200 text-center text-slate-400 text-sm">
              <i class="fa-solid fa-clipboard-check text-4xl text-emerald-400 mb-3 block"></i>
              ${scopedList.length === 0
                ? (canVerify ? 'Tidak ada pengajuan perubahan data penduduk yang menunggu verifikasi.' : 'Belum ada pengajuan yang Anda kirim untuk diverifikasi.')
                : 'Tidak ada data antrean yang cocok dengan pencarian atau filter yang dipilih.'}
            </div>
          ` : `
            <div class="space-y-4">
              ${filteredList.map(item => {
                const dBaru = item.dataBaru || {};
                const dLama = item.dataLama || {};
                const dusunTampil = dBaru['DUSUN'] || dLama['DUSUN'] || '-';
                const rtrwTampil = dBaru['RT/RW'] || dLama['RT/RW'] || '-';
                const pengajuTampil = item.pengaju || dBaru['NAMA PENDATA'] || '-';
                const isRevisi = String(item.status || 'MENUNGGU').toUpperCase() === 'REVISI';
                const isPengaju = Boolean(myName && String(pengajuTampil).trim().toUpperCase() === myName);
                return `
                  <div class="bg-white rounded-2xl p-5 border ${isRevisi ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'} shadow-xs space-y-3">
                    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div class="flex flex-wrap items-center gap-2 mb-1">
                          <span class="px-2.5 py-0.5 rounded-md text-[11px] font-bold ${item.jenisPerubahan === 'INPUT_BARU' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}">
                            ${escapeHtml(item.jenisPerubahan)}
                          </span>
                          <span class="px-2.5 py-0.5 rounded-md text-[11px] font-bold ${isRevisi ? 'bg-orange-100 text-orange-800' : 'bg-emerald-50 text-emerald-700'}">
                            ${isRevisi ? 'PERLU REVISI' : 'MENUNGGU VERIFIKASI'}
                          </span>
                          <span class="text-xs text-slate-400">${escapeHtml(String(item.tanggalPengajuan || '').slice(0, 16).replace('T', ' '))}</span>
                          <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            <i class="fa-solid fa-location-dot text-slate-400 mr-1"></i>${escapeHtml(dusunTampil)} • RT/RW ${escapeHtml(rtrwTampil)}
                          </span>
                        </div>
                        <div class="text-base font-extrabold text-slate-900">${escapeHtml(item.nama)} (NIK: ${escapeHtml(item.nik)})</div>
                        <div class="text-xs text-slate-500">Diajukan oleh: <strong>${escapeHtml(pengajuTampil)}</strong></div>
                      </div>
                      <div class="flex flex-wrap gap-2">
                        <button type="button" onclick="openCompareVerifikasiModal('${item.id}')" class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50">
                          <i class="fa-solid fa-code-compare mr-1"></i> Bandingkan Kolom
                        </button>
                        ${(isRevisi && isPengaju) ? `
                          <button type="button" onclick="openRevisiFormPenduduk('${item.id}')" class="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">
                            <i class="fa-solid fa-pen-to-square mr-1"></i> Perbaiki & Ajukan Ulang
                          </button>
                        ` : ''}
                        ${canVerify ? `
                          <button type="button" ${isRevisi ? 'disabled' : `onclick="approveVerifikasiPenduduk('${item.id}')"`}
                            class="px-4 py-2 rounded-xl text-xs font-bold ${isRevisi ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-700'}">
                            <i class="fa-solid fa-check mr-1"></i> Setujui & Masuk Database
                          </button>
                          ${isRevisi ? `
                            <span class="px-3.5 py-2 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center">
                              <i class="fa-solid fa-clock mr-1"></i> Menunggu Perbaikan Petugas
                            </span>
                          ` : `
                            <button type="button" onclick="openKembalikanVerifikasiModal('${item.id}')" class="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold hover:bg-amber-600 hover:text-white">
                              <i class="fa-solid fa-rotate-left mr-1"></i> Kembalikan
                            </button>
                          `}
                          <button type="button" onclick="rejectVerifikasiPenduduk('${item.id}')" class="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:text-white">
                            Tolak
                          </button>
                        ` : ''}
                      </div>
                    </div>
                    ${isRevisi && item.catatanVerifikator ? `
                      <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        <div class="font-bold mb-0.5"><i class="fa-solid fa-comment-dots mr-1"></i> Catatan Perbaikan dari Verifikator (${escapeHtml(item.verifikator || '-')}) • ${escapeHtml(String(item.tanggalRevisi || '').slice(0, 16).replace('T', ' '))}</div>
                        <div>${escapeHtml(item.catatanVerifikator)}</div>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }

    function openKembalikanVerifikasiModal(id) {
      if (!canUserVerifyPenduduk()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk memverifikasi data penduduk.', 'error');
        return;
      }
      const item = (appData.antreanVerifikasiPenduduk || []).find(v => v.id === id);
      if (!item) return;
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">Kembalikan ke Petugas (${escapeHtml(item.nama)})</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="submitKembalikanVerifikasi(event, '${escapeHtml(item.id)}')" class="p-5 space-y-4">
          <div class="text-xs text-slate-600">
            Pengaju: <strong>${escapeHtml(item.pengaju || '-')}</strong> • NIK: <span class="font-mono">${escapeHtml(item.nik || '-')}</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Catatan Perbaikan *</label>
            <textarea id="catatanRevisiInput" rows="4" required placeholder="Tuliskan bagian mana yang harus diperbaiki oleh petugas..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-500">${escapeHtml(item.catatanVerifikator || '')}</textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">
              <i class="fa-solid fa-paper-plane mr-1"></i> Kembalikan dengan Catatan
            </button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    async function submitKembalikanVerifikasi(e, id) {
      e.preventDefault();
      if (!canUserVerifyPenduduk()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk memverifikasi data penduduk.', 'error');
        return;
      }
      const catatan = (document.getElementById('catatanRevisiInput')?.value || '').trim();
      if (!catatan) return;
      const idx = (appData.antreanVerifikasiPenduduk || []).findIndex(v => v.id === id);
      if (idx === -1) return;

      appData.antreanVerifikasiPenduduk[idx] = {
        ...appData.antreanVerifikasiPenduduk[idx],
        status: 'REVISI',
        catatanVerifikator: catatan,
        verifikator: currentUser?.nama || 'Verifikator',
        tanggalRevisi: new Date().toISOString()
      };

      closeGlobalModal();
      renderApp();
      await syncAppStateTabs({ APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk });
      showToast('Pengajuan dikembalikan ke petugas dengan catatan perbaikan.', 'info');
    }

    function openRevisiFormPenduduk(id) {
      const item = (appData.antreanVerifikasiPenduduk || []).find(v => v.id === id);
      if (!item || !item.dataBaru) return;
      window.__revisiVerifikasiId = item.id;
      uiState.editingNik = item.jenisPerubahan === 'UPDATE_DATA' ? item.nik : null;
      uiState.editingKkMemberIdx = null;
      uiState.inputMode = 'individu';
      formDraft55 = normalizePendudukRow(JSON.parse(JSON.stringify(item.dataBaru)));
      activeTab = 'input_penduduk';
      renderApp();
      showToast('Silakan perbaiki data sesuai catatan verifikator, lalu klik Simpan untuk mengajukan ulang.', 'info');
    }

    function openCompareVerifikasiModal(id) {
      const item = appData.antreanVerifikasiPenduduk.find(v => v.id === id);
      if (!item) return;
      const lama = item.dataLama || {};
      const baru = item.dataBaru || {};
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">Perbandingan Data Lama vs Data Baru (${escapeHtml(item.nama)})</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 border-b border-slate-200">
                <th class="p-2.5">Nama Kolom</th>
                <th class="p-2.5">Data Lama (${SHEET_DB_ACTIVE})</th>
                <th class="p-2.5">Data Baru (Pengajuan)</th>
              </tr>
            </thead>
            <tbody>
              ${KOLOM_55_PENDUDUK.map(col => {
                const vOld = lama[col] || '-';
                const vNew = baru[col] || '-';
                const diff = vOld !== vNew;
                return `
                  <tr class="border-b border-slate-100 ${diff ? 'bg-amber-50/70' : ''}">
                    <td class="p-2 font-bold text-slate-700">${escapeHtml(col)}</td>
                    <td class="p-2 text-slate-500">${escapeHtml(vOld)}</td>
                    <td class="p-2 font-semibold ${diff ? 'text-emerald-800' : 'text-slate-700'}">${escapeHtml(vNew)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      openGlobalModal(html);
    }

    async function approveVerifikasiPenduduk(id) {
      if (!canUserVerifyPenduduk()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menyetujui verifikasi data penduduk.', 'error');
        return;
      }
      const idx = appData.antreanVerifikasiPenduduk.findIndex(v => v.id === id);
      if (idx === -1) return;
      const item = appData.antreanVerifikasiPenduduk[idx];
      const rec = normalizePendudukRow(item.dataBaru, appData.pendudukAktif.length + 1);

      const pIdx = appData.pendudukAktif.findIndex(p => String(p['NIK']) === String(rec['NIK']));
      if (pIdx !== -1) appData.pendudukAktif[pIdx] = rec;
      else appData.pendudukAktif.push(rec);

      appData.antreanVerifikasiPenduduk.splice(idx, 1);
      renderApp();

      await upsertPendudukAtomicKeGas([rec], { kk: rec['KK'], values: rec });
      await syncAppStateTabs({ APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk }, true);
      showToast(`Data ${rec['NAMA']} disetujui & disimpan secara atomik ke ${SHEET_DB_ACTIVE}!`, 'success');
    }

    async function rejectVerifikasiPenduduk(id) {
      if (!canUserVerifyPenduduk()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menolak verifikasi data penduduk.', 'error');
        return;
      }
      appData.antreanVerifikasiPenduduk = appData.antreanVerifikasiPenduduk.filter(v => v.id !== id);
      renderApp();
      await syncAppStateTabs({ APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk });
      showToast('Pengajuan perubahan data ditolak.', 'info');
    }

    async function syncVerifikasiPendudukManual() {
      if (typeof showToast === 'function') {
        showToast('Menyinkronkan tab APP_VERIFIKASI_PENDUDUK...', 'info');
      }
      await syncAppStateTabs({ APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk || [] });
      if (typeof showToast === 'function') {
        showToast('Tab APP_VERIFIKASI_PENDUDUK berhasil disinkronkan!', 'success');
      }
    }
