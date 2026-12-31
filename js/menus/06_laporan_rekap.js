    /*************************************************************************
     * 14. MODUL LAPORAN REKAPITULASI DATA PENDUDUK (8 TABEL + DRILL-DOWN)
     *************************************************************************/

    function getFilteredLaporanPenduduk() {
      let list = filterByUserScope(appData.pendudukAktif);
      const f = uiState.laporanFilter;
      if (f.asal) list = list.filter(r => String(r['ASAL_PENDUDUK'] || '').toUpperCase() === f.asal.toUpperCase());
      if (f.dusun) list = list.filter(r => String(r['DUSUN'] || '').toUpperCase() === f.dusun.toUpperCase());
      if (f.rtrw) list = list.filter(r => String(r['RT/RW'] || '').toUpperCase() === f.rtrw.toUpperCase());
      return list;
    }

    function countLP(arr) {
      let l = 0;
      let p = 0;
      arr.forEach(r => {
        const jk = normalizeJenisKelamin(r['JENIS KELAMIN']);
        if (jk === 'LAKI-LAKI') l++;
        else if (jk === 'PEREMPUAN') p++;
      });
      return { l, p, total: l + p, items: arr };
    }

    function openDrillDownModal(title, records) {
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Rincian Warga: ${escapeHtml(title)}</h3>
            <p class="text-xs text-slate-500">Total ditemukan: <strong>${records.length}</strong> jiwa</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-500 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 overflow-y-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                <th class="p-2.5">No</th>
                <th class="p-2.5">Nama Lengkap</th>
                <th class="p-2.5">NIK</th>
                <th class="p-2.5">JK / Umur</th>
                <th class="p-2.5">Dusun & RT/RW</th>
                <th class="p-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${records.length === 0 ? `<tr><td colspan="6" class="p-6 text-center text-slate-400">Tidak ada data pada kategori ini.</td></tr>` : records.map((r, i) => {
                const jkNorm = normalizeJenisKelamin(r['JENIS KELAMIN']);
                const jkLabel = jkNorm === 'LAKI-LAKI' ? 'L' : (jkNorm === 'PEREMPUAN' ? 'P' : '-');
                return `
                <tr class="border-b border-slate-100 hover:bg-slate-50">
                  <td class="p-2.5">${i + 1}</td>
                  <td class="p-2.5 font-bold text-slate-800">${escapeHtml(r['NAMA'])}</td>
                  <td class="p-2.5 font-mono">${escapeHtml(r['NIK'])}</td>
                  <td class="p-2.5">${jkLabel} • ${getEffectiveUmur(r)} Thn</td>
                  <td class="p-2.5">${escapeHtml(r['DUSUN'])} (${escapeHtml(r['RT/RW'])})</td>
                  <td class="p-2.5 text-right">
                    <button type="button" onclick="openDetailPendudukModal('${escapeHtml(r['NIK'])}', 'aktif')" class="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 font-bold hover:bg-sky-600 hover:text-white">Detail 55 Kolom</button>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      openGlobalModal(html);
    }

    // Simpan registry drill-down per render
    let drillDownRegistry = {};
    function registerDrillDown(key, title, items) {
      drillDownRegistry[key] = { title, items };
      return key;
    }

    function triggerDrillDown(key) {
      const entry = drillDownRegistry[key];
      if (entry) openDrillDownModal(entry.title, entry.items);
    }

    function renderStatTableCard(title, rowsData, extraBtnHtml = '') {
      let sumL = 0, sumP = 0;
      rowsData.forEach(r => { sumL += r.l; sumP += r.p; });
      return `
        <div class="break-inside-avoid mb-4 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 class="text-xs sm:text-sm font-extrabold text-slate-800">${escapeHtml(title)}</h3>
            ${extraBtnHtml}
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-slate-200 text-[11px] font-bold text-slate-500 bg-slate-50/50">
                  <th class="px-3 py-1.5">Kategori</th>
                  <th class="px-3 py-1.5 text-right">L</th>
                  <th class="px-3 py-1.5 text-right">P</th>
                  <th class="px-3 py-1.5 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                ${rowsData.map((row, idx) => {
                  const key = registerDrillDown(`${title}_${idx}`, `${title} - ${row.label}`, row.items);
                  return `
                    <tr onclick="triggerDrillDown('${key}')" class="border-b border-slate-100 hover:bg-emerald-50/70 cursor-pointer transition" title="Klik untuk melihat rincian warga">
                      <td class="px-3 py-1.5 font-medium text-slate-700">${escapeHtml(row.label)}</td>
                      <td class="px-3 py-1.5 text-right font-mono">${row.l}</td>
                      <td class="px-3 py-1.5 text-right font-mono">${row.p}</td>
                      <td class="px-3 py-1.5 text-right font-mono font-bold text-emerald-700">${row.l + row.p}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
              <tfoot>
                <tr class="bg-emerald-50/80 font-extrabold text-slate-900 border-t border-slate-200">
                  <td class="px-3 py-2">TOTAL</td>
                  <td class="px-3 py-2 text-right font-mono">${sumL}</td>
                  <td class="px-3 py-2 text-right font-mono">${sumP}</td>
                  <td class="px-3 py-2 text-right font-mono text-emerald-800">${sumL + sumP}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    // Normalisasi teks kategori agar beda spasi / huruf besar-kecil tetap disatukan
    function normalizeKategoriLaporan(val, fallback = 'BELUM TERISI') {
      const cleaned = String(val ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .toUpperCase();
      if (!cleaned || cleaned === '-' || cleaned === 'NULL' || cleaned === 'UNDEFINED') return fallback;
      return cleaned;
    }

    // Normalisasi Status Perkawinan agar KAWIN TERCATAT & KAWIN TIDAK/BELUM TERCATAT masuk ke KAWIN
    function normalizeStatusKawinLaporan(val) {
      const s = normalizeKategoriLaporan(val, 'BELUM TERISI');
      if (s === 'BELUM KAWIN' || s === 'BELUM MENIKAH') return 'BELUM KAWIN';
      if (s.includes('CERAI HIDUP')) return 'CERAI HIDUP';
      if (s.includes('CERAI MATI')) return 'CERAI MATI';
      if (s.includes('KAWIN')) return 'KAWIN';
      return s;
    }

    // Helper pembuat baris laporan dinamis dari 1 kolom database
    function buildDynamicCategoryRows(data, fieldName, options = {}) {
      const { splitSemi = false, normalizer = null, fallback = 'BELUM TERISI' } = options;
      const map = new Map();
      data.forEach(r => {
        const raw = r[fieldName];
        const parts = splitSemi
          ? String(raw ?? '').split(';').map(s => s.trim()).filter(Boolean)
          : [raw];

        if (parts.length === 0) {
          if (!map.has(fallback)) map.set(fallback, []);
          map.get(fallback).push(r);
          return;
        }

        const seenInRow = new Set();
        parts.forEach(part => {
          const label = normalizer ? normalizer(part) : normalizeKategoriLaporan(part, fallback);
          if (seenInRow.has(label)) return;
          seenInRow.add(label);
          if (!map.has(label)) map.set(label, []);
          map.get(label).push(r);
        });
      });
      return Array.from(map.keys())
        .sort((a, b) => a.localeCompare(b, 'id'))
        .map(label => ({ label, ...countLP(map.get(label)) }));
    }

    // Daftar Master Checklist 19 Laporan Rekapitulasi
    const DAFTAR_TABEL_LAPORAN = [
      { key: 'penduduk', label: '1. Data Penduduk (KK & Anggota)' },
      { key: 'perkawinan', label: '2. Status Perkawinan' },
      { key: 'agama', label: '3. Agama' },
      { key: 'pendidikan', label: '4. Pendidikan Terakhir' },
      { key: 'pekerjaan', label: '5. Pekerjaan' },
      { key: 'usia', label: '6. Kelompok Usia' },
      { key: 'pemilih', label: '7. Potensi Pemilih' },
      { key: 'mutasi', label: '8. Mutasi Penduduk' },
      { key: 'goldar', label: '9. Golongan Darah' },
      { key: 'jamkes', label: '10. Jaminan Kesehatan' },
      { key: 'jamsostek', label: '11. Jamsostek' },
      { key: 'bantuan', label: '12. Bantuan Yang Pernah Didapat' },
      { key: 'usaha', label: '13. Usaha / Ternak / Ikan' },
      { key: 'rumah', label: '14. Status Kepemilikan Rumah' },
      { key: 'air', label: '15. Sumber Air Bersih' },
      { key: 'jamban', label: '16. Kepemilikan Jamban' },
      { key: 'roda2', label: '17. Kendaraan Roda 2/3' },
      { key: 'roda4', label: '18. Kendaraan Roda 4/Lebih' },
      { key: 'listrik', label: '19. Daya Listrik' }
    ];

    function toggleLaporanVisibleKey(key, checked) {
      if (!uiState.laporanVisibleKeys || typeof uiState.laporanVisibleKeys !== 'object') {
        uiState.laporanVisibleKeys = {};
        DAFTAR_TABEL_LAPORAN.forEach(t => { uiState.laporanVisibleKeys[t.key] = true; });
      }
      uiState.laporanVisibleKeys[key] = Boolean(checked);
      renderApp();
    }

    function setAllLaporanVisibleKeys(state) {
      uiState.laporanVisibleKeys = {};
      DAFTAR_TABEL_LAPORAN.forEach(t => { uiState.laporanVisibleKeys[t.key] = Boolean(state); });
      renderApp();
    }

    function openAturRentangUmurModal() {
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">Atur Rentang Batas Umur Laporan</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="saveRentangUmurForm(event)" class="p-5 space-y-3 overflow-y-auto">
          <div id="ageRangeEditorList" class="space-y-2">
            ${uiState.ageRanges.map((r, i) => `
              <div class="grid grid-cols-12 gap-2 age-range-row">
                <input type="text" value="${escapeHtml(r.label)}" class="col-span-6 px-3 py-2 rounded-xl border text-xs age-label" required />
                <input type="number" value="${r.min}" class="col-span-3 px-3 py-2 rounded-xl border text-xs age-min" required />
                <input type="number" value="${r.max}" class="col-span-3 px-3 py-2 rounded-xl border text-xs age-max" required />
              </div>
            `).join('')}
          </div>
          <div class="pt-3 border-t flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border text-xs font-bold">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Terapkan Rentang</button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    function saveRentangUmurForm(e) {
      e.preventDefault();
      const rows = Array.from(document.querySelectorAll('.age-range-row'));
      uiState.ageRanges = rows.map(r => ({
        label: r.querySelector('.age-label').value.trim(),
        min: parseInt(r.querySelector('.age-min').value, 10) || 0,
        max: parseInt(r.querySelector('.age-max').value, 10) || 150
      }));
      closeGlobalModal();
      renderApp();
      showToast('Rentang umur laporan diperbarui.', 'success');
    }

    // === HELPER SINKRONISASI MUTASI (TANPA APP_RIWAYAT_MUTASI) & PENDATAAN 2023 ===
    function parseTanggalMutasiFlex(raw) {
      if (!raw) return null;
      if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
        const y = String(raw.getFullYear());
        const m = String(raw.getMonth() + 1).padStart(2, '0');
        const d = String(raw.getDate()).padStart(2, '0');
        return { year: y, month: m, day: d, iso: `${y}-${m}-${d}`, display: `${d}-${m}-${y}` };
      }
      const s = String(raw).trim();
      if (!s) return null;

      let match = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      if (match) {
        const y = match[1];
        const m = match[2].padStart(2, '0');
        const d = match[3].padStart(2, '0');
        return { year: y, month: m, day: d, iso: `${y}-${m}-${d}`, display: `${d}-${m}-${y}` };
      }
      match = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
      if (match) {
        const d = match[1].padStart(2, '0');
        const m = match[2].padStart(2, '0');
        const y = match[3];
        return { year: y, month: m, day: d, iso: `${y}-${m}-${d}`, display: `${d}-${m}-${y}` };
      }
      const dt = new Date(s);
      if (!Number.isNaN(dt.getTime())) {
        const y = String(dt.getFullYear());
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        return { year: y, month: m, day: d, iso: `${y}-${m}-${d}`, display: `${d}-${m}-${y}` };
      }
      return null;
    }

    function pickMutasiField(obj, keys) {
      if (!obj || typeof obj !== 'object') return '';
      for (let i = 0; i < keys.length; i++) {
        const v = String(obj[keys[i]] ?? '').trim();
        if (v) return v;
      }
      return '';
    }

    function pickMutasiDate(obj, preferredKeys) {
      const direct = pickMutasiField(obj, preferredKeys);
      if (direct) return direct;
      if (!obj || typeof obj !== 'object') return '';
      const keys = Object.keys(obj);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const kUp = k.toUpperCase();
        if (
          kUp.includes('PELAPORAN') ||
          kUp.includes('MUTASI') ||
          kUp.includes('PINDAH') ||
          kUp.includes('MENINGGAL') ||
          kUp.includes('WAFAT') ||
          kUp.includes('MASUK') ||
          kUp.includes('TIMESTAMP') ||
          kUp.includes('CREATED')
        ) {
          if (kUp.includes('TANGGAL') || kUp.includes('TGL') || kUp.includes('DATE') || kUp.includes('TIMESTAMP') || kUp.includes('CREATED')) {
            const val = String(obj[k] ?? '').trim();
            if (val && parseTanggalMutasiFlex(val)) return val;
          }
        }
      }
      return '';
    }

    function getMergedMutasiLaporan() {
      const aktifList = Array.isArray(appData.pendudukAktif) ? appData.pendudukAktif : [];
      const byNik = new Map();
      aktifList.forEach(p => {
        const nikKey = String(p['NIK'] || p.nik || '').replace(/\D+/g, '');
        if (nikKey) byNik.set(nikKey, p);
      });

      const sources = [
        {
          jenis: 'PINDAH MASUK',
          rows: Array.isArray(appData.riwayatMutasiMasuk) ? appData.riwayatMutasiMasuk : [],
          dateKeys: [
            'TANGGAL_MASUK', 'TANGGAL MASUK', 'TGL_MASUK', 'TGL MASUK',
            'TANGGAL_PELAPORAN', 'TANGGAL PELAPORAN', 'TGL_PELAPORAN', 'TGL PELAPORAN',
            'TANGGAL', 'TGL', 'TIMESTAMP', 'CREATED_AT',
            'tanggalMasuk', 'tanggal_masuk', 'tanggal_pelaporan', 'tanggalPelaporan', 'tanggal', 'createdAt'
          ]
        },
        {
          jenis: 'LAHIR',
          rows: Array.isArray(appData.riwayatMutasiLahir) ? appData.riwayatMutasiLahir : [],
          dateKeys: [
            'TANGGAL_DILAPORKAN', 'TANGGAL DILAPORKAN', 'TGL_DILAPORKAN', 'TGL DILAPORKAN',
            'TANGGAL_PELAPORAN', 'TANGGAL PELAPORAN', 'TGL_PELAPORAN', 'TGL PELAPORAN',
            'TANGGAL_LAHIR', 'TANGGAL LAHIR', 'TGL_LAHIR', 'TGL LAHIR', 'TGL. LAHIR',
            'TANGGAL', 'TGL', 'TIMESTAMP', 'CREATED_AT',
            'tanggalDilaporkan', 'tanggal_dilaporkan', 'tanggal_pelaporan', 'tanggalPelaporan', 'tanggalLahir', 'tanggal_lahir', 'tanggal', 'createdAt'
          ]
        },
        {
          jenis: 'PINDAH KELUAR',
          rows: Array.isArray(appData.pendudukPindah) ? appData.pendudukPindah : [],
          dateKeys: [
            'TANGGAL_PINDAH', 'TANGGAL PINDAH', 'TGL_PINDAH', 'TGL PINDAH', 'TGL PINDAH KELUAR',
            'TANGGAL_PELAPORAN', 'TANGGAL PELAPORAN', 'TGL_PELAPORAN', 'TGL PELAPORAN',
            'TANGGAL', 'TGL', 'TIMESTAMP', 'CREATED_AT',
            'tanggalPindah', 'tanggal_pindah', 'tanggal_pelaporan', 'tanggalPelaporan', 'tanggal', 'createdAt'
          ]
        },
        {
          jenis: 'KEMATIAN',
          rows: Array.isArray(appData.pendudukMeninggal) ? appData.pendudukMeninggal : [],
          dateKeys: [
            'TANGGAL_PELAPORAN', 'TANGGAL PELAPORAN', 'TGL_PELAPORAN', 'TGL PELAPORAN',
            'TANGGAL_MENINGGAL', 'TANGGAL MENINGGAL', 'TGL_MENINGGAL', 'TGL MENINGGAL',
            'TANGGAL_WAFAT', 'TANGGAL WAFAT', 'TGL_WAFAT', 'TGL WAFAT', 'TANGGAL_KEMATIAN', 'TANGGAL KEMATIAN',
            'TANGGAL', 'TGL', 'TIMESTAMP', 'CREATED_AT',
            'tanggal_pelaporan', 'tanggalPelaporan', 'tanggalMeninggal', 'tanggal_meninggal', 'tanggal', 'createdAt'
          ]
        }
      ];

      const seen = new Set();
      const result = [];

      sources.forEach(({ jenis, rows, dateKeys }) => {
        rows.forEach(item => {
          if (!item || typeof item !== 'object') return;
          const nikClean = pickMutasiField(item, ['NIK', 'nik', 'nik_penduduk']).replace(/\D+/g, '');
          const master = (nikClean && byNik.get(nikClean)) || null;
          const rawTgl = pickMutasiDate(item, dateKeys);
          const parsed = parseTanggalMutasiFlex(rawTgl);

          const nama = pickMutasiField(item, ['NAMA', 'nama', 'namaLengkap']) || pickMutasiField(master, ['NAMA', 'nama']) || '-';
          const noKK = pickMutasiField(item, ['KK', 'noKK', 'no_kk']) || pickMutasiField(master, ['KK', 'noKK']) || '-';
          const jk = pickMutasiField(item, ['JENIS KELAMIN', 'jenisKelamin', 'jk']) || pickMutasiField(master, ['JENIS KELAMIN']) || 'LAKI-LAKI';
          const dusun = pickMutasiField(item, ['DUSUN', 'dusun']) || pickMutasiField(master, ['DUSUN']) || '';
          const rtrw = pickMutasiField(item, ['RT/RW', 'rtrw', 'rt_rw']) || pickMutasiField(master, ['RT/RW']) || '';
          const tglPelaporan = parsed ? parsed.display : (rawTgl || '-');

          const dedupKey = `${jenis}|${nikClean || nama.toUpperCase()}|${parsed ? parsed.iso : tglPelaporan}`;
          if (seen.has(dedupKey)) return;
          seen.add(dedupKey);

          result.push({
            jenis_mutasi: jenis,
            tanggal_pelaporan: tglPelaporan,
            tanggal_iso: parsed ? parsed.iso : '',
            year: parsed ? parsed.year : '',
            month: parsed ? parsed.month : '',
            nik: nikClean || '-',
            noKK,
            nama,
            jk,
            dusun,
            rtrw,
            status_pendataan: master ? 'TERDAFTAR AKTIF' : ((jenis === 'PINDAH KELUAR' || jenis === 'KEMATIAN') ? 'TIDAK DI TAB AKTIF' : 'BELUM TERSINKRON'),
            sourceRef: master || item
          });
        });
      });

      result.sort((a, b) => (b.tanggal_iso || '').localeCompare(a.tanggal_iso || ''));
      return result;
    }

    function getFilteredMutasiLaporan() {
      const f = uiState.laporanFilter || {};
      const bulanNorm = f.bulan ? String(f.bulan).trim().padStart(2, '0') : '';
      const tahunNorm = f.tahun ? String(f.tahun).trim() : '';
      return filterByUserScope(getMergedMutasiLaporan()).filter(m => {
        if (tahunNorm && m.year !== tahunNorm) return false;
        if (bulanNorm && m.month !== bulanNorm) return false;
        if (f.dusun && String(m.dusun || '').toUpperCase() !== f.dusun.toUpperCase()) return false;
        if (f.rtrw && String(m.rtrw || '').toUpperCase() !== f.rtrw.toUpperCase()) return false;
        return true;
      });
    }

    function canUserExportLaporan(user = currentUser) {
      if (!user) return false;
      return user.role === 'admin_lengkap' || Boolean(user.canExportLaporan);
    }

    function getFilteredMutasiLaporan() {
      const f = uiState.laporanFilter || {};
      const bulanNorm = f.bulan ? String(f.bulan).trim().padStart(2, '0') : '';
      const tahunNorm = f.tahun ? String(f.tahun).trim() : '';
      return filterByUserScope(getMergedMutasiLaporan()).filter(m => {
        if (tahunNorm && m.year !== tahunNorm) return false;
        if (bulanNorm && m.month !== bulanNorm) return false;
        if (f.dusun && String(m.dusun || '').toUpperCase() !== f.dusun.toUpperCase()) return false;
        if (f.rtrw && String(m.rtrw || '').toUpperCase() !== f.rtrw.toUpperCase()) return false;
        return true;
      });
    }

    function exportLaporanMutasiExcel() {
      try {
        const f = uiState.laporanFilter || {};
        const mutasiList = getFilteredMutasiLaporan();
        const periodeLabel = (f.bulan || f.tahun) ? `Bulan ${f.bulan || 'Semua'} - Tahun ${f.tahun || 'Semua'}` : 'Semua Periode';
        const rowsHtml = mutasiList.map((m, i) => `
          <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td>${escapeHtml(m.jenis_mutasi)}</td>
            <td>${escapeHtml(m.tanggal_pelaporan)}</td>
            <td style="mso-number-format:'\\@';">${escapeHtml(m.nik)}</td>
            <td style="mso-number-format:'\\@';">${escapeHtml(m.noKK)}</td>
            <td>${escapeHtml(m.nama)}</td>
            <td>${escapeHtml(m.dusun)} (${escapeHtml(m.rtrw)})</td>
            <td>${escapeHtml(m.status_pendataan)}</td>
          </tr>`).join('');

        const html = `
          <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
          <head><meta charset="UTF-8"><style>
            body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
            table { border-collapse: collapse; width: 100%; }
            th { background:#065f46; color:#fff; border:1px solid #0f172a; padding:6px 8px; }
            td { border:1px solid #64748b; padding:5px 8px; }
          </style></head>
          <body>
            <h3>LAPORAN REKAP MUTASI PENDUDUK (SINKRON PENDATAAN 2023)</h3>
            <p>Periode: ${escapeHtml(periodeLabel)} | Jumlah Baris: ${mutasiList.length}</p>
            <table>
              <thead>
                <tr>
                  <th>No</th><th>jenis_mutasi</th><th>tanggal_pelaporan</th><th>NIK</th><th>No. KK</th><th>Nama</th><th>Dusun / RT-RW</th><th>Status PENDATAAN 2023</th>
                </tr>
              </thead>
              <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center;">Tidak ada data mutasi.</td></tr>'}</tbody>
            </table>
          </body></html>`;

        const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rekap_mutasi_pendataan_2023_${String(f.tahun || 'semua')}_${String(f.bulan || 'all')}.xls`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (typeof showToast === 'function') showToast('File Excel berhasil diunduh.', 'success');
      } catch (err) {
        console.error(err);
        if (typeof showToast === 'function') showToast('Gagal mengekspor Excel.', 'error');
      }
    }

    function cetakLaporanMutasiBulanan() {
      if (!canUserExportLaporan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk mencetak laporan mutasi.', 'error');
        return;
      }
      const f = uiState.laporanFilter || {};
      const mutasiList = getFilteredMutasiLaporan();
      const periodeLabel = (f.bulan || f.tahun) ? `Bulan ${f.bulan || 'Semua'} / Tahun ${f.tahun || 'Semua'}` : 'Semua Periode';
      const rowsHtml = mutasiList.map((m, i) => `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td><strong>${escapeHtml(m.jenis_mutasi)}</strong></td>
          <td>${escapeHtml(m.tanggal_pelaporan)}</td>
          <td>${escapeHtml(m.nik)}</td>
          <td>${escapeHtml(m.noKK)}</td>
          <td>${escapeHtml(m.nama)}</td>
          <td>${escapeHtml(m.dusun)} (${escapeHtml(m.rtrw)})</td>
          <td>${escapeHtml(m.status_pendataan)}</td>
        </tr>`).join('');

      const win = window.open('', '_blank', 'width=1100,height=750');
      if (!win) {
        if (typeof showToast === 'function') showToast('Pop-up cetak diblokir browser.', 'warning');
        return;
      }
      win.document.open();
      win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Cetak Rekap Mutasi</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: Arial, sans-serif; font-size: 9.5pt; color:#0f172a; }
          table { width:100%; border-collapse:collapse; margin-top:10px; }
          th, td { border:1px solid #334155; padding:5px 7px; }
          th { background:#e2e8f0; text-align:left; }
        </style></head><body>
        <h2 style="margin:0;">LAPORAN REKAP MUTASI PENDUDUK BULANAN</h2>
        <div style="font-size:9pt; color:#475569; margin-top:4px;">Periode: ${escapeHtml(periodeLabel)} | Acuan Aktif: PENDATAAN 2023 | Total Mutasi: ${mutasiList.length}</div>
        <table>
          <thead><tr><th>No</th><th>jenis_mutasi</th><th>tanggal_pelaporan</th><th>NIK</th><th>No. KK</th><th>Nama</th><th>Dusun / RT-RW</th><th>Status PENDATAAN 2023</th></tr></thead>
          <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center;">Tidak ada data mutasi pada periode ini.</td></tr>'}</tbody>
        </table>
      </body></html>`);
      win.document.close();
      setTimeout(() => { win.focus(); win.print(); }, 300);
    }

    function renderLaporanPendudukView() {
      drillDownRegistry = {};
      const data = getFilteredLaporanPenduduk();
      const f = uiState.laporanFilter;
      const wilayahList = Array.isArray(appData?.wilayah) ? appData.wilayah : [];

      const scopeType = String(currentUser?.scopeType || 'ALL').toUpperCase();
      const scopeValues = Array.isArray(currentUser?.scopeValues)
        ? currentUser.scopeValues.map(v => String(v || '').trim().toUpperCase()).filter(Boolean)
        : [];
      const isGlobalScope = !currentUser || currentUser.role === 'admin_lengkap' || scopeType === 'ALL' || scopeValues.includes('ALL');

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

      if (!isGlobalScope && dusunOptions.length === 1) f.dusun = dusunOptions[0];
      if (!isGlobalScope && rtrwOptions.length === 1) f.rtrw = rtrwOptions[0];

      // Inisialisasi checklist laporan (default semua aktif)
      if (!uiState.laporanVisibleKeys || typeof uiState.laporanVisibleKeys !== 'object') {
        uiState.laporanVisibleKeys = {};
        DAFTAR_TABEL_LAPORAN.forEach(t => { uiState.laporanVisibleKeys[t.key] = true; });
      }
      const isVisible = (k) => uiState.laporanVisibleKeys[k] !== false;

      // Daftar Asal Penduduk dinamis dari database
      const asalSet = new Set();
      (appData.pendudukAktif || []).forEach(r => {
        const a = normalizeKategoriLaporan(r['ASAL_PENDUDUK'] || r['ASAL PENDUDUK'], '');
        if (a) asalSet.add(a);
      });
      const asalOptions = Array.from(asalSet).sort((a, b) => a.localeCompare(b, 'id'));

      // 1. Data Penduduk (KK vs Anggota Keluarga) — Sinkron 100% dengan Hitungan Unique No. KK
      const kkMapLaporan = new Map();
      const wargaTanpaKk = [];

      data.forEach(r => {
        const kkClean = String(r['KK'] || '').replace(/^'/, '').trim();
        if (!kkClean || kkClean === '-' || /^0+$/.test(kkClean)) {
          wargaTanpaKk.push(r);
          return;
        }
        if (!kkMapLaporan.has(kkClean)) {
          kkMapLaporan.set(kkClean, []);
        }
        kkMapLaporan.get(kkClean).push(r);
      });

      const listKepalaKeluarga = [];
      const listAnggotaKeluarga = [...wargaTanpaKk];

      kkMapLaporan.forEach(members => {
        let idxKkHead = members.findIndex(m => String(m['SHDK'] || '').trim().toUpperCase().includes('KEPALA'));
        if (idxKkHead === -1) idxKkHead = 0;

        members.forEach((m, idx) => {
          if (idx === idxKkHead) listKepalaKeluarga.push(m);
          else listAnggotaKeluarga.push(m);
        });
      });

      const t1 = [
        { label: 'Kepala Keluarga (KK)', ...countLP(listKepalaKeluarga) },
        { label: 'Anggota Keluarga', ...countLP(listAnggotaKeluarga) }
      ];

      // 2. Status Perkawinan (Dinamis + Kawin Tercatat / Tidak Tercatat masuk ke KAWIN)
      const t2 = buildDynamicCategoryRows(data, 'STATUS PERKAWINAN', {
        normalizer: normalizeStatusKawinLaporan
      });

      // 3. Agama (Dinamis)
      const t3 = buildDynamicCategoryRows(data, 'AGAMA');

      // 4. Pendidikan Terakhir (Dinamis)
      const t4 = buildDynamicCategoryRows(data, 'PENDIDIKAN AKHIR');

      // 5. Pekerjaan (Dinamis)
      const t5 = buildDynamicCategoryRows(data, 'PEKERJAAN');

      // 6. Usia (Rentang Kustom)
      const t6 = uiState.ageRanges.map(rng => ({
        label: rng.label,
        ...countLP(data.filter(r => {
          const u = getEffectiveUmur(r);
          return u >= rng.min && u <= rng.max;
        }))
      }));

      // 7. Pemilih (Kawin Tercatat & Tidak Tercatat ikut terhitung)
      const pemilih17 = data.filter(r => getEffectiveUmur(r) >= 17);
      const pemilihKawin = data.filter(r => {
        const u = getEffectiveUmur(r);
        const st = normalizeStatusKawinLaporan(r['STATUS PERKAWINAN']);
        return u < 17 && (st === 'KAWIN' || st === 'CERAI HIDUP' || st === 'CERAI MATI');
      });
      const t7 = [
        { label: 'Usia >= 17 Tahun', ...countLP(pemilih17) },
        { label: 'Usia < 17 Tahun (Sudah/Pernah Kawin)', ...countLP(pemilihKawin) }
      ];

      // 8. Mutasi Penduduk
      const mutasiFiltered = getFilteredMutasiLaporan();
      const mapMutasiToPseudo = (mList) => mList.map(m => ({
        'NAMA': m.nama,
        'NIK': m.nik,
        'KK': m.noKK,
        'JENIS KELAMIN': m.jk,
        'DUSUN': m.dusun,
        'RT/RW': m.rtrw,
        'jenis_mutasi': m.jenis_mutasi,
        'tanggal_pelaporan': m.tanggal_pelaporan
      }));
      const t8 = [
        { label: 'Pindah Masuk', ...countLP(mapMutasiToPseudo(mutasiFiltered.filter(m => m.jenis_mutasi === 'PINDAH MASUK'))) },
        { label: 'Pindah Keluar', ...countLP(mapMutasiToPseudo(mutasiFiltered.filter(m => m.jenis_mutasi === 'PINDAH KELUAR'))) },
        { label: 'Lahir', ...countLP(mapMutasiToPseudo(mutasiFiltered.filter(m => m.jenis_mutasi === 'LAHIR'))) },
        { label: 'Wafat / Meninggal', ...countLP(mapMutasiToPseudo(mutasiFiltered.filter(m => m.jenis_mutasi === 'KEMATIAN'))) }
      ];

      // 9–19. Laporan Tambahan Dinamis
      const t9  = buildDynamicCategoryRows(data, 'GOLONGAN DARAH');
      const t10 = buildDynamicCategoryRows(data, 'JAMINAN KESEHATAN');
      const t11 = buildDynamicCategoryRows(data, 'JAMSOSTEK');
      const t12 = buildDynamicCategoryRows(data, 'BANTUAN YANG PERNAH DI DAPAT', { splitSemi: true, fallback: 'TIDAK MENDAPAT BANTUAN' });
      const t13 = buildDynamicCategoryRows(data, 'USAHA/TERNAK/IKAN', { splitSemi: true, fallback: 'TIDAK ADA USAHA' });
      const t14 = buildDynamicCategoryRows(data, 'STATUS KEPEMILIKAN RUMAH');
      const t15 = buildDynamicCategoryRows(data, 'SUMBER AIR BERSIH');
      const t16 = buildDynamicCategoryRows(data, 'KEPEMILIKAN JAMBAN');
      const t17 = buildDynamicCategoryRows(data, 'KEPEMILIKAN KENDARAAN RODA 2/3');
      const t18 = buildDynamicCategoryRows(data, 'KEPEMILIKAN KENDARAAN RODA 4/Lebih');
      const t19 = buildDynamicCategoryRows(data, 'DAYA LISTRIK');

      return `
        <div class="space-y-4">
          <!-- Header & Filter Global -->
          <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h1 class="text-xl font-extrabold text-slate-900">Laporan Rekapitulasi Data Penduduk (19 Tabel Statistik)</h1>
                <p class="text-xs text-slate-500">Semua tabel dinamis (otomatis membaca kategori baru & menyatukan beda penulisan). Filter Bulan/Tahun menyaring Tabel #8.</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" onclick="loadFromGasBackend(true)" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center gap-1.5">
                  <i class="fa-solid fa-arrows-rotate"></i> Rekap Ulang (Tarik Cloud)
                </button>
                ${canUserExportLaporan() ? `
                <button type="button" onclick="exportLaporanMutasiExcel()" class="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 inline-flex items-center gap-1.5">
                  <i class="fa-solid fa-file-excel"></i> Ekspor Excel
                </button>
                <button type="button" onclick="cetakLaporanMutasiBulanan()" class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5">
                  <i class="fa-solid fa-print"></i> Cetak Mutasi
                </button>
                ` : ''}
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
              <select onchange="uiState.laporanFilter.bulan=this.value; renderApp();" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">Semua Bulan Mutasi</option>
                ${['01','02','03','04','05','06','07','08','09','10','11','12'].map(b => `<option value="${b}" ${f.bulan === b ? 'selected' : ''}>Bulan ${b}</option>`).join('')}
              </select>
              <input type="number" placeholder="Tahun (mis: 2026)" value="${escapeHtml(f.tahun)}" onchange="uiState.laporanFilter.tahun=this.value; renderApp();"
                class="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              <select onchange="uiState.laporanFilter.asal=this.value; renderApp();" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">Semua Asal Penduduk</option>
                ${asalOptions.map(a => `<option value="${escapeHtml(a)}" ${String(f.asal || '').toUpperCase() === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
              </select>
              <select onchange="uiState.laporanFilter.dusun=this.value; renderApp();" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                ${(isGlobalScope || dusunOptions.length > 1) ? `<option value="">Semua Dusun</option>` : ''}
                ${dusunOptions.map(d => `<option value="${escapeHtml(d)}" ${f.dusun === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
              </select>
              <select onchange="uiState.laporanFilter.rtrw=this.value; renderApp();" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                ${(isGlobalScope || rtrwOptions.length > 1) ? `<option value="">Semua RT/RW</option>` : ''}
                ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}" ${f.rtrw === rt ? 'selected' : ''}>RT/RW ${escapeHtml(rt)}</option>`).join('')}
              </select>
            </div>

            <!-- Panel Checklist Pilihan Laporan -->
            <details class="pt-2 border-t border-slate-100">
              <summary class="cursor-pointer text-xs font-extrabold text-emerald-800 select-none flex items-center justify-between">
                <span><i class="fa-solid fa-list-check mr-1.5"></i> Pilih Laporan yang Ditampilkan</span>
                <span class="text-[11px] font-medium text-slate-500">Klik untuk buka/tutup checklist</span>
              </summary>
              <div class="mt-3 space-y-2.5">
                <div class="flex gap-2">
                  <button type="button" onclick="setAllLaporanVisibleKeys(true)" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-600 hover:text-white">Pilih Semua</button>
                  <button type="button" onclick="setAllLaporanVisibleKeys(false)" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold hover:bg-slate-200">Kosongkan</button>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  ${DAFTAR_TABEL_LAPORAN.map(item => `
                    <label class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-emerald-50/60 cursor-pointer text-[11px] font-semibold text-slate-700">
                      <input type="checkbox" ${isVisible(item.key) ? 'checked' : ''} onchange="toggleLaporanVisibleKey('${item.key}', this.checked)" class="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                      <span class="truncate">${escapeHtml(item.label)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            </details>
          </div>

          <!-- Tata Letak Masonry Rapat 2 Kolom (Tanpa Celah Kosong Panjang) -->
          <div class="columns-1 lg:columns-2 gap-4">
            ${isVisible('penduduk')   ? renderStatTableCard('1. Data Penduduk (KK & Anggota)', t1) : ''}
            ${isVisible('perkawinan') ? renderStatTableCard('2. Status Perkawinan', t2) : ''}
            ${isVisible('agama')      ? renderStatTableCard('3. Agama', t3) : ''}
            ${isVisible('pendidikan') ? renderStatTableCard('4. Pendidikan Terakhir', t4) : ''}
            ${isVisible('pekerjaan')  ? renderStatTableCard('5. Pekerjaan', t5) : ''}
            ${isVisible('usia')       ? renderStatTableCard('6. Kelompok Usia', t6, `<button type="button" onclick="openAturRentangUmurModal()" class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold hover:bg-emerald-600 hover:text-white">Atur Rentang</button>`) : ''}
            ${isVisible('pemilih')    ? renderStatTableCard('7. Potensi Pemilih', t7) : ''}
            ${isVisible('mutasi')     ? renderStatTableCard('8. Mutasi Penduduk', t8) : ''}
            ${isVisible('goldar')     ? renderStatTableCard('9. Golongan Darah', t9) : ''}
            ${isVisible('jamkes')     ? renderStatTableCard('10. Jaminan Kesehatan', t10) : ''}
            ${isVisible('jamsostek')  ? renderStatTableCard('11. Jamsostek', t11) : ''}
            ${isVisible('bantuan')    ? renderStatTableCard('12. Bantuan Yang Pernah Didapat', t12) : ''}
            ${isVisible('usaha')      ? renderStatTableCard('13. Usaha / Ternak / Ikan', t13) : ''}
            ${isVisible('rumah')      ? renderStatTableCard('14. Status Kepemilikan Rumah', t14) : ''}
            ${isVisible('air')        ? renderStatTableCard('15. Sumber Air Bersih', t15) : ''}
            ${isVisible('jamban')     ? renderStatTableCard('16. Kepemilikan Jamban', t16) : ''}
            ${isVisible('roda2')      ? renderStatTableCard('17. Kendaraan Roda 2/3', t17) : ''}
            ${isVisible('roda4')      ? renderStatTableCard('18. Kendaraan Roda 4/Lebih', t18) : ''}
            ${isVisible('listrik')    ? renderStatTableCard('19. Daya Listrik', t19) : ''}
          </div>
        </div>
      `;
    }


