    /*************************************************************************
     * 13. MODUL MUTASI KEPENDUDUKAN (4 SUB-MENU + RIWAYAT LOG APP_RIWAYAT_MUTASI)
     *************************************************************************/
    function renderMutasiPendudukView() {
      const subTab = uiState.mutasiSubTab || 'masuk';
      const perPage = Number(uiState.mutasiPerPage || 25);
      const currentPage = Math.max(1, Number(uiState.mutasiPage || 1));

      // Auto-tarik 100 riwayat terbaru dari tab MUTASI MASUK jika belum terisi
      if (subTab === 'masuk' && (!Array.isArray(appData.riwayatMutasiMasuk) || appData.riwayatMutasiMasuk.length === 0) && !window.__fetchingMutasiMasuk) {
        window.__fetchingMutasiMasuk = true;
        const gasUrl = (appData?.config?.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
        if (gasUrl) {
          const sep = gasUrl.includes('?') ? '&' : '?';
          fetch(`${gasUrl}${sep}action=getMutasiMasuk`)
            .then(r => r.json())
            .then(res => {
              if (res && res.status === 'success' && Array.isArray(res.data)) {
                appData.riwayatMutasiMasuk = res.data;
                if (typeof saveLocalCache === 'function') saveLocalCache();
                if (typeof renderApp === 'function') renderApp();
              }
            })
            .catch(() => {})
            .finally(() => { window.__fetchingMutasiMasuk = false; });
        } else {
          window.__fetchingMutasiMasuk = false;
        }
      }

      // Ambil sumber data riwayat sesuai masing-masing tab (maksimal 100 mutasi terakhir)
      const getTabLogs = () => {
        const allLogs = Array.isArray(appData.riwayatMutasi) ? appData.riwayatMutasi : [];
        let filtered = [];
        if (subTab === 'masuk') {
          const fromSheet = Array.isArray(appData.riwayatMutasiMasuk) ? appData.riwayatMutasiMasuk : [];
          filtered = fromSheet.length > 0
            ? fromSheet
            : allLogs.filter(l => {
                const j = String(l.jenis || '').toUpperCase();
                return j.includes('MASUK') || j.includes('REAKTIVASI') || j.includes('DATANG');
              });
        } else if (subTab === 'lahir') {
          filtered = Array.isArray(appData.riwayatMutasiLahir) && appData.riwayatMutasiLahir.length > 0
            ? appData.riwayatMutasiLahir
            : allLogs.filter(l => String(l.jenis || '').toUpperCase().includes('LAHIR'));
        } else if (subTab === 'keluar') {
          filtered = Array.isArray(appData.pendudukPindah) && appData.pendudukPindah.length > 0
            ? appData.pendudukPindah
            : allLogs.filter(l => String(l.jenis || '').toUpperCase().includes('KELUAR') || String(l.jenis || '').toUpperCase().includes('PINDAH'));
        } else if (subTab === 'meninggal') {
          filtered = Array.isArray(appData.pendudukMeninggal) && appData.pendudukMeninggal.length > 0
            ? appData.pendudukMeninggal
            : allLogs.filter(l => String(l.jenis || '').toUpperCase().includes('KEMATIAN') || String(l.jenis || '').toUpperCase().includes('WAFAT'));
        }
        return filtered.slice(0, 100);
      };

      const tabLogs = getTabLogs();
      const totalItems = tabLogs.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
      const safePage = Math.min(currentPage, totalPages);
      const startIdx = (safePage - 1) * perPage;
      const pageItems = tabLogs.slice(startIdx, startIdx + perPage);

      const labelTabRiwayat = subTab === 'masuk'
        ? 'MUTASI MASUK'
        : (subTab === 'lahir' ? 'KELAHIRAN' : (subTab === 'keluar' ? 'MUTASI KELUAR' : 'KEMATIAN'));

      return `
        <div class="space-y-6">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <h1 class="text-xl font-extrabold text-slate-900">Modul Mutasi Kependudukan</h1>
            <p class="text-xs text-slate-500 mt-0.5">Pencatatan Pindah Masuk/Reaktivasi, Kelahiran, Pindah Keluar (per KK), dan Kematian yang tersinkron ke <strong>SIMDESA_ARSIP_RIWAYAT_MUTASI</strong> & <strong>${SHEET_DB_ACTIVE}</strong>.</p>
          </div>

          <!-- 4 Sub-Menu Mutasi -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button type="button" onclick="uiState.mutasiSubTab='masuk'; uiState.mutasiPage=1; renderApp(); syncMutasiMasukDariSheet(true);"
              class="p-3.5 rounded-2xl border text-left transition ${subTab === 'masuk' ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-person-walking-arrow-right mr-1"></i> 1. Pindah Masuk & Reaktivasi</div>
              <div class="text-[11px] opacity-80 mt-0.5">Cek NIK & aktifkan kembali</div>
            </button>
            <button type="button" onclick="uiState.mutasiSubTab='lahir'; uiState.mutasiPage=1; renderApp(); syncMutasiLahirDariSheet(true);"
              class="p-3.5 rounded-2xl border text-left transition ${subTab === 'lahir' ? 'bg-sky-600 text-white border-sky-600 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-baby mr-1"></i> 2. Kelahiran Baru</div>
              <div class="text-[11px] opacity-80 mt-0.5">Tarik KK orang tua otomatis</div>
            </button>
            <button type="button" onclick="uiState.mutasiSubTab='keluar'; uiState.mutasiPage=1; renderApp(); syncMutasiKeluarDariSheet(true);"
              class="p-3.5 rounded-2xl border text-left transition ${subTab === 'keluar' ? 'bg-amber-600 text-white border-amber-600 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-amber-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-truck-moving mr-1"></i> 3. Pindah Keluar</div>
              <div class="text-[11px] opacity-80 mt-0.5">Pilih anggota 1 KK ikut pindah</div>
            </button>
            <button type="button" onclick="uiState.mutasiSubTab='meninggal'; uiState.mutasiPage=1; renderApp(); syncMutasiKematianDariSheet(true);"
              class="p-3.5 rounded-2xl border text-left transition ${subTab === 'meninggal' ? 'bg-slate-800 text-white border-slate-800 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-book-skull mr-1"></i> 4. Kematian / Wafat</div>
              <div class="text-[11px] opacity-80 mt-0.5">Pindah ke Database Meninggal</div>
            </button>
          </div>

          <!-- Konten Sub-Menu Mutasi -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            ${subTab === 'masuk' ? renderMutasiMasukForm() : ''}
            ${subTab === 'lahir' ? renderMutasiLahirForm() : ''}
            ${subTab === 'keluar' ? renderMutasiKeluarForm() : ''}
            ${subTab === 'meninggal' ? renderMutasiMeninggalForm() : ''}
          </div>

          <!-- Riwayat Mutasi Sesuai Tab Aktif (Maks 100 Terakhir) -->
          <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div class="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 class="text-sm font-extrabold text-slate-800">Riwayat Tab ${labelTabRiwayat} (100 Mutasi Terakhir)</h2>
                <p class="text-[11px] text-slate-500">Menampilkan ${totalItems === 0 ? 0 : startIdx + 1} - ${Math.min(startIdx + perPage, totalItems)} dari ${totalItems} catatan terakhir.</p>
              </div>
              <div class="flex items-center gap-2 text-xs">
                ${subTab === 'lahir' ? `
                  <button type="button" onclick="syncMutasiLahirDariSheet(false)"
                    class="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 font-bold hover:bg-sky-600 hover:text-white transition">
                    <i class="fa-solid fa-rotate mr-1"></i> Sync LAHIR
                  </button>
                ` : subTab === 'masuk' ? `
                  <button type="button" onclick="syncMutasiMasukDariSheet()"
                    class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition inline-flex items-center gap-1.5">
                    <i class="fa-solid fa-rotate"></i> Sync Mutasi Masuk
                  </button>
                ` : subTab === 'keluar' ? `
                  <button type="button" onclick="syncMutasiKeluarDariSheet(false)"
                    class="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 font-bold hover:bg-amber-600 hover:text-white transition">
                    <i class="fa-solid fa-rotate mr-1"></i> Sync MUTASI KELUAR
                  </button>
                ` : subTab === 'meninggal' ? `
                  <button type="button" onclick="syncMutasiKematianDariSheet(false)"
                    class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-300 font-bold hover:bg-slate-800 hover:text-white transition">
                    <i class="fa-solid fa-rotate mr-1"></i> Sync KEMATIAN
                  </button>
                ` : ''}
                <span class="text-slate-500 font-semibold">Tampil:</span>
                <select onchange="uiState.mutasiPerPage = Number(this.value); uiState.mutasiPage = 1; renderApp();"
                  class="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-700">
                  <option value="25" ${perPage === 25 ? 'selected' : ''}>25 / Hal</option>
                  <option value="50" ${perPage === 50 ? 'selected' : ''}>50 / Hal</option>
                  <option value="100" ${perPage === 100 ? 'selected' : ''}>100 / Hal</option>
                </select>
              </div>
            </div>
            <div class="overflow-x-auto">
              ${subTab === 'masuk' ? `
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th class="p-3">Tanggal Masuk</th>
                      <th class="p-3">NIK & Nama</th>
                      <th class="p-3">Alamat Sekarang</th>
                      <th class="p-3">Alamat Asal</th>
                      <th class="p-3 text-center">Detail / Lampiran</th>
                      <th class="p-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pageItems.length === 0 ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada riwayat mutasi masuk.</td></tr>` : pageItems.map((l, i) => {
                      const tglMasuk = l['TANGGAL MASUK'] || l.tanggal || l['WAKTU INPUT MUTASI'] || '-';
                      const nik = l['NIK'] || l.nik || '-';
                      const nama = l['NAMA'] || l.nama || '-';
                      const dusun = l['DUSUN'] || l.dusun || '-';
                      const rtrw = l['RT/RW'] || l.rtrw || '-';
                      const alamatSekarang = `${dusun} (RT/RW ${rtrw})`;
                      const alamatAsalParts = [
                        l['DESA ASAL'] || l.desaAsal ? `Ds. ${l['DESA ASAL'] || l.desaAsal}` : '',
                        l['KECAMATAN ASAL'] || l.kecAsal ? `Kec. ${l['KECAMATAN ASAL'] || l.kecAsal}` : '',
                        l['KAB/KOTA ASAL'] || l.kabAsal || '',
                        l['PROVINSI ASAL'] || l.provAsal || ''
                      ].filter(Boolean);
                      const alamatAsal = alamatAsalParts.length > 0
                        ? alamatAsalParts.join(', ')
                        : (l['ALAMAT LENGKAP ASAL'] || l.keterangan || '-');
                      const petugas = l['NAMA PENDATA'] || l.petugas || '-';
                      const globalIdx = startIdx + i;
                      window.__mutasiMasukViewCache = window.__mutasiMasukViewCache || [];
                      window.__mutasiMasukViewCache[globalIdx] = l;
                      return `
                        <tr class="border-b border-slate-100 hover:bg-slate-50">
                          <td class="p-3 font-mono whitespace-nowrap">${escapeHtml(tglMasuk)}</td>
                          <td class="p-3">
                            <div class="font-bold text-slate-900">${escapeHtml(nama)}</div>
                            <div class="font-mono text-[11px] text-slate-500">${escapeHtml(nik)}</div>
                          </td>
                          <td class="p-3 text-slate-700">${escapeHtml(alamatSekarang)}</td>
                          <td class="p-3 text-slate-700">${escapeHtml(alamatAsal)}</td>
                          <td class="p-3 text-center">
                            <button type="button" onclick="openDetailMutasiMasukModal(${globalIdx})"
                              class="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-bold hover:bg-sky-600 hover:text-white transition">
                              <i class="fa-solid fa-eye mr-1"></i> Detail
                            </button>
                          </td>
                          <td class="p-3 text-slate-600">${escapeHtml(petugas)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              ` : subTab === 'lahir' ? `
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th class="p-3">Tanggal Dilaporkan</th>
                      <th class="p-3">Tanggal Lahir</th>
                      <th class="p-3">Nama Anak</th>
                      <th class="p-3">Nama Orang Tua</th>
                      <th class="p-3">Alamat</th>
                      <th class="p-3 text-center">Detail / Lampiran</th>
                      <th class="p-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pageItems.length === 0 ? `<tr><td colspan="7" class="p-8 text-center text-slate-400">Belum ada riwayat kelahiran pada tab LAHIR.</td></tr>` : pageItems.map((l, i) => {
                      const tglLapor = l['TANGGAL DILAPORKAN'] || l.tglDilaporkan || l['WAKTU INPUT MUTASI'] || l.tanggal || '-';
                      const tglLahir = l['TANGGAL LAHIR'] || l.tglLahir || '-';
                      const jkRaw = String(l['JENIS KELAMIN'] || l.jenisKelamin || '').trim().toUpperCase();
                      const jkLabel = jkRaw.startsWith('L') ? 'LAKI-LAKI' : (jkRaw.startsWith('P') ? 'PEREMPUAN' : (jkRaw || '-'));
                      const namaAnak = l['NAMA'] || l.nama || '-';
                      const nikAnak = l['NIK'] || l.nik || '';
                      const ayah = l['NAMA AYAH'] || l.namaAyah || '';
                      const ibu = l['NAMA IBU'] || l.namaIbu || '';
                      const ortu = [ayah ? `Ayah: ${ayah}` : '', ibu ? `Ibu: ${ibu}` : ''].filter(Boolean).join(' • ') || '-';
                      const dusun = l['DUSUN'] || l.dusun || '-';
                      const rtrw = l['RT/RW'] || l.rtrw || '-';
                      const petugas = l['NAMA PENDATA'] || l.petugas || '-';
                      const globalIdx = startIdx + i;
                      window.__mutasiLahirViewCache = window.__mutasiLahirViewCache || [];
                      window.__mutasiLahirViewCache[globalIdx] = l;
                      return `
                        <tr class="border-b border-slate-100 hover:bg-slate-50">
                          <td class="p-3 font-mono whitespace-nowrap">${escapeHtml(tglLapor)}</td>
                          <td class="p-3 whitespace-nowrap">
                            <div class="font-mono text-slate-800">${escapeHtml(tglLahir)}</div>
                            <div class="mt-0.5 text-[10px] font-bold ${jkLabel === 'LAKI-LAKI' ? 'text-sky-700' : (jkLabel === 'PEREMPUAN' ? 'text-rose-600' : 'text-slate-400')}">${escapeHtml(jkLabel)}</div>
                          </td>
                          <td class="p-3">
                            <div class="font-bold text-slate-900">${escapeHtml(namaAnak)}</div>
                            ${nikAnak ? `<div class="font-mono text-[11px] text-slate-500">${escapeHtml(nikAnak)}</div>` : ''}
                          </td>
                          <td class="p-3 text-slate-700">${escapeHtml(ortu)}</td>
                          <td class="p-3 text-slate-700">${escapeHtml(dusun)} (RT/RW ${escapeHtml(rtrw)})</td>
                          <td class="p-3 text-center">
                            <button type="button" onclick="openDetailMutasiLahirModal(${globalIdx})"
                              class="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-bold hover:bg-sky-600 hover:text-white transition">
                              <i class="fa-solid fa-eye mr-1"></i> Detail
                            </button>
                          </td>
                          <td class="p-3 text-slate-600">${escapeHtml(petugas)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              ` : subTab === 'keluar' ? `
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th class="p-3">Tanggal Pindah</th>
                      <th class="p-3">Nama & NIK</th>
                      <th class="p-3">Alamat</th>
                      <th class="p-3">Alamat Pindah</th>
                      <th class="p-3 text-center">Detail / Lampiran</th>
                      <th class="p-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pageItems.length === 0 ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada riwayat pindah keluar pada tab MUTASI KELUAR.</td></tr>` : pageItems.map((l, i) => {
                      const tglPindah = l['TANGGAL PINDAH'] || l.tanggal || l['WAKTU INPUT MUTASI'] || '-';
                      const nik = l['NIK'] || l.nik || '-';
                      const nama = l['NAMA'] || l.nama || '-';
                      const dusun = l['DUSUN'] || l.dusun || '-';
                      const rtrw = l['RT/RW'] || l.rtrw || '-';
                      const alamatAsal = `${dusun} (RT/RW ${rtrw})`;

                      const tujuanParts = [
                        l['TUJUAN DUSUN'] ? `Dsn. ${l['TUJUAN DUSUN']}` : '',
                        l['TUJUAN RT/RW'] ? `RT/RW ${l['TUJUAN RT/RW']}` : '',
                        l['TUJUAN DESA'] ? `Ds. ${l['TUJUAN DESA']}` : '',
                        l['TUJUAN KECAMATAN'] ? `Kec. ${l['TUJUAN KECAMATAN']}` : '',
                        l['TUJUAN KABUPATEN'] || '',
                        l['TUJUAN PROVINSI'] || ''
                      ].filter(Boolean);
                      const alamatPindah = tujuanParts.length > 0
                        ? tujuanParts.join(', ')
                        : (l['KETERANGAN PINDAH'] || l.keterangan || '-');

                      const jenisTujuan = l['JENIS TUJUAN PINDAH'] || '';
                      const petugas = l['PENDATA MUTASI'] || l.petugas || '-';
                      const globalIdx = startIdx + i;
                      window.__mutasiKeluarViewCache = window.__mutasiKeluarViewCache || [];
                      window.__mutasiKeluarViewCache[globalIdx] = l;
                      return `
                        <tr class="border-b border-slate-100 hover:bg-slate-50">
                          <td class="p-3 font-mono whitespace-nowrap">${escapeHtml(tglPindah)}</td>
                          <td class="p-3">
                            <div class="font-bold text-slate-900">${escapeHtml(nama)}</div>
                            <div class="font-mono text-[11px] text-slate-500">${escapeHtml(nik)}</div>
                          </td>
                          <td class="p-3 text-slate-700">${escapeHtml(alamatAsal)}</td>
                          <td class="p-3 text-slate-700">
                            ${jenisTujuan ? `<span class="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold mb-0.5">${escapeHtml(jenisTujuan)}</span><br/>` : ''}
                            <span>${escapeHtml(alamatPindah)}</span>
                          </td>
                          <td class="p-3 text-center">
                            <button type="button" onclick="openDetailMutasiKeluarModal(${globalIdx})"
                              class="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold hover:bg-amber-600 hover:text-white transition">
                              <i class="fa-solid fa-eye mr-1"></i> Detail
                            </button>
                          </td>
                          <td class="p-3 text-slate-600">${escapeHtml(petugas)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              ` : subTab === 'meninggal' ? `
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th class="p-3">Tanggal Pelaporan</th>
                      <th class="p-3">Tanggal Kematian</th>
                      <th class="p-3">Nama Almarhum</th>
                      <th class="p-3">Alamat (Dusun & RT/RW)</th>
                      <th class="p-3 text-center">Detail / Lampiran</th>
                      <th class="p-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pageItems.length === 0 ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada riwayat kematian pada tab KEMATIAN.</td></tr>` : pageItems.map((l, i) => {
                      const tglLapor = l['TANGGAL PELAPORAN'] || l.tanggalPelaporan || l['WAKTU INPUT MUTASI'] || '-';
                      const tglMati = l['TANGGAL MENINGGAL'] || l.tanggal || '-';
                      const nik = l['NIK'] || l.nik || '-';
                      const nama = l['NAMA'] || l.nama || '-';
                      const dusun = l['DUSUN'] || l.dusun || '-';
                      const rtrw = l['RT/RW'] || l.rtrw || '-';
                      const alamat = `${dusun} (RT/RW ${rtrw})`;
                      const petugas = l['PENDATA MUTASI'] || l.petugas || '-';
                      const globalIdx = startIdx + i;
                      window.__mutasiKematianViewCache = window.__mutasiKematianViewCache || [];
                      window.__mutasiKematianViewCache[globalIdx] = l;
                      return `
                        <tr class="border-b border-slate-100 hover:bg-slate-50">
                          <td class="p-3 font-mono whitespace-nowrap">${escapeHtml(tglLapor)}</td>
                          <td class="p-3 font-mono whitespace-nowrap">${escapeHtml(tglMati)}</td>
                          <td class="p-3">
                            <div class="font-bold text-slate-900">${escapeHtml(nama)}</div>
                            <div class="font-mono text-[11px] text-slate-500">${escapeHtml(nik)}</div>
                          </td>
                          <td class="p-3 text-slate-700">${escapeHtml(alamat)}</td>
                          <td class="p-3 text-center">
                            <button type="button" onclick="openDetailMutasiKematianModal(${globalIdx})"
                              class="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-bold hover:bg-slate-800 hover:text-white transition">
                              <i class="fa-solid fa-eye mr-1"></i> Detail
                            </button>
                          </td>
                          <td class="p-3 text-slate-600">${escapeHtml(petugas)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              ` : `
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th class="p-3">Tanggal Mutasi</th>
                      <th class="p-3">Jenis Mutasi</th>
                      <th class="p-3">NIK & Nama Warga</th>
                      <th class="p-3">Wilayah</th>
                      <th class="p-3">Keterangan / Tujuan / Penyebab</th>
                      <th class="p-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pageItems.length === 0 ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada riwayat mutasi pada tab ini.</td></tr>` : pageItems.map(l => `
                      <tr class="border-b border-slate-100 hover:bg-slate-50">
                        <td class="p-3 font-mono">${escapeHtml(l.tanggal || l['TANGGAL PINDAH'] || l['TANGGAL MENINGGAL'] || '-')}</td>
                        <td class="p-3"><span class="px-2 py-0.5 rounded-md font-bold bg-emerald-50 text-emerald-700">${escapeHtml(l.jenis || labelTabRiwayat)}</span></td>
                        <td class="p-3 font-bold text-slate-800">${escapeHtml(l.nama || l['NAMA'] || '-')}<div class="font-mono text-[11px] font-normal text-slate-500">${escapeHtml(l.nik || l['NIK'] || '-')}</div></td>
                        <td class="p-3">${escapeHtml(l.dusun || l['DUSUN'] || '-')} (${escapeHtml(l.rtrw || l['RT/RW'] || '-')})</td>
                        <td class="p-3 text-slate-600">${escapeHtml(l.keterangan || l['KETERANGAN PINDAH'] || l['SEBAB MENINGGAL'] || '-')}</td>
                        <td class="p-3 text-slate-500">${escapeHtml(l.petugas || l['PENDATA MUTASI'] || '-')}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              `}
            </div>
            <div class="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div>Halaman <strong>${safePage}</strong> / <strong>${totalPages}</strong></div>
              <div class="flex items-center gap-1.5">
                <button type="button" ${safePage <= 1 ? 'disabled' : ''} onclick="uiState.mutasiPage=${safePage - 1}; renderApp();"
                  class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold disabled:opacity-40 hover:bg-slate-100">Prev</button>
                <button type="button" ${safePage >= totalPages ? 'disabled' : ''} onclick="uiState.mutasiPage=${safePage + 1}; renderApp();"
                  class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold disabled:opacity-40 hover:bg-slate-100">Next</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function syncMutasiMasukDariSheet(silent = false) {
      const gasUrl = (appData?.config?.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
      if (!gasUrl) {
        if (!silent && typeof showToast === 'function') showToast('URL Google Apps Script belum dikonfigurasi.', 'error');
        return;
      }
      if (!silent && typeof showToast === 'function') showToast('Menarik 100 riwayat terbaru dari tab MUTASI MASUK...', 'info');
      const sep = gasUrl.includes('?') ? '&' : '?';
      fetch(`${gasUrl}${sep}action=getMutasiMasuk`)
        .then(r => r.json())
        .then(res => {
          if (res && res.status === 'success' && Array.isArray(res.data)) {
            appData.riwayatMutasiMasuk = res.data;
            if (typeof saveLocalCache === 'function') saveLocalCache();
            if (typeof renderApp === 'function') renderApp();
            if (!silent && typeof showToast === 'function') showToast(`Berhasil menarik ${res.data.length} data dari tab MUTASI MASUK!`, 'success');
          } else {
            if (!silent && typeof showToast === 'function') showToast(res?.message || 'Gagal menarik data MUTASI MASUK.', 'error');
          }
        })
        .catch(() => {
          if (!silent && typeof showToast === 'function') showToast('Gagal terhubung ke server Apps Script.', 'error');
        });
    }

    function openDetailMutasiMasukModal(cacheIdx) {
      const r = (window.__mutasiMasukViewCache || [])[cacheIdx];
      if (!r) return;
      const nik = r['NIK'] || r.nik || '';
      const wargaAktif = nik ? (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(nik)) : null;
      const gabung = { ...(wargaAktif || {}), ...r };

      const fotoIndividu = resolveDriveImageUrl(getIndividuPhotoRaw(gabung), 'user');
      const kolomLanjutanMasuk = [
        { label: '52. WAKTU INPUT MUTASI (AZ)', val: gabung['WAKTU INPUT MUTASI'] || gabung.waktuInput || gabung.tanggal || '-' },
        { label: '53. DESA ASAL (BA)', val: gabung['DESA ASAL'] || gabung.desaAsal || '-' },
        { label: '54. KECAMATAN ASAL (BB)', val: gabung['KECAMATAN ASAL'] || gabung.kecAsal || '-' },
        { label: '55. KAB/KOTA ASAL (BC)', val: gabung['KAB/KOTA ASAL'] || gabung.kabAsal || '-' },
        { label: '56. PROVINSI ASAL (BD)', val: gabung['PROVINSI ASAL'] || gabung.provAsal || '-' }
      ];

      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Detail Mutasi Masuk: ${escapeHtml(gabung['NAMA'] || gabung.nama || '-')}</h3>
            <p class="text-xs text-slate-500">NIK: ${escapeHtml(nik || '-')} • No. KK: ${escapeHtml(gabung['KK'] || '-')}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto space-y-5 max-h-[80vh]">
          <div class="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <img src="${escapeHtml(fotoIndividu)}" alt="Foto"
              onclick="if(typeof openFotoFullscreen==='function') openFotoFullscreen('${escapeHtml(fotoIndividu)}', 'Foto Individu - ${escapeHtml(gabung['NAMA'] || gabung.nama || '')}')"
              class="w-16 h-16 rounded-2xl object-cover border border-slate-300 bg-white cursor-pointer hover:opacity-90 transition" title="Klik untuk layar penuh" />
            <div class="text-xs space-y-1">
              <div class="font-bold text-slate-800">${escapeHtml(gabung['NAMA'] || gabung.nama || '-')}</div>
              <div class="text-slate-600">Alamat Sekarang: <strong>${escapeHtml(gabung['DUSUN'] || gabung.dusun || '-')} (RT/RW ${escapeHtml(gabung['RT/RW'] || gabung.rtrw || '-')})</strong></div>
              <div class="text-emerald-700 font-semibold">Petugas: ${escapeHtml(gabung['NAMA PENDATA'] || gabung.petugas || '-')}</div>
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-emerald-700 mb-2">Kolom Lanjutan Tab MUTASI MASUK (AZ – BD)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${kolomLanjutanMasuk.map(k => `
                <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div class="text-[10px] font-bold text-emerald-700">${escapeHtml(k.label)}</div>
                  <div class="text-xs font-bold text-slate-900 mt-0.5">${escapeHtml(k.val)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Data Lengkap 55 Kolom Individu</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${KOLOM_55_PENDUDUK.slice(0, 51).map((col, idx) => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[10px] font-bold text-slate-400">${idx + 1}. ${escapeHtml(col)}</div>
                  <div class="text-xs font-semibold text-slate-800 break-words mt-0.5">${escapeHtml(gabung[col] || '-')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    function renderMutasiMasukForm() {
      const dusunOptions = [...new Set((appData.wilayah || []).map(w => w.dusun))];
      const rtrwOptions = [...new Set((appData.wilayah || []).flatMap(w => w.rtList))];
      const today = new Date().toISOString().slice(0, 10);
      const dm = window.__draftMutasiMasuk = window.__draftMutasiMasuk || {};

      return `
        <div class="space-y-4">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">1. Pindah Masuk & Reaktivasi NIK Lama</h3>
            <p class="text-xs text-slate-500">Masukkan 16 digit NIK lalu klik <strong>Cek NIK di Database</strong>. Jika warga pernah pindah (<strong>MUTASI KELUAR</strong>), data otomatis terisi. Jika belum terdaftar, silakan isi manual langsung di bawah atau buka form 55 kolom.</p>
          </div>

          <div class="flex flex-col sm:flex-row gap-2 max-w-2xl">
            <input id="cekNikMutasiMasuk" type="text" maxlength="16" placeholder="Masukkan 16 digit NIK pendatang..."
              value="${escapeHtml(dm.cekNik || '')}"
              oninput="window.__draftMutasiMasuk.cekNik=this.value; const el=document.getElementById('masukNik'); if(el){ el.value=this.value.replace(/\\D/g,''); window.__draftMutasiMasuk.nik=el.value; }"
              class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono" />
            <button type="button" onclick="cekNikPindahMasuk()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shrink-0">
              <i class="fa-solid fa-magnifying-glass mr-1"></i> Cek NIK di Database
            </button>
          </div>

          <div id="statusCekMutasiMasuk"></div>

          <form id="formMutasiMasukUtama" onsubmit="submitMutasiMasukUnified(event)" class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <input type="hidden" id="masukMode" value="${escapeHtml(dm.mode || 'baru')}" />

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">NIK (16 Digit) *</label>
                <input id="masukNik" type="text" maxlength="16" required placeholder="16 digit NIK"
                  value="${escapeHtml(dm.nik || '')}"
                  oninput="window.__draftMutasiMasuk.nik=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">No. KK Tujuan *</label>
                <input id="masukKk" type="text" maxlength="16" required placeholder="16 digit No. KK"
                  value="${escapeHtml(dm.kk || '')}"
                  oninput="window.__draftMutasiMasuk.kk=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                <input id="masukNama" type="text" required placeholder="Nama lengkap warga"
                  value="${escapeHtml(dm.nama || '')}"
                  oninput="window.__draftMutasiMasuk.nama=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-semibold bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Masuk *</label>
                <input id="reaktTgl" type="date" required value="${escapeHtml(dm.tgl || today)}"
                  oninput="window.__draftMutasiMasuk.tgl=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Dusun Tujuan *</label>
                <select id="reaktDusun" required onchange="window.__draftMutasiMasuk.dusun=this.value" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  ${dusunOptions.map(d => `<option value="${escapeHtml(d)}" ${dm.dusun === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">RT/RW Tujuan *</label>
                <select id="reaktRtRw" required onchange="window.__draftMutasiMasuk.rtrw=this.value" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}" ${dm.rtrw === rt ? 'selected' : ''}>${escapeHtml(rt)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="pt-3 border-t border-slate-200">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 mb-2">Daerah Asal Pendatang (Kolom BA – BD)</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Desa Asal *</label>
                  <input id="reaktDesaAsal" type="text" required placeholder="Nama Desa/Kelurahan Asal"
                    value="${escapeHtml(dm.desaAsal || '')}"
                    oninput="window.__draftMutasiMasuk.desaAsal=this.value"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Kecamatan Asal *</label>
                  <input id="reaktKecAsal" type="text" required placeholder="Nama Kecamatan Asal"
                    value="${escapeHtml(dm.kecAsal || '')}"
                    oninput="window.__draftMutasiMasuk.kecAsal=this.value"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Kab/Kota Asal *</label>
                  <input id="reaktKabAsal" type="text" required placeholder="Nama Kab/Kota Asal"
                    value="${escapeHtml(dm.kabAsal || '')}"
                    oninput="window.__draftMutasiMasuk.kabAsal=this.value"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Provinsi Asal *</label>
                  <input id="reaktProvAsal" type="text" required placeholder="Nama Provinsi Asal"
                    value="${escapeHtml(dm.provAsal || '')}"
                    oninput="window.__draftMutasiMasuk.provAsal=this.value"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button id="btnSubmitReaktivasi" type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                <i class="fa-solid fa-floppy-disk mr-1"></i> Simpan Pindah Masuk / Reaktivasi
              </button>
              <button type="button" onclick="bukaForm55DariMutasiMasuk()"
                class="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700">
                <i class="fa-solid fa-list-check mr-1"></i> Buka Form Pendatang 55 Kolom
              </button>
            </div>
          </form>
        </div>
      `;
    }

    function bukaForm55DariMutasiMasuk() {
      const nik = (document.getElementById('masukNik')?.value || document.getElementById('cekNikMutasiMasuk')?.value || '').trim();
      const kk = (document.getElementById('masukKk')?.value || '').trim();
      const nama = (document.getElementById('masukNama')?.value || '').trim().toUpperCase();
      const tgl = document.getElementById('reaktTgl')?.value || new Date().toISOString().slice(0, 10);
      const dusun = document.getElementById('reaktDusun')?.value || '';
      const rtrw = document.getElementById('reaktRtRw')?.value || '';
      const desaAsal = (document.getElementById('reaktDesaAsal')?.value || '').trim();
      const kecAsal = (document.getElementById('reaktKecAsal')?.value || '').trim();
      const kabAsal = (document.getElementById('reaktKabAsal')?.value || '').trim();
      const provAsal = (document.getElementById('reaktProvAsal')?.value || '').trim();

      const rekapAsal = [
        desaAsal ? `Desa ${desaAsal}` : '',
        kecAsal ? `Kec. ${kecAsal}` : '',
        kabAsal,
        provAsal
      ].filter(Boolean).join(', ');

      // Simpan penanda agar Form 55 Kolom (Individu / Mode 1 KK) tetap sinkron & kembali ke Mutasi Masuk setelah simpan
      window.__pendingMutasiMasuk = {
        tgl,
        dusun,
        rtrw,
        desaAsal,
        kecAsal,
        kabAsal,
        provAsal,
        rekapAsal
      };

      // Tarik otomatis 8 kolom aset rumah, sanitasi, listrik, foto rumah & GPS jika KK sudah ada di database
      const sharedHouseFromKk = {};
      if (kk && kk.length === 16 && Array.isArray(appData?.pendudukAktif)) {
        const members = appData.pendudukAktif.filter(r => String(r['KK'] || '').trim() === kk);
        if (members.length > 0) {
          const ref = members.find(m => String(m['SHDK'] || '').toUpperCase() === 'KEPALA KELUARGA') || members[0];
          const cols = [
            'STATUS KEPEMILIKAN RUMAH', 'FOTO RUMAH', 'SUMBER AIR BERSIH',
            'KEPEMILIKAN JAMBAN', 'DAYA LISTRIK', 'STATUS LISTRIK',
            'KOORDINAT_GPS', 'AKURASI_GPS_METER'
          ];
          cols.forEach(c => {
            const val = ref[c] || (members.find(m => m[c] && String(m[c]).trim() !== '') || {})[c] || '';
            if (val) sharedHouseFromKk[c] = val;
          });
        }
      }

      prepareNewInputPenduduk({
        'NIK': nik,
        'KK': kk,
        'NAMA': nama,
        'DUSUN': dusun,
        'RT/RW': rtrw,
        ...sharedHouseFromKk,
        'DESA ASAL': desaAsal,
        'KECAMATAN ASAL': kecAsal,
        'KAB/KOTA ASAL': kabAsal,
        'PROVINSI ASAL': provAsal,
        'ALAMAT LENGKAP ASAL': rekapAsal,
        'ASAL PENDUDUK': 'Penduduk Pendatang',
        'ASAL_PENDUDUK': 'Penduduk Pendatang',
        'STATUS PENDUDUK': 'Aktif',
        'STATUS_PENDUDUK': 'Aktif',
        'STATUS KEPENDUDUKAN': 'Penduduk Pendatang',
        'TANGGAL MASUK': tgl
      });
    }

    function cekNikPindahMasuk() {
      const nik = (document.getElementById('cekNikMutasiMasuk')?.value || '').replace(/\D/g, '').trim();
      const box = document.getElementById('statusCekMutasiMasuk');
      const modeEl = document.getElementById('masukMode');
      const nikEl = document.getElementById('masukNik');
      const kkEl = document.getElementById('masukKk');
      const namaEl = document.getElementById('masukNama');
      const dusunEl = document.getElementById('reaktDusun');
      const rtrwEl = document.getElementById('reaktRtRw');
      const btn = document.getElementById('btnSubmitReaktivasi');

      if (nik.length !== 16) {
        showToast('Masukkan 16 digit NIK yang valid.', 'warning');
        return;
      }
      if (nikEl) nikEl.value = nik;

      const inAktif = appData.pendudukAktif.find(r => String(r['NIK']) === nik);
      if (inAktif) {
        if (modeEl) modeEl.value = 'aktif';
        if (box) {
          box.innerHTML = `<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900"><i class="fa-solid fa-triangle-exclamation mr-1"></i> NIK <strong>${escapeHtml(nik)}</strong> atas nama <strong>${escapeHtml(inAktif['NAMA'])}</strong> sudah berstatus <strong>AKTIF</strong> di Dusun ${escapeHtml(inAktif['DUSUN'])} RT/RW ${escapeHtml(inAktif['RT/RW'])}.</div>`;
        }
        return;
      }

      const inPindah = appData.pendudukPindah.find(r => String(r['NIK']) === nik);
      if (inPindah) {
        if (modeEl) modeEl.value = 'reaktivasi';
        if (kkEl) kkEl.value = inPindah['KK'] || '';
        if (namaEl) namaEl.value = inPindah['NAMA'] || '';
        if (dusunEl && inPindah['DUSUN']) dusunEl.value = inPindah['DUSUN'];
        if (rtrwEl && inPindah['RT/RW']) rtrwEl.value = inPindah['RT/RW'];
        if (btn) btn.innerHTML = `<i class="fa-solid fa-rotate-left mr-1"></i> Reaktivasi Kembali ke ${SHEET_DB_ACTIVE}`;
        if (box) {
          box.innerHTML = `<div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"><i class="fa-solid fa-circle-check mr-1"></i> Ditemukan di Database Pindah (<strong>MUTASI KELUAR</strong>): <strong>${escapeHtml(inPindah['NAMA'])}</strong>. Data otomatis diisi — silakan lengkapi Daerah Asal lalu simpan.</div>`;
        }
        showToast(`Data reaktivasi ${inPindah['NAMA']} otomatis diisi!`, 'success');
      } else {
        if (modeEl) modeEl.value = 'baru';
        if (btn) btn.innerHTML = `<i class="fa-solid fa-floppy-disk mr-1"></i> Simpan Pendatang Baru ke ${SHEET_DB_ACTIVE}`;
        if (box) {
          box.innerHTML = `<div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900"><i class="fa-solid fa-circle-info mr-1"></i> NIK <strong>${escapeHtml(nik)}</strong> belum ada di database desa. Silakan isi seluruh kolom secara manual di bawah, atau klik <strong>Buka Form Pendatang 55 Kolom</strong>.</div>`;
        }
      }
    }

    async function submitMutasiMasukUnified(e) {
      e.preventDefault();
      const mode = document.getElementById('masukMode')?.value || 'baru';
      const nik = (document.getElementById('masukNik')?.value || '').replace(/\D/g, '').trim();
      if (nik.length !== 16) {
        showToast('NIK harus terdiri dari 16 digit angka.', 'warning');
        return;
      }
      if (mode === 'aktif') {
        showToast('NIK ini sudah berstatus AKTIF di database desa.', 'warning');
        return;
      }
      if (mode === 'reaktivasi' && appData.pendudukPindah.some(r => String(r['NIK']) === nik)) {
        return submitReaktivasiWarga(e, nik);
      }

      const btn = document.getElementById('btnSubmitReaktivasi');
      if (btn && btn.disabled) return;
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...';
      }

      try {
        const kk = (document.getElementById('masukKk')?.value || '').replace(/\D/g, '').trim();
        const nama = (document.getElementById('masukNama')?.value || '').trim().toUpperCase();
        const tglMasuk = document.getElementById('reaktTgl').value;
        const dusunTuj = document.getElementById('reaktDusun').value;
        const rtrwTuj = document.getElementById('reaktRtRw').value;
        const desaAsal = document.getElementById('reaktDesaAsal').value.trim();
        const kecAsal = document.getElementById('reaktKecAsal').value.trim();
        const kabAsal = document.getElementById('reaktKabAsal').value.trim();
        const provAsal = document.getElementById('reaktProvAsal').value.trim();

        const rekapAsal = [
          desaAsal ? `Desa ${desaAsal}` : '',
          kecAsal ? `Kec. ${kecAsal}` : '',
          kabAsal,
          provAsal
        ].filter(Boolean).join(', ');

        const wargaBaru = normalizePendudukRow({
          'NIK': nik,
          'KK': kk,
          'NAMA': nama,
          'DUSUN': dusunTuj,
          'RT/RW': rtrwTuj,
          'TANGGAL MASUK': tglMasuk,
          'TANGGAL KEDATANGAN': tglMasuk,
          'ASAL PENDUDUK': 'Penduduk Pendatang',
          'ASAL_PENDUDUK': 'Penduduk Pendatang',
          'STATUS PENDUDUK': 'Aktif',
          'STATUS_PENDUDUK': 'Aktif',
          'DESA ASAL': desaAsal,
          'KECAMATAN ASAL': kecAsal,
          'KAB/KOTA ASAL': kabAsal,
          'PROVINSI ASAL': provAsal,
          'ALAMAT LENGKAP ASAL': rekapAsal,
          'KETERANGAN': rekapAsal,
          'CATATAN': rekapAsal,
          'NAMA PENDATA': currentUser.nama,
          'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10)
        }, appData.pendudukAktif.length + 1);

        appData.pendudukAktif.push(wargaBaru);
        appData.riwayatMutasi.unshift({
          id: 'MUT-' + Date.now(),
          tanggal: tglMasuk,
          jenis: 'PINDAH MASUK (PENDATANG BARU)',
          nik,
          nama,
          dusun: dusunTuj,
          rtrw: rtrwTuj,
          desaAsal,
          kecAsal,
          kabAsal,
          provAsal,
          keterangan: `Asal: ${rekapAsal}`,
          petugas: currentUser.nama
        });

        renderApp();

        const res = await sendToGasBackend({
          action: 'prosesMutasiWeb',
          jenisMutasi: 'MUTASI MASUK',
          pendata: currentUser.nama,
          asal: { desa: desaAsal, kec: kecAsal, kab: kabAsal, prov: provAsal },
          records: [wargaBaru]
        }, true);
        await syncAppStateTabs({ APP_RIWAYAT_MUTASI: appData.riwayatMutasi });

        if (res && res.status === 'success') {
          window.__draftMutasiMasuk = {};
          showToast(`Pendatang baru ${nama} berhasil disimpan ke ${SHEET_DB_ACTIVE} & tab MUTASI MASUK!`, 'success');
        } else {
          showToast(`Tersimpan lokal, namun gagal sinkron ke server: ${res?.message || 'Cek koneksi'}`, 'warning');
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    async function submitReaktivasiWarga(e, nik) {
      e.preventDefault();
      const btn = document.getElementById('btnSubmitReaktivasi');
      if (btn && btn.disabled) return;
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses...';
      }

      try {
        const idx = appData.pendudukPindah.findIndex(r => String(r['NIK']) === String(nik));
        if (idx === -1) return;

        const tglMasuk = document.getElementById('reaktTgl').value;
        const dusunTuj = document.getElementById('reaktDusun').value;
        const rtrwTuj = document.getElementById('reaktRtRw').value;
        const desaAsal = document.getElementById('reaktDesaAsal').value.trim();
        const kecAsal = document.getElementById('reaktKecAsal').value.trim();
        const kabAsal = document.getElementById('reaktKabAsal').value.trim();
        const provAsal = document.getElementById('reaktProvAsal').value.trim();

        const rekapAsal = [
          desaAsal ? `Desa ${desaAsal}` : '',
          kecAsal ? `Kec. ${kecAsal}` : '',
          kabAsal,
          provAsal
        ].filter(Boolean).join(', ');

        const warga = appData.pendudukPindah.splice(idx, 1)[0];
        warga['ASAL PENDUDUK'] = 'Penduduk Pendatang';
        warga['ASAL_PENDUDUK'] = 'Penduduk Pendatang';
        warga['STATUS PENDUDUK'] = 'Aktif';
        warga['STATUS_PENDUDUK'] = 'Aktif';
        warga['TANGGAL MASUK'] = tglMasuk;
        warga['TANGGAL KEDATANGAN'] = tglMasuk;
        warga['DUSUN'] = dusunTuj;
        warga['RT/RW'] = rtrwTuj;
        warga['DESA ASAL'] = desaAsal;
        warga['KECAMATAN ASAL'] = kecAsal;
        warga['KAB/KOTA ASAL'] = kabAsal;
        warga['PROVINSI ASAL'] = provAsal;
        warga['ALAMAT LENGKAP ASAL'] = rekapAsal;
        warga['KETERANGAN'] = rekapAsal;
        warga['CATATAN'] = rekapAsal;
        warga['NAMA PENDATA'] = currentUser.nama;
        warga['TANGGAL PENDATAAN'] = new Date().toISOString().slice(0, 10);

        const normalizedWarga = normalizePendudukRow(warga, appData.pendudukAktif.length + 1);
        appData.pendudukAktif.push(normalizedWarga);

        // Cegah duplikasi di riwayat mutasi (NIK + Tanggal Masuk + Jenis sama)
        const sudahAda = (appData.riwayatMutasi || []).some(l =>
          String(l.nik) === String(warga['NIK']) &&
          String(l.tanggal) === String(tglMasuk) &&
          String(l.jenis || '').toUpperCase().includes('MASUK')
        );
        if (!sudahAda) {
          appData.riwayatMutasi.unshift({
            id: 'MUT-' + Date.now(),
            tanggal: tglMasuk,
            jenis: 'PINDAH MASUK (REAKTIVASI)',
            nik: warga['NIK'],
            nama: warga['NAMA'],
            dusun: dusunTuj,
            rtrw: rtrwTuj,
            desaAsal,
            kecAsal,
            kabAsal,
            provAsal,
            keterangan: `Asal: ${rekapAsal}`,
            petugas: currentUser.nama
          });
        }

        renderApp();

        // Simpan ke PENDATAAN 2023 + catat ke tab MUTASI MASUK & APP_RIWAYAT_MUTASI
        const res = await sendToGasBackend({
          action: 'prosesMutasiWeb',
          jenisMutasi: 'MUTASI MASUK',
          pendata: currentUser.nama,
          asal: {
            desa: desaAsal,
            kec: kecAsal,
            kab: kabAsal,
            prov: provAsal
          },
          records: [normalizedWarga]
        }, true);
        await syncAppStateTabs({ APP_RIWAYAT_MUTASI: appData.riwayatMutasi });

        if (res && res.status === 'success') {
          window.__draftMutasiMasuk = {};
          showToast(`Warga ${warga['NAMA']} berhasil direaktivasi ke ${SHEET_DB_ACTIVE} & tab MUTASI MASUK!`, 'success');
        } else {
          showToast(`Tersimpan lokal, namun gagal sinkron ke server: ${res?.message || 'Cek koneksi'}`, 'warning');
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    }

	function renderMutasiLahirForm() {
      const dusunOptions = [...new Set((appData.wilayah || []).map(w => w.dusun))];
      const rtrwOptions = [...new Set((appData.wilayah || []).flatMap(w => w.rtList))];
      const today = new Date().toISOString().slice(0, 10);
      const dl = window.__draftMutasiLahir = window.__draftMutasiLahir || {};
      const anggotaKk = Array.isArray(window.__lahirAnggotaKkCache) ? window.__lahirAnggotaKkCache : [];

      return `
        <div class="space-y-4">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">2. Pencatatan Kelahiran Baru</h3>
            <p class="text-xs text-slate-500">Masukkan 16 digit Nomor KK Orang Tua untuk menarik otomatis Dusun, RT/RW, Nama Ayah, Nama Ibu, dan 8 kolom sinkron 1 KK.</p>
          </div>

          <!-- Baris Pencarian KK + Dusun & RT/RW -->
          <div class="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-2xl bg-sky-50/70 border border-sky-200">
            <div class="md:col-span-6">
              <label class="block text-[11px] font-bold text-sky-900 mb-1">No. KK Orang Tua (16 Digit)</label>
              <div class="flex gap-2">
                <input id="cariKkKelahiran" type="text" maxlength="16" placeholder="Masukkan 16 digit No. KK..."
                  value="${escapeHtml(dl.kk || '')}"
                  oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 16); window.__draftMutasiLahir.kk = this.value;"
                  class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white" />
                <button type="button" onclick="tarikDataKkKelahiran()"
                  class="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 whitespace-nowrap">
                  <i class="fa-solid fa-magnifying-glass mr-1"></i> Tarik KK
                </button>
              </div>
            </div>
            <div class="md:col-span-3">
              <label class="block text-[11px] font-bold text-sky-900 mb-1">Dusun *</label>
              <select id="lahirDusun" onchange="window.__draftMutasiLahir.dusun=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">-- Pilih Dusun --</option>
                ${dusunOptions.map(d => `<option value="${escapeHtml(d)}" ${String(dl.dusun || '').trim().toUpperCase() === String(d).trim().toUpperCase() ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
              </select>
            </div>
            <div class="md:col-span-3">
              <label class="block text-[11px] font-bold text-sky-900 mb-1">RT/RW *</label>
              <select id="lahirRtRw" onchange="window.__draftMutasiLahir.rtrw=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">-- Pilih RT/RW --</option>
                ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}" ${String(dl.rtrw || '').trim().toUpperCase() === String(rt).trim().toUpperCase() ? 'selected' : ''}>${escapeHtml(rt)}</option>`).join('')}
              </select>
            </div>
            <div id="infoKkKelahiranBox" class="md:col-span-12 hidden text-[11px] font-semibold text-emerald-700"></div>
          </div>

          <!-- Form Data Bayi & Orang Tua -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Nama Anak / Bayi *</label>
              <input id="lahirNamaAnak" type="text" placeholder="Nama lengkap bayi"
                value="${escapeHtml(dl.namaAnak || '')}"
                oninput="window.__draftMutasiLahir.namaAnak=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-bold bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Tempat Lahir *</label>
              <input id="lahirTempatLahir" type="text" placeholder="Contoh: KEDIRI"
                value="${escapeHtml(dl.tempatLahir || '')}"
                oninput="window.__draftMutasiLahir.tempatLahir=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Jenis Kelamin *</label>
              <select id="lahirJenisKelamin" onchange="window.__draftMutasiLahir.jenisKelamin=this.value" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">-- Pilih --</option>
                <option value="LAKI-LAKI" ${dl.jenisKelamin === 'LAKI-LAKI' ? 'selected' : ''}>LAKI-LAKI</option>
                <option value="PEREMPUAN" ${dl.jenisKelamin === 'PEREMPUAN' ? 'selected' : ''}>PEREMPUAN</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Lahir *</label>
              <input id="lahirTanggalLahir" type="date" value="${escapeHtml(dl.tglLahir || today)}"
                oninput="window.__draftMutasiLahir.tglLahir=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Pelaporan *</label>
              <input id="lahirTanggalLapor" type="date" value="${escapeHtml(dl.tglLapor || today)}"
                oninput="window.__draftMutasiLahir.tglLapor=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">NIK Bayi (Opsional / Jika Ada)</label>
              <input id="lahirNikBayi" type="text" maxlength="16" placeholder="16 digit NIK jika sudah terbit"
                value="${escapeHtml(dl.nikBayi || '')}"
                oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 16); window.__draftMutasiLahir.nikBayi = this.value;"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white" />
            </div>
            <div class="sm:col-span-1 lg:col-span-1">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Nama Ayah (Pilih KK / Ketik Manual)</label>
              <input id="lahirNamaAyah" type="text" list="listAyahKelahiran" placeholder="Pilih dari KK atau ketik manual"
                value="${escapeHtml(dl.namaAyah || '')}"
                oninput="window.__draftMutasiLahir.namaAyah=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase bg-white" />
              <datalist id="listAyahKelahiran">
                ${anggotaKk.map(m => `<option value="${escapeHtml(m['NAMA'] || '')}">${escapeHtml(m['SHDK'] || '')}</option>`).join('')}
              </datalist>
            </div>
            <div class="sm:col-span-1 lg:col-span-1">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Nama Ibu (Pilih KK / Ketik Manual)</label>
              <input id="lahirNamaIbu" type="text" list="listIbuKelahiran" placeholder="Pilih dari KK atau ketik manual"
                value="${escapeHtml(dl.namaIbu || '')}"
                oninput="window.__draftMutasiLahir.namaIbu=this.value"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase bg-white" />
              <datalist id="listIbuKelahiran">
                ${anggotaKk.map(m => `<option value="${escapeHtml(m['NAMA'] || '')}">${escapeHtml(m['SHDK'] || '')}</option>`).join('')}
              </datalist>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 pt-1">
            <button id="btnSimpanLahirCepat" type="button" onclick="submitKelahiranBaruCepat()"
              class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs">
              <i class="fa-solid fa-floppy-disk mr-1"></i> Simpan Kelahiran Baru
            </button>
            <button type="button" onclick="bukaForm55DariKelahiran()"
              class="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shadow-xs">
              <i class="fa-solid fa-file-pen mr-1"></i> Buka Form Pendataan (55 Kolom)
            </button>
          </div>
        </div>
      `;
    }

    function tarikDataKkKelahiran() {
      const kk = (document.getElementById('cariKkKelahiran')?.value || '').replace(/\D/g, '').trim();
      const infoBox = document.getElementById('infoKkKelahiranBox');
      if (kk.length < 16) {
        if (typeof showToast === 'function') showToast('Masukkan 16 digit Nomor KK Orang Tua terlebih dahulu.', 'warning');
        return;
      }

      const members = (appData.pendudukAktif || []).filter(r => String(r['KK'] || '').trim() === kk);
      if (members.length === 0) {
        window.__lahirAnggotaKkCache = [];
        window.__lahirSharedHouseCache = {};
        if (infoBox) {
          infoBox.classList.remove('hidden', 'text-emerald-700');
          infoBox.classList.add('text-amber-700');
          infoBox.textContent = `KK ${kk} belum ditemukan di database aktif. Anda tetap bisa memilih Dusun, RT/RW, dan mengetik Nama Ayah/Ibu secara manual.`;
        }
        if (typeof showToast === 'function') showToast('KK tidak ditemukan, silakan isi data secara manual.', 'info');
        return;
      }

      window.__lahirAnggotaKkCache = members;
      const ref = members.find(m => String(m['SHDK'] || '').toUpperCase() === 'KEPALA KELUARGA') || members[0];
      const ayahRef = members.find(m => String(m['JENIS KELAMIN'] || '').toUpperCase().startsWith('L') && ['KEPALA KELUARGA', 'SUAMI'].includes(String(m['SHDK'] || '').toUpperCase())) || members.find(m => String(m['JENIS KELAMIN'] || '').toUpperCase().startsWith('L'));
      const ibuRef = members.find(m => String(m['JENIS KELAMIN'] || '').toUpperCase().startsWith('P') && ['ISTRI', 'KEPALA KELUARGA'].includes(String(m['SHDK'] || '').toUpperCase())) || members.find(m => String(m['JENIS KELAMIN'] || '').toUpperCase().startsWith('P'));

      const sharedHouse = {};
      [
        'STATUS KEPEMILIKAN RUMAH', 'FOTO RUMAH', 'SUMBER AIR BERSIH',
        'KEPEMILIKAN JAMBAN', 'DAYA LISTRIK', 'STATUS LISTRIK',
        'KOORDINAT_GPS', 'AKURASI_GPS_METER'
      ].forEach(c => {
        const val = ref[c] || (members.find(m => m[c] && String(m[c]).trim() !== '') || {})[c] || '';
        if (val) sharedHouse[c] = val;
      });
      window.__lahirSharedHouseCache = sharedHouse;

      const dusunEl = document.getElementById('lahirDusun');
      const rtrwEl = document.getElementById('lahirRtRw');
      const ayahEl = document.getElementById('lahirNamaAyah');
      const ibuEl = document.getElementById('lahirNamaIbu');
      const listAyah = document.getElementById('listAyahKelahiran');
      const listIbu = document.getElementById('listIbuKelahiran');

      const setSelectInsensitive = (sel, targetVal) => {
        if (!sel || !targetVal) return;
        const clean = String(targetVal).trim();
        const lower = clean.toLowerCase();
        const match = Array.from(sel.options).find(opt => opt.value.trim().toLowerCase() === lower);
        if (match) {
          sel.value = match.value;
        } else {
          const opt = document.createElement('option');
          opt.value = clean;
          opt.textContent = clean;
          sel.appendChild(opt);
          sel.value = clean;
        }
      };

      const dusunVal = ref['DUSUN'] || (members.find(m => m['DUSUN'] && String(m['DUSUN']).trim() !== '') || {})['DUSUN'] || '';
      const rtrwVal = ref['RT/RW'] || (members.find(m => m['RT/RW'] && String(m['RT/RW']).trim() !== '') || {})['RT/RW'] || '';

      setSelectInsensitive(dusunEl, dusunVal);
      setSelectInsensitive(rtrwEl, rtrwVal);
      if (ayahEl && ayahRef) ayahEl.value = ayahRef['NAMA'] || '';
      if (ibuEl && ibuRef) ibuEl.value = ibuRef['NAMA'] || '';

      window.__draftMutasiLahir = {
        ...(window.__draftMutasiLahir || {}),
        kk,
        dusun: dusunVal || (window.__draftMutasiLahir?.dusun || ''),
        rtrw: rtrwVal || (window.__draftMutasiLahir?.rtrw || ''),
        namaAyah: ayahRef ? (ayahRef['NAMA'] || '') : (window.__draftMutasiLahir?.namaAyah || ''),
        namaIbu: ibuRef ? (ibuRef['NAMA'] || '') : (window.__draftMutasiLahir?.namaIbu || '')
      };

      const optionsHtml = members.map(m => `<option value="${escapeHtml(m['NAMA'] || '')}">${escapeHtml(m['SHDK'] || '')}</option>`).join('');
      if (listAyah) listAyah.innerHTML = optionsHtml;
      if (listIbu) listIbu.innerHTML = optionsHtml;

      if (infoBox) {
        infoBox.classList.remove('hidden', 'text-amber-700');
        infoBox.classList.add('text-emerald-700');
        infoBox.textContent = `KK ${kk} ditemukan (${members.length} anggota). Dusun, RT/RW, Nama Ayah/Ibu & 8 kolom sinkron 1 KK otomatis terisi.`;
      }
      if (typeof showToast === 'function') showToast(`Data KK ${kk} berhasil ditarik!`, 'success');
    }

    async function submitKelahiranBaruCepat() {
      const btn = document.getElementById('btnSimpanLahirCepat');
      const kk = (document.getElementById('cariKkKelahiran')?.value || '').replace(/\D/g, '').trim();
      const dusun = document.getElementById('lahirDusun')?.value || '';
      const rtrw = document.getElementById('lahirRtRw')?.value || '';
      const namaAnak = (document.getElementById('lahirNamaAnak')?.value || '').trim().toUpperCase();
      const tempatLahir = (document.getElementById('lahirTempatLahir')?.value || '').trim().toUpperCase();
      const jenisKelamin = document.getElementById('lahirJenisKelamin')?.value || '';
      const tglLahir = document.getElementById('lahirTanggalLahir')?.value || '';
      const tglLapor = document.getElementById('lahirTanggalLapor')?.value || new Date().toISOString().slice(0, 10);
      const namaAyah = (document.getElementById('lahirNamaAyah')?.value || '').trim().toUpperCase();
      const namaIbu = (document.getElementById('lahirNamaIbu')?.value || '').trim().toUpperCase();
      const nikBayi = (document.getElementById('lahirNikBayi')?.value || '').replace(/\D/g, '').trim() || ('LAHIR-' + Date.now());

      if (!namaAnak || !tempatLahir || !jenisKelamin || !tglLahir || !dusun || !rtrw) {
        if (typeof showToast === 'function') showToast('Nama Anak, Tempat Lahir, Jenis Kelamin, Tanggal Lahir, Dusun, dan RT/RW wajib diisi.', 'warning');
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Menyimpan...';
      }

      try {
        const sharedHouse = window.__lahirSharedHouseCache || {};
        const recRaw = {
          'NIK': nikBayi,
          'KK': kk,
          'NAMA': namaAnak,
          'TEMPAT LAHIR': tempatLahir,
          'JENIS KELAMIN': jenisKelamin,
          'DUSUN': dusun,
          'RT/RW': rtrw,
          'TANGGAL LAHIR': tglLahir,
          'NAMA AYAH': namaAyah,
          'NAMA IBU': namaIbu,
          'SHDK': 'ANAK',
          'ASAL PENDUDUK': 'Penduduk Asli',
          'ASAL_PENDUDUK': 'Penduduk Asli',
          'STATUS KEPENDUDUKAN': 'Penduduk Asli',
          'STATUS PENDUDUK': 'Aktif',
          'STATUS_PENDUDUK': 'Aktif',
          'NAMA PENDATA': currentUser?.nama || 'Operator Web',
          'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10),
          ...sharedHouse
        };

        const normalized = normalizePendudukRow(recRaw, (appData.pendudukAktif?.length || 0) + 1);
        appData.pendudukAktif.push(normalized);

        const res = await sendToGasBackend({
          action: 'prosesMutasiWeb',
          jenisMutasi: 'KELAHIRAN',
          tglDilaporkan: tglLapor,
          pendata: currentUser?.nama || 'Operator Web',
          records: [normalized]
        }, true);

        if (res && res.status === 'success') {
          window.__draftMutasiLahir = {};
          if (typeof showToast === 'function') showToast(`Kelahiran ${namaAnak} berhasil disimpan ke PENDATAAN 2023 & tab LAHIR!`, 'success');
          syncMutasiLahirDariSheet(true);
        } else {
          if (typeof showToast === 'function') showToast(`Tersimpan lokal, gagal sinkron server: ${res?.message || 'Cek koneksi'}`, 'warning');
        }
        renderApp();
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Simpan Kelahiran Baru';
        }
      }
    }

    function bukaForm55DariKelahiran() {
      const kk = (document.getElementById('cariKkKelahiran')?.value || '').replace(/\D/g, '').trim();
      const dusun = document.getElementById('lahirDusun')?.value || '';
      const rtrw = document.getElementById('lahirRtRw')?.value || '';
      const namaAnak = (document.getElementById('lahirNamaAnak')?.value || '').trim().toUpperCase();
      const tempatLahir = (document.getElementById('lahirTempatLahir')?.value || '').trim().toUpperCase();
      const jenisKelamin = document.getElementById('lahirJenisKelamin')?.value || '';
      const tglLahir = document.getElementById('lahirTanggalLahir')?.value || '';
      const tglLapor = document.getElementById('lahirTanggalLapor')?.value || new Date().toISOString().slice(0, 10);
      const namaAyah = (document.getElementById('lahirNamaAyah')?.value || '').trim().toUpperCase();
      const namaIbu = (document.getElementById('lahirNamaIbu')?.value || '').trim().toUpperCase();
      const nikBayi = (document.getElementById('lahirNikBayi')?.value || '').replace(/\D/g, '').trim();
      const sharedHouse = window.__lahirSharedHouseCache || {};

      window.__pendingMutasiLahir = {
        tglDilaporkan: tglLapor,
        dusun,
        rtrw
      };

      prepareNewInputPenduduk({
        'NIK': nikBayi,
        'KK': kk,
        'NAMA': namaAnak,
        'TEMPAT LAHIR': tempatLahir,
        'JENIS KELAMIN': jenisKelamin,
        'DUSUN': dusun,
        'RT/RW': rtrw,
        'TANGGAL LAHIR': tglLahir,
        'NAMA AYAH': namaAyah,
        'NAMA IBU': namaIbu,
        'SHDK': 'ANAK',
        'ASAL PENDUDUK': 'Penduduk Asli',
        'ASAL_PENDUDUK': 'Penduduk Asli',
        'STATUS PENDUDUK': 'Aktif',
        'STATUS_PENDUDUK': 'Aktif',
        ...sharedHouse
      });
    }

    function syncMutasiLahirDariSheet(silent = false) {
      const gasUrl = (appData?.config?.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
      if (!gasUrl) {
        if (!silent && typeof showToast === 'function') showToast('URL Google Apps Script belum dikonfigurasi.', 'error');
        return;
      }
      if (!silent && typeof showToast === 'function') showToast('Menarik 100 riwayat terbaru dari tab LAHIR...', 'info');
      const sep = gasUrl.includes('?') ? '&' : '?';
      fetch(`${gasUrl}${sep}action=getMutasiLahir`)
        .then(r => r.json())
        .then(res => {
          if (res && res.status === 'success' && Array.isArray(res.data)) {
            appData.riwayatMutasiLahir = res.data;
            if (typeof saveLocalCache === 'function') saveLocalCache();
            if (typeof renderApp === 'function') renderApp();
            if (!silent && typeof showToast === 'function') showToast(`Berhasil menarik ${res.data.length} data dari tab LAHIR!`, 'success');
          } else {
            if (!silent && typeof showToast === 'function') showToast(res?.message || 'Gagal menarik data LAHIR.', 'error');
          }
        })
        .catch(() => {
          if (!silent && typeof showToast === 'function') showToast('Gagal terhubung ke server Apps Script.', 'error');
        });
    }

    function openDetailMutasiLahirModal(cacheIdx) {
      const r = (window.__mutasiLahirViewCache || [])[cacheIdx];
      if (!r) return;
      const nik = r['NIK'] || r.nik || '';
      const wargaAktif = nik ? (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(nik)) : null;
      const gabung = { ...(wargaAktif || {}), ...r };

      const fotoIndividu = resolveDriveImageUrl(getIndividuPhotoRaw(gabung), 'user');
      const kolomLanjutanLahir = [
        { label: '52. TANGGAL DILAPORKAN (AZ)', val: gabung['TANGGAL DILAPORKAN'] || gabung.tglDilaporkan || '-' },
        { label: '53. WAKTU INPUT MUTASI (BA)', val: gabung['WAKTU INPUT MUTASI'] || gabung.waktuInput || '-' }
      ];

      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Detail Kelahiran: ${escapeHtml(gabung['NAMA'] || '-')}</h3>
            <p class="text-xs text-slate-500">NIK: ${escapeHtml(nik || '-')} • No. KK: ${escapeHtml(gabung['KK'] || '-')}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto space-y-5 max-h-[80vh]">
          <div class="flex items-center gap-4 p-3.5 rounded-2xl bg-sky-50 border border-sky-200">
            <img src="${escapeHtml(fotoIndividu)}" alt="Foto" class="w-16 h-16 rounded-2xl object-cover border border-slate-300 bg-white" />
            <div class="text-xs space-y-1">
              <div class="font-bold text-slate-900">${escapeHtml(gabung['NAMA'] || '-')}</div>
              <div class="text-slate-700">Orang Tua: <strong>${escapeHtml(gabung['NAMA AYAH'] || '-')}</strong> & <strong>${escapeHtml(gabung['NAMA IBU'] || '-')}</strong></div>
              <div class="text-slate-600">Alamat: <strong>${escapeHtml(gabung['DUSUN'] || '-')} (RT/RW ${escapeHtml(gabung['RT/RW'] || '-')})</strong></div>
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-sky-700 mb-2">Kolom Lanjutan Tab LAHIR (AZ – BA)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${kolomLanjutanLahir.map(k => `
                <div class="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
                  <div class="text-[10px] font-bold text-sky-700">${escapeHtml(k.label)}</div>
                  <div class="text-xs font-bold text-slate-900 mt-0.5">${escapeHtml(k.val)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Data Lengkap 51 Kolom Dasar</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${KOLOM_55_PENDUDUK.slice(0, 51).map((col, idx) => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[10px] font-bold text-slate-400">${idx + 1}. ${escapeHtml(col)}</div>
                  <div class="text-xs font-semibold text-slate-800 break-words mt-0.5">${escapeHtml(gabung[col] || '-')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

	function renderMutasiKeluarForm() {
      const today = new Date().toISOString().slice(0, 10);
      const dk = window.__draftMutasiKeluar = window.__draftMutasiKeluar || {};
      const selectedNik = window.__pindahSelectedNik || '';
      const selectedWarga = selectedNik
        ? (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(selectedNik))
        : null;
      const anggotaKk = selectedWarga
        ? (appData.pendudukAktif || []).filter(p => String(p['KK']) === String(selectedWarga['KK']))
        : [];

      return `
        <div class="space-y-4">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">3. Pencatatan Pindah Keluar (Per Individu / Satu Keluarga)</h3>
            <p class="text-xs text-slate-500">Cari pemohon pindah berdasarkan <strong>NIK</strong>, <strong>No. KK</strong>, atau <strong>Nama</strong>, lalu centang anggota keluarga dalam 1 KK yang ikut pindah.</p>
          </div>

          <!-- Pencarian Warga (Bukan Dropdown) -->
          <div class="relative">
            <label class="block text-[11px] font-bold text-slate-700 mb-1">Cari Warga Pemohon Pindah (NIK / No. KK / Nama) *</label>
            <div class="flex gap-2">
              <input id="searchWargaPindahInput" type="text"
                value="${escapeHtml(window.__pindahSearchQuery || '')}"
                oninput="onSearchWargaPindah(this.value)"
                placeholder="Ketik NIK, No. KK, atau Nama warga..."
                autocomplete="off"
                class="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500" />
              ${selectedWarga ? `
                <button type="button" onclick="resetPilihanWargaPindah()"
                  class="px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 whitespace-nowrap">
                  <i class="fa-solid fa-xmark mr-1"></i> Ganti
                </button>
              ` : ''}
            </div>
            <div id="searchWargaPindahResults" class="hidden absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto"></div>
          </div>

          <form onsubmit="submitMutasiKeluarForm(event)" class="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-4">
            ${selectedWarga ? `
              <div>
                <div class="text-xs font-extrabold text-amber-900 mb-2">
                  Centang Anggota Keluarga Dalam 1 KK (${escapeHtml(selectedWarga['KK'] || '-')}) Yang Ikut Pindah:
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                  ${anggotaKk.map(m => `
                    <label class="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-amber-400">
                      <input type="checkbox" name="nikIkutPindah" value="${escapeHtml(m['NIK'])}"
                        ${String(m['NIK']) === String(selectedWarga['NIK']) ? 'checked' : ''}
                        class="w-4 h-4 accent-amber-600 rounded" />
                      <div class="text-xs">
                        <span class="font-bold text-slate-900">${escapeHtml(m['NAMA'])}</span>
                        <span class="text-slate-500">(${escapeHtml(m['SHDK'] || '-')})</span>
                        <div class="font-mono text-[10px] text-slate-400">NIK: ${escapeHtml(m['NIK'])}</div>
                      </div>
                    </label>
                  `).join('')}
                </div>
              </div>
            ` : `
              <div class="p-3 rounded-xl bg-white/80 border border-amber-200/80 text-xs text-amber-800">
                <i class="fa-solid fa-circle-info mr-1"></i> Silakan cari dan pilih warga pemohon pindah di kolom pencarian di atas.
              </div>
            `}

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Pindah *</label>
                <input id="keluarTglPindah" type="date" required value="${escapeHtml(dk.tglPindah || today)}"
                  oninput="window.__draftMutasiKeluar.tglPindah=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Lingkup Pindah *</label>
                <select id="keluarJenisTujuan" required onchange="window.__draftMutasiKeluar.jenisTujuan=this.value" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="Antar Desa" ${(dk.jenisTujuan || 'Antar Desa') === 'Antar Desa' ? 'selected' : ''}>Antar Desa</option>
                  <option value="Antar Kecamatan" ${dk.jenisTujuan === 'Antar Kecamatan' ? 'selected' : ''}>Antar Kecamatan</option>
                  <option value="Antar Daerah" ${dk.jenisTujuan === 'Antar Daerah' ? 'selected' : ''}>Antar Daerah</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tujuan RT/RW</label>
                <input id="keluarTujRtRw" type="text" placeholder="Contoh: 002/011"
                  value="${escapeHtml(dk.tujRtRw || '')}"
                  oninput="window.__draftMutasiKeluar.tujRtRw=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tujuan Dusun / Jalan</label>
                <input id="keluarTujDusun" type="text" placeholder="Nama Dusun / Jalan"
                  value="${escapeHtml(dk.tujDusun || '')}"
                  oninput="window.__draftMutasiKeluar.tujDusun=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tujuan Desa / Kelurahan *</label>
                <input id="keluarTujDesa" type="text" required placeholder="Nama Desa / Kelurahan"
                  value="${escapeHtml(dk.tujDesa || '')}"
                  oninput="window.__draftMutasiKeluar.tujDesa=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tujuan Kecamatan</label>
                <input id="keluarTujKec" type="text" placeholder="Nama Kecamatan"
                  value="${escapeHtml(dk.tujKec || '')}"
                  oninput="window.__draftMutasiKeluar.tujKec=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tujuan Kabupaten / Kota</label>
                <input id="keluarTujKab" type="text" placeholder="Nama Kabupaten / Kota"
                  value="${escapeHtml(dk.tujKab || '')}"
                  oninput="window.__draftMutasiKeluar.tujKab=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Tujuan Provinsi</label>
                <input id="keluarTujProv" type="text" placeholder="Nama Provinsi"
                  value="${escapeHtml(dk.tujProv || '')}"
                  oninput="window.__draftMutasiKeluar.tujProv=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
              <div class="sm:col-span-2 lg:col-span-4">
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Keterangan Pindah</label>
                <input id="keluarKetPindah" type="text" placeholder="Alasan pindah / nomor surat pindah (opsional)"
                  value="${escapeHtml(dk.ketPindah || '')}"
                  oninput="window.__draftMutasiKeluar.ketPindah=this.value"
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
              </div>
            </div>

            <div class="pt-1">
              <button id="btnSubmitPindahKeluar" type="submit" ${!selectedWarga ? 'disabled' : ''}
                class="px-5 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed shadow-xs transition">
                <i class="fa-solid fa-paper-plane mr-1"></i> ${!selectedWarga ? 'Pilih Warga Pemohon Dulu' : 'Proses Pindah Keluar & Sinkron Cloud'}
              </button>
            </div>
          </form>
        </div>
      `;
    }

    function renderAnggotaIkutPindah(nik) {
      const box = document.getElementById('mutasiKeluarDetailBox');
      if (!nik || !box) return;
      const warga = appData.pendudukAktif.find(r => String(r['NIK']) === String(nik));
      if (!warga) return;
      const anggotaKK = appData.pendudukAktif.filter(r => String(r['KK']) === String(warga['KK']));

      box.innerHTML = `
        <form onsubmit="submitMutasiPindahKeluar(event, '${escapeHtml(warga['KK'])}')" class="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-4 mt-3">
          <div>
            <div class="text-xs font-bold text-slate-800 mb-2">Centang Anggota Keluarga Dalam 1 KK (${escapeHtml(warga['KK'])}) Yang Ikut Pindah:</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${anggotaKK.map(a => `
                <label class="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-xs cursor-pointer">
                  <input type="checkbox" name="ikutPindahNik" value="${escapeHtml(a['NIK'])}" ${a['NIK'] === nik ? 'checked' : ''} class="w-4 h-4 rounded text-amber-600" />
                  <span><strong>${escapeHtml(a['NAMA'])}</strong> (${escapeHtml(a['SHDK'])})</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Pindah *</label>
              <input id="pindahTgl" type="date" required value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Lingkup Pindah *</label>
              <select id="pindahLingkup" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="ANTAR DESA / KELURAHAN">ANTAR DESA / KELURAHAN</option>
                <option value="ANTAR KECAMATAN">ANTAR KECAMATAN</option>
                <option value="ANTAR KABUPATEN / KOTA">ANTAR KABUPATEN / KOTA</option>
                <option value="ANTAR PROVINSI">ANTAR PROVINSI</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Alamat Tujuan Lengkap *</label>
              <input id="pindahTujuan" type="text" required placeholder="Desa, Kec, Kab/Kota Tujuan" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
          </div>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">
            Proses Pindah Keluar & Sinkron Cloud
          </button>
        </form>
      `;
    }

	function onSearchWargaPindah(query) {
      window.__pindahSearchQuery = query || '';
      const box = document.getElementById('searchWargaPindahResults');
      if (!box) return;
      const q = String(query || '').trim().toUpperCase();
      if (q.length < 2) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }
      const list = (appData.pendudukAktif || []).filter(p => {
        const nik = String(p['NIK'] || '').toUpperCase();
        const kk = String(p['KK'] || '').toUpperCase();
        const nama = String(p['NAMA'] || '').toUpperCase();
        return nik.includes(q) || kk.includes(q) || nama.includes(q);
      }).slice(0, 20);

      if (list.length === 0) {
        box.innerHTML = `<div class="p-3 text-xs text-slate-400 text-center">Warga tidak ditemukan.</div>`;
        box.classList.remove('hidden');
        return;
      }

      box.innerHTML = list.map(p => `
        <button type="button" onclick="pilihWargaPindah('${escapeHtml(p['NIK'])}')"
          class="w-full text-left px-3.5 py-2.5 hover:bg-amber-50 border-b border-slate-100 last:border-b-0 transition">
          <div class="text-xs font-bold text-slate-900">${escapeHtml(p['NAMA'])} <span class="font-normal text-slate-500">(${escapeHtml(p['SHDK'] || '-')})</span></div>
          <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(p['NIK'])} • KK: ${escapeHtml(p['KK'] || '-')} • ${escapeHtml(p['DUSUN'] || '-')} (${escapeHtml(p['RT/RW'] || '-')})</div>
        </button>
      `).join('');
      box.classList.remove('hidden');
    }

    function pilihWargaPindah(nik) {
      const w = (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(nik));
      if (!w) return;
      window.__pindahSelectedNik = String(w['NIK']);
      window.__pindahSearchQuery = `${w['NAMA']} - NIK: ${w['NIK']}`;
      renderApp();
    }

    function resetPilihanWargaPindah() {
      window.__pindahSelectedNik = '';
      window.__pindahSearchQuery = '';
      renderApp();
    }

    async function submitMutasiKeluarForm(e) {
      e.preventDefault();
      const checked = Array.from(document.querySelectorAll('input[name="nikIkutPindah"]:checked')).map(el => el.value);
      if (checked.length === 0) {
        if (typeof showToast === 'function') showToast('Centang minimal 1 anggota keluarga yang ikut pindah.', 'warning');
        return;
      }

      const tglPindah = document.getElementById('keluarTglPindah')?.value || '';
      const jenisTujuan = document.getElementById('keluarJenisTujuan')?.value || 'Antar Desa';
      const tujRtRw = (document.getElementById('keluarTujRtRw')?.value || '').trim();
      const tujDusun = (document.getElementById('keluarTujDusun')?.value || '').trim();
      const tujDesa = (document.getElementById('keluarTujDesa')?.value || '').trim();
      const tujKec = (document.getElementById('keluarTujKec')?.value || '').trim();
      const tujKab = (document.getElementById('keluarTujKab')?.value || '').trim();
      const tujProv = (document.getElementById('keluarTujProv')?.value || '').trim();
      const ketPindah = (document.getElementById('keluarKetPindah')?.value || '').trim();

      if (!tglPindah || !jenisTujuan) {
        if (typeof showToast === 'function') showToast('Tanggal Pindah dan Lingkup Pindah wajib diisi.', 'warning');
        return;
      }

      const btn = document.getElementById('btnSubmitPindahKeluar');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses...';
      }

      try {
        const res = await sendToGasBackend({
          action: 'prosesMutasiWeb',
          jenisMutasi: 'MUTASI KELUAR',
          pendata: currentUser?.nama || 'Operator Web',
          nikList: checked,
          tglPindah,
          jenisTujuan,
          tujRtRw,
          tujDusun,
          tujDesa,
          tujKec,
          tujKab,
          tujProv,
          ketPindah
        }, true);

        if (res && res.status === 'success') {
          const nikSet = new Set(checked);
          appData.pendudukAktif = (appData.pendudukAktif || []).filter(p => !nikSet.has(String(p['NIK'])));
          window.__pindahSelectedNik = '';
          window.__pindahSearchQuery = '';
          window.__draftMutasiKeluar = {};
          if (typeof saveLocalCache === 'function') saveLocalCache();
          if (typeof showToast === 'function') showToast(res.message || `${checked.length} warga berhasil dipindahkan ke MUTASI KELUAR!`, 'success');
          syncMutasiKeluarDariSheet(true);
          renderApp();
        } else {
          if (typeof showToast === 'function') showToast(res?.message || 'Gagal memproses pindah keluar.', 'error');
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-paper-plane mr-1"></i> Proses Pindah Keluar & Sinkron Cloud';
        }
      }
    }

    function syncMutasiKeluarDariSheet(silent = false) {
      const gasUrl = (appData?.config?.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
      if (!gasUrl) {
        if (!silent && typeof showToast === 'function') showToast('URL Google Apps Script belum dikonfigurasi.', 'error');
        return;
      }
      if (!silent && typeof showToast === 'function') showToast('Menarik 100 riwayat terbaru dari tab MUTASI KELUAR...', 'info');
      const sep = gasUrl.includes('?') ? '&' : '?';
      fetch(`${gasUrl}${sep}action=getMutasiKeluar`)
        .then(r => r.json())
        .then(res => {
          if (res && res.status === 'success' && Array.isArray(res.data)) {
            appData.pendudukPindah = res.data;
            if (typeof saveLocalCache === 'function') saveLocalCache();
            if (typeof renderApp === 'function') renderApp();
            if (!silent && typeof showToast === 'function') showToast(`Berhasil menarik ${res.data.length} data dari tab MUTASI KELUAR!`, 'success');
          } else {
            if (!silent && typeof showToast === 'function') showToast(res?.message || 'Gagal menarik data MUTASI KELUAR.', 'error');
          }
        })
        .catch(() => {
          if (!silent && typeof showToast === 'function') showToast('Gagal terhubung ke server Apps Script.', 'error');
        });
    }

    function openDetailMutasiKeluarModal(cacheIdx) {
      const r = (window.__mutasiKeluarViewCache || [])[cacheIdx];
      if (!r) return;
      const fotoIndividu = resolveDriveImageUrl(getIndividuPhotoRaw(r), 'user');
      const kolomLanjutanKeluar = [
        { label: '52. JENIS TUJUAN PINDAH (AZ)', val: r['JENIS TUJUAN PINDAH'] || '-' },
        { label: '53. TUJUAN RT/RW (BA)', val: r['TUJUAN RT/RW'] || '-' },
        { label: '54. TUJUAN DUSUN (BB)', val: r['TUJUAN DUSUN'] || '-' },
        { label: '55. TUJUAN DESA (BC)', val: r['TUJUAN DESA'] || '-' },
        { label: '56. TUJUAN KECAMATAN (BD)', val: r['TUJUAN KECAMATAN'] || '-' },
        { label: '57. TUJUAN KABUPATEN (BE)', val: r['TUJUAN KABUPATEN'] || '-' },
        { label: '58. TUJUAN PROVINSI (BF)', val: r['TUJUAN PROVINSI'] || '-' },
        { label: '59. TANGGAL PINDAH (BG)', val: r['TANGGAL PINDAH'] || '-' },
        { label: '60. KETERANGAN PINDAH (BH)', val: r['KETERANGAN PINDAH'] || '-' },
        { label: '61. PENDATA MUTASI (BI)', val: r['PENDATA MUTASI'] || '-' },
        { label: '62. WAKTU INPUT MUTASI (BJ)', val: r['WAKTU INPUT MUTASI'] || '-' }
      ];

      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Detail Mutasi Keluar: ${escapeHtml(r['NAMA'] || '-')}</h3>
            <p class="text-xs text-slate-500">NIK: ${escapeHtml(r['NIK'] || '-')} • No. KK: ${escapeHtml(r['KK'] || '-')}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto space-y-5 max-h-[80vh]">
          <div class="flex items-center gap-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
            <img src="${escapeHtml(fotoIndividu)}" alt="Foto" class="w-16 h-16 rounded-2xl object-cover border border-slate-300 bg-white" />
            <div class="text-xs space-y-1">
              <div class="font-bold text-slate-900">${escapeHtml(r['NAMA'] || '-')}</div>
              <div class="text-slate-700">Alamat Asal: <strong>${escapeHtml(r['DUSUN'] || '-')} (RT/RW ${escapeHtml(r['RT/RW'] || '-')})</strong></div>
              <div class="text-amber-800 font-semibold">Petugas: ${escapeHtml(r['PENDATA MUTASI'] || '-')}</div>
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-amber-700 mb-2">Kolom Lanjutan Tab MUTASI KELUAR (AZ – BJ)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${kolomLanjutanKeluar.map(k => `
                <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <div class="text-[10px] font-bold text-amber-700">${escapeHtml(k.label)}</div>
                  <div class="text-xs font-bold text-slate-900 mt-0.5">${escapeHtml(k.val)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Data Lengkap 51 Kolom Dasar (A – AY)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${KOLOM_55_PENDUDUK.slice(0, 51).map((col, idx) => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[10px] font-bold text-slate-400">${idx + 1}. ${escapeHtml(col)}</div>
                  <div class="text-xs font-semibold text-slate-800 break-words mt-0.5">${escapeHtml(r[col] || '-')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    function renderMutasiMeninggalForm() {
      const today = new Date().toISOString().slice(0, 10);
      const dm = window.__draftMutasiMeninggal = window.__draftMutasiMeninggal || {};
      const selectedNik = window.__matiSelectedNik || '';
      const selectedWarga = selectedNik
        ? (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(selectedNik))
        : null;
      const alamatPreview = selectedWarga
        ? `${selectedWarga['DUSUN'] || '-'} (RT/RW ${selectedWarga['RT/RW'] || '-'})`
        : '';

      return `
        <form onsubmit="submitMutasiKematian(event)" class="space-y-4">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">4. Pencatatan Kematian / Warga Wafat</h3>
            <p class="text-xs text-slate-500">Cari warga berdasarkan <strong>NIK</strong> atau <strong>Nama</strong>, alamat akan terisi otomatis. Data tersimpan langsung ke tab <strong>KEMATIAN</strong>.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <div class="md:col-span-7 relative">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Cari Warga Meninggal (NIK / Nama) *</label>
              <div class="flex gap-2">
                <input id="searchWargaMatiInput" type="text"
                  value="${escapeHtml(window.__matiSearchQuery || '')}"
                  oninput="onSearchWargaMati(this.value)"
                  placeholder="Ketik NIK atau Nama warga..."
                  autocomplete="off"
                  class="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-slate-500" />
                ${selectedWarga ? `
                  <button type="button" onclick="resetPilihanWargaMati()"
                    class="px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 whitespace-nowrap">
                    <i class="fa-solid fa-xmark mr-1"></i> Ganti
                  </button>
                ` : ''}
              </div>
              <div id="searchWargaMatiResults" class="hidden absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto"></div>
            </div>
            <div class="md:col-span-5">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Alamat (Dusun & RT/RW)</label>
              <input id="matiAlamatOtomatis" type="text" readonly value="${escapeHtml(alamatPreview)}"
                placeholder="Otomatis terisi setelah warga dipilih"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 text-slate-700 font-semibold" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Meninggal *</label>
              <input id="matiTgl" type="date" required value="${escapeHtml(dm.tglMeninggal || today)}"
                oninput="window.__draftMutasiMeninggal.tglMeninggal=this.value"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Dilaporkan *</label>
              <input id="matiTglLapor" type="date" required value="${escapeHtml(dm.tglPelaporan || today)}"
                oninput="window.__draftMutasiMeninggal.tglPelaporan=this.value"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Sebab Meninggal *</label>
              <input id="matiPenyebab" type="text" required placeholder="Sakit / Usia Lanjut / Kecelakaan"
                value="${escapeHtml(dm.sebab || '')}"
                oninput="window.__draftMutasiMeninggal.sebab=this.value"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Keterangan</label>
              <input id="matiKeterangan" type="text" placeholder="Tempat wafat / No. Surat (opsional)"
                value="${escapeHtml(dm.keterangan || '')}"
                oninput="window.__draftMutasiMeninggal.keterangan=this.value"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
          </div>

          <button id="btnSubmitMati" type="submit" ${!selectedWarga ? 'disabled' : ''}
            class="px-5 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition">
            <i class="fa-solid fa-paper-plane mr-1"></i> ${!selectedWarga ? 'Pilih Warga Dulu' : 'Catat Kematian & Pindahkan ke Tab KEMATIAN'}
          </button>
        </form>
      `;
    }

    function onSearchWargaMati(query) {
      window.__matiSearchQuery = query || '';
      const box = document.getElementById('searchWargaMatiResults');
      if (!box) return;
      const q = String(query || '').trim().toUpperCase();
      if (q.length < 2) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }
      const list = (appData.pendudukAktif || []).filter(p => {
        const nik = String(p['NIK'] || '').toUpperCase();
        const nama = String(p['NAMA'] || '').toUpperCase();
        return nik.includes(q) || nama.includes(q);
      }).slice(0, 20);

      if (list.length === 0) {
        box.innerHTML = `<div class="p-3 text-xs text-slate-400 text-center">Warga tidak ditemukan.</div>`;
        box.classList.remove('hidden');
        return;
      }

      box.innerHTML = list.map(p => `
        <button type="button" onclick="pilihWargaMati('${escapeHtml(p['NIK'])}')"
          class="w-full text-left px-3.5 py-2.5 hover:bg-slate-100 border-b border-slate-100 last:border-b-0 transition">
          <div class="text-xs font-bold text-slate-900">${escapeHtml(p['NAMA'])}</div>
          <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(p['NIK'])} • ${escapeHtml(p['DUSUN'] || '-')} (${escapeHtml(p['RT/RW'] || '-')})</div>
        </button>
      `).join('');
      box.classList.remove('hidden');
    }

    function pilihWargaMati(nik) {
      const w = (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(nik));
      if (!w) return;
      window.__matiSelectedNik = String(w['NIK']);
      window.__matiSearchQuery = `${w['NAMA']} - NIK: ${w['NIK']}`;
      renderApp();
    }

    function resetPilihanWargaMati() {
      window.__matiSelectedNik = '';
      window.__matiSearchQuery = '';
      renderApp();
    }

    async function submitMutasiKematian(e) {
      e.preventDefault();
      const nik = window.__matiSelectedNik || '';
      if (!nik) {
        showToast('Silakan cari dan pilih warga meninggal terlebih dahulu.', 'warning');
        return;
      }
      const tgl = document.getElementById('matiTgl')?.value || '';
      const tglLapor = document.getElementById('matiTglLapor')?.value || new Date().toISOString().slice(0, 10);
      const penyebab = (document.getElementById('matiPenyebab')?.value || '').trim();
      const keterangan = (document.getElementById('matiKeterangan')?.value || '').trim();
      const sebabLengkap = keterangan ? `${penyebab} (${keterangan})` : penyebab;

      const idx = (appData.pendudukAktif || []).findIndex(r => String(r['NIK']) === String(nik));
      if (idx === -1) return;

      const btn = document.getElementById('btnSubmitMati');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Memproses...';
      }

      try {
        const res = await sendToGasBackend({
          action: 'prosesMutasiWeb',
          jenisMutasi: 'KEMATIAN',
          nikList: [String(nik)],
          tglMeninggal: tgl,
          sebabMeninggal: sebabLengkap,
          tglPelaporan: tglLapor,
          pendata: currentUser?.nama || 'Operator Web'
        }, true);

        if (res && res.status === 'success') {
          const warga = appData.pendudukAktif.splice(idx, 1)[0];
          warga['STATUS PENDUDUK'] = 'Meninggal';
          warga['TANGGAL MENINGGAL'] = tgl;
          warga['SEBAB MENINGGAL'] = sebabLengkap;
          warga['TANGGAL PELAPORAN'] = tglLapor;
          warga['PENDATA MUTASI'] = currentUser?.nama || 'Operator Web';
          appData.pendudukMeninggal.unshift(warga);

          window.__matiSelectedNik = '';
          window.__matiSearchQuery = '';
          window.__draftMutasiMeninggal = {};
          if (typeof saveLocalCache === 'function') saveLocalCache();
          showToast(`Data kematian ${warga['NAMA']} dipindahkan dari ${SHEET_DB_ACTIVE} ke tab KEMATIAN!`, 'success');
          syncMutasiKematianDariSheet(true);
          renderApp();
        } else {
          showToast(`Gagal sinkron ke server: ${res?.message || 'Cek koneksi'}`, 'warning');
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-paper-plane mr-1"></i> Catat Kematian & Pindahkan ke Tab KEMATIAN';
        }
      }
    }

    function syncMutasiKematianDariSheet(silent = false) {
      const gasUrl = (appData?.config?.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
      if (!gasUrl) {
        if (!silent && typeof showToast === 'function') showToast('URL Google Apps Script belum dikonfigurasi.', 'error');
        return;
      }
      if (!silent && typeof showToast === 'function') showToast('Menarik 100 riwayat terbaru dari tab KEMATIAN...', 'info');
      const sep = gasUrl.includes('?') ? '&' : '?';
      fetch(`${gasUrl}${sep}action=getMutasiKematian`)
        .then(r => r.json())
        .then(res => {
          if (res && res.status === 'success' && Array.isArray(res.data)) {
            appData.pendudukMeninggal = res.data;
            if (typeof saveLocalCache === 'function') saveLocalCache();
            if (typeof renderApp === 'function') renderApp();
            if (!silent && typeof showToast === 'function') showToast(`Berhasil menarik ${res.data.length} data dari tab KEMATIAN!`, 'success');
          } else {
            if (!silent && typeof showToast === 'function') showToast(res?.message || 'Gagal menarik data KEMATIAN.', 'error');
          }
        })
        .catch(() => {
          if (!silent && typeof showToast === 'function') showToast('Gagal terhubung ke server Apps Script.', 'error');
        });
    }

    function openDetailMutasiKematianModal(cacheIdx) {
      const r = (window.__mutasiKematianViewCache || [])[cacheIdx];
      if (!r) return;
      const fotoIndividu = resolveDriveImageUrl(getIndividuPhotoRaw(r), 'user');
      const kolomLanjutanMati = [
        { label: '52. TANGGAL MENINGGAL (AZ)', val: r['TANGGAL MENINGGAL'] || '-' },
        { label: '53. SEBAB MENINGGAL (BA)', val: r['SEBAB MENINGGAL'] || '-' },
        { label: '54. TANGGAL PELAPORAN (BB)', val: r['TANGGAL PELAPORAN'] || '-' },
        { label: '55. PENDATA MUTASI (BC)', val: r['PENDATA MUTASI'] || '-' },
        { label: '56. WAKTU INPUT MUTASI (BD)', val: r['WAKTU INPUT MUTASI'] || '-' }
      ];

      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Detail Kematian: ${escapeHtml(r['NAMA'] || '-')}</h3>
            <p class="text-xs text-slate-500">NIK: ${escapeHtml(r['NIK'] || '-')} • No. KK: ${escapeHtml(r['KK'] || '-')}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto space-y-5 max-h-[80vh]">
          <div class="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-100 border border-slate-300">
            <img src="${escapeHtml(fotoIndividu)}" alt="Foto" class="w-16 h-16 rounded-2xl object-cover border border-slate-300 bg-white" />
            <div class="text-xs space-y-1">
              <div class="font-bold text-slate-900">${escapeHtml(r['NAMA'] || '-')}</div>
              <div class="text-slate-700">Alamat: <strong>${escapeHtml(r['DUSUN'] || '-')} (RT/RW ${escapeHtml(r['RT/RW'] || '-')})</strong></div>
              <div class="text-slate-600 font-semibold">Petugas: ${escapeHtml(r['PENDATA MUTASI'] || '-')}</div>
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">Kolom Lanjutan Tab KEMATIAN (AZ – BD)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${kolomLanjutanMati.map(k => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-[10px] font-bold text-slate-500">${escapeHtml(k.label)}</div>
                  <div class="text-xs font-bold text-slate-900 mt-0.5">${escapeHtml(k.val)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div>
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Data Lengkap 51 Kolom Dasar (A – AY)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${KOLOM_55_PENDUDUK.slice(0, 51).map((col, idx) => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[10px] font-bold text-slate-400">${idx + 1}. ${escapeHtml(col)}</div>
                  <div class="text-xs font-semibold text-slate-800 break-words mt-0.5">${escapeHtml(r[col] || '-')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }
