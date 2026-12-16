    /*************************************************************************
     * 12. ANTREAN VERIFIKASI INPUT/UPDATE PENDUDUK
     *************************************************************************/
    function renderAntreanVerifikasiPendudukView() {
      const list = appData.antreanVerifikasiPenduduk || [];
      const canVerify = canUserVerifyPenduduk();

      return `
        <div class="space-y-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">Antrean Verifikasi Input / Update Penduduk</h1>
              <p class="text-xs text-slate-500">Status Fitur Verifikasi: <strong>${appData.config.verifikasiPendudukAktif ? 'AKTIF' : 'NONAKTIF'}</strong> • Tab Cloud: <strong>APP_VERIFIKASI_PENDUDUK</strong></p>
            </div>
            <span class="px-3 py-1.5 rounded-xl text-xs font-bold ${canVerify ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}">
              ${canVerify ? 'Anda Berhak Memverifikasi' : 'Mode Lihat Antrean'}
            </span>
          </div>

          ${list.length === 0 ? `
            <div class="bg-white rounded-2xl p-12 border border-slate-200 text-center text-slate-400 text-sm">
              <i class="fa-solid fa-clipboard-check text-4xl text-emerald-400 mb-3 block"></i>
              Tidak ada pengajuan perubahan data penduduk yang menunggu verifikasi.
            </div>
          ` : `
            <div class="space-y-4">
              ${list.map(item => `
                <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div class="flex items-center gap-2 mb-1">
                      <span class="px-2.5 py-0.5 rounded-md text-[11px] font-bold ${item.jenisPerubahan === 'INPUT_BARU' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}">
                        ${escapeHtml(item.jenisPerubahan)}
                      </span>
                      <span class="text-xs text-slate-400">${escapeHtml(item.tanggalPengajuan.slice(0, 16).replace('T', ' '))}</span>
                    </div>
                    <div class="text-base font-extrabold text-slate-900">${escapeHtml(item.nama)} (NIK: ${escapeHtml(item.nik)})</div>
                    <div class="text-xs text-slate-500">Diajukan oleh: <strong>${escapeHtml(item.pengaju)}</strong></div>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button type="button" onclick="openCompareVerifikasiModal('${item.id}')" class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      <i class="fa-solid fa-code-compare mr-1"></i> Bandingkan Kolom
                    </button>
                    ${canVerify ? `
                      <button type="button" onclick="approveVerifikasiPenduduk('${item.id}')" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                        <i class="fa-solid fa-check mr-1"></i> Setujui & Masuk Database
                      </button>
                      <button type="button" onclick="rejectVerifikasiPenduduk('${item.id}')" class="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:text-white">
                        Tolak
                      </button>
                    ` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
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
      appData.antreanVerifikasiPenduduk = appData.antreanVerifikasiPenduduk.filter(v => v.id !== id);
      renderApp();
      await syncAppStateTabs({ APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk });
      showToast('Pengajuan perubahan data ditolak.', 'info');
    }

