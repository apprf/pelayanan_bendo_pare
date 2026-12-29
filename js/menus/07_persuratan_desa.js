    /*************************************************************************
     * 15. MODUL PERSURATAN DESA (MAIL-MERGE 36 VARIABEL + N1-N4 + ARSIP + KERTAS)
     *************************************************************************/

    function applyDynamicPrintPageCss() {
      const k = (appData && appData.config && appData.config.kertasSurat) || {
        ukuran: 'A4',
        marginTop: 15,
        marginBottom: 15,
        marginLeft: 20,
        marginRight: 15
      };
      const sizes = {
        A4: '210mm 297mm',
        F4: '215mm 330mm',
        Legal: '216mm 356mm',
        Letter: '216mm 279mm'
      };
      const styleEl = document.getElementById('dynamicPrintStyle');
      if (styleEl) {
        styleEl.innerHTML = `
          @page { size: ${sizes[k.ukuran] || '210mm 297mm'}; margin: ${k.marginTop}mm ${k.marginRight}mm ${k.marginBottom}mm ${k.marginLeft}mm; }
          @media screen {
            .surat-page-break {
              page-break-after: always;
              break-after: page;
              border-bottom: 14px solid #e2e8f0;
              margin: 28px -${k.marginRight}mm 28px -${k.marginLeft}mm;
              padding: 0 ${k.marginRight}mm 28px ${k.marginLeft}mm;
              box-shadow: 0 4px 6px -1px rgba(0,0,0,0.08);
            }
            .surat-page-break:last-child {
              border-bottom: none;
              margin-bottom: 0;
              padding-bottom: 0;
              box-shadow: none;
            }
          }
          @media print {
            html, body {
              height: auto !important;
              overflow: visible !important;
              background: #fff !important;
            }
            #printAreaContainer {
              position: static !important;
              display: block !important;
              width: 100% !important;
              height: auto !important;
              overflow: visible !important;
              margin: 0 !important;
              padding: 0 !important;
              transform: none !important;
            }
            .surat-page-break {
              position: relative !important;
              page-break-after: always !important;
              break-after: page !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              display: block !important;
              border: none !important;
              margin: 0 !important;
              padding: 0 !important;
              box-shadow: none !important;
              clear: both !important;
            }
            .surat-page-break:last-child {
              page-break-after: auto !important;
              break-after: auto !important;
            }
          }
        `;
      }
    }

    function getPaperDimensionMm() {
      const ks = (appData && appData.config && appData.config.kertasSurat) || {
        ukuran: 'A4', marginTop: 15, marginRight: 15, marginBottom: 15, marginLeft: 20
      };
      const map = {
        A4: { w: 210, h: 297 },
        F4: { w: 215, h: 330 },
        Legal: { w: 216, h: 356 },
        Letter: { w: 216, h: 279 }
      };
      const dim = map[ks.ukuran] || map.A4;
      return { ...ks, wMm: dim.w, hMm: dim.h, w: `${dim.w}mm`, h: `${dim.h}mm` };
    }

    function scaleLiveSuratPreview() {
      const wrapper = document.getElementById('liveSuratScaleWrapper');
      const paper = document.getElementById('liveSuratPaperPreview');
      if (!wrapper || !paper) return;
      const ks = getPaperDimensionMm();
      // Konversi mm ke px (1mm ≈ 3.7795275591px pada 96dpi)
      const paperPxW = ks.wMm * 3.7795275591;
      const availW = Math.max(260, wrapper.clientWidth - 8);
      const scale = Math.min(1, availW / paperPxW);
      paper.style.transformOrigin = 'top left';
      paper.style.transform = `scale(${scale})`;
      const scaledH = paper.scrollHeight * scale;
      wrapper.style.height = `${Math.max(400, scaledH)}px`;
    }

    function openPreviewSuratFullscreen() {
      const preview = document.getElementById('liveSuratPaperPreview');
      if (!preview) return;
      const existing = document.getElementById('suratFullscreenOverlay');
      if (existing) existing.remove();

      const ks = getPaperDimensionMm();
      const overlay = document.createElement('div');
      overlay.id = 'suratFullscreenOverlay';
      overlay.className = 'fixed inset-0 z-[9999] bg-slate-900/90 flex flex-col';
      overlay.innerHTML = `
        <div class="px-5 py-3 bg-slate-900 border-b border-white/10 flex items-center justify-between text-white shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <i class="fa-solid fa-file-lines text-emerald-400"></i>
            <span class="text-sm font-extrabold truncate">Preview Penuh 100% — Kertas ${escapeHtml(ks.ukuran)} (${ks.w} × ${ks.h})</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" onclick="cetakSuratSekarang()"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition">
              <i class="fa-solid fa-print mr-1"></i> Cetak / PDF
            </button>
            <button type="button" onclick="document.getElementById('suratFullscreenOverlay')?.remove()"
              class="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 text-white flex items-center justify-center transition">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
        <div onclick="if(event.target===this) document.getElementById('suratFullscreenOverlay')?.remove()"
          class="flex-1 overflow-auto p-6 flex justify-center items-start bg-slate-800/70">
          <div style="width:${ks.w}; min-width:${ks.w}; min-height:${ks.h}; padding:${ks.marginTop}mm ${ks.marginRight}mm ${ks.marginBottom}mm ${ks.marginLeft}mm; box-sizing:border-box;"
            class="bg-white shadow-2xl rounded-sm">
            ${preview.innerHTML}
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
    }

    function onSearchPemohonSurat(query) {
      uiState.suratSearchPemohon = query || '';
      const box = document.getElementById('searchPemohonSuratResults');
      if (!box) return;
      const q = String(query || '').trim().toUpperCase();
      if (q.length < 2) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }
      const list = filterByUserScope(appData.pendudukAktif || []).filter(p => {
        const nik = String(p['NIK'] || '').toUpperCase();
        const nama = String(p['NAMA'] || '').toUpperCase();
        return nik.includes(q) || nama.includes(q);
      }).slice(0, 20);

      if (list.length === 0) {
        box.innerHTML = `<div class="p-3 text-xs text-slate-400 text-center">Warga tidak ditemukan. Anda dapat mengisi manual di bawah.</div>`;
        box.classList.remove('hidden');
        return;
      }
      box.innerHTML = list.map(p => `
        <button type="button" onclick="pilihPemohonSurat('${escapeHtml(p['NIK'])}')"
          class="w-full text-left px-3.5 py-2 hover:bg-emerald-50 border-b border-slate-100 last:border-b-0 transition">
          <div class="text-xs font-bold text-slate-900">${escapeHtml(p['NAMA'])}</div>
          <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(p['NIK'])} • ${escapeHtml(p['DUSUN'] || '-')} (${escapeHtml(p['RT/RW'] || '-')})</div>
        </button>
      `).join('');
      box.classList.remove('hidden');
    }

    function pilihPemohonSurat(nik) {
      const w = (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(nik));
      if (!w) return;
      const cfg = (appData && appData.config) || {};
      const alamat = w['DUSUN']
        ? `RT/RW ${w['RT/RW'] || '-'} DSN. ${w['DUSUN']} DS. ${cfg.namaDesa || ''} KEC. ${cfg.kecamatan || ''} KAB. ${cfg.kabupaten || ''}`
        : (w['ALAMAT LENGKAP ASAL'] || '');

      uiState.suratDraft.pemohonNik = String(w['NIK'] || '');
      uiState.suratDraft.pemohonNamaManual = String(w['NAMA'] || '');
      uiState.suratDraft.pemohonOverride = {
        nama: String(w['NAMA'] || ''),
        nik: String(w['NIK'] || ''),
        jk: String(w['JENIS KELAMIN'] || ''),
        tempatLahir: String(w['TEMPAT LAHIR'] || ''),
        tglLahir: String(w['TANGGAL LAHIR'] || ''),
        kewarganegaraan: String(w['KEWARGANEGARAAN'] || 'Indonesia'),
        agama: String(w['AGAMA'] || 'Islam'),
        statusKawin: String(w['STATUS PERKAWINAN'] || ''),
        pekerjaan: String(w['PEKERJAAN'] || ''),
        alamat
      };
      uiState.suratSearchPemohon = `${w['NAMA']} - NIK: ${w['NIK']}`;
      renderApp();
    }

    function updateSuratCustomField(varKey, val) {
      uiState.suratDraft.customFields = uiState.suratDraft.customFields || {};
      uiState.suratDraft.customFields[varKey] = val;
      updateSuratPreviewLive();
    }

    function generateNomorSuratOtomatis(tpl, draftOverride) {
      const d = draftOverride || (typeof uiState !== 'undefined' ? uiState.suratDraft : {}) || {};
      const kode = (tpl && tpl.kodeKlasifikasi) || '470';
      const urutNum = d.noUrut !== undefined && d.noUrut !== ''
        ? String(d.noUrut).replace(/\D/g, '')
        : String((appData.config && appData.config.nomorSuratTerakhir) || 1);
      const urutPad = urutNum.padStart(3, '0');
      const subClean = String(d.subNo || '').trim();
      const urutFinal = subClean ? `${urutPad}.${subClean}` : urutPad;
      const kodeDesa = String(d.kodeDesa !== undefined && d.kodeDesa !== '' ? d.kodeDesa : ((appData.config && appData.config.kodeDesaSurat) || '418.76.06')).trim();
      const thn = String(d.tanggalSurat || new Date().toISOString().slice(0, 10)).slice(0, 4);
      return `${kode} / ${urutFinal} / ${kodeDesa} / ${thn}`;
    }

    function getNextNomorUrutByKode(kodeKlasifikasi, tanggalSurat) {
      const kodeTarget = String(kodeKlasifikasi || '470').trim();
      const tahunTarget = String(tanggalSurat || new Date().toISOString().slice(0, 10)).slice(0, 4);

      // Khusus kode Nikah (474.2) atau template aktif bertanda isNikah:
      // Baca nomor urut lanjutan HANYA dari tab PERNIKAHAN
      const selectedTpl = (appData.templateSurat || []).find(t => t.id === (uiState.suratDraft && uiState.suratDraft.templateId));
      const isNikahMode = kodeTarget === '474.2' || (selectedTpl && isTplFlagTrue(selectedTpl.isNikah) && selectedTpl.kodeKlasifikasi === kodeTarget);

      if (isNikahMode) {
        const nikahPool = Array.isArray(window.__allPernikahanCache) ? window.__allPernikahanCache : [];
        let maxNikah = 0;
        nikahPool.forEach(item => {
          const nomorStr = String(item.nomorUtuh || item.noRegister || '').trim();
          const tglStr = String(item.tglSurat || '').trim();
          const tahunItem = (tglStr.match(/\b(20\d{2})\b/) || [])[1] || (nomorStr.match(/\b(20\d{2})\b/) || [])[1] || '';
          if (tahunItem && tahunItem !== tahunTarget) return;

          let urutVal = parseInt(item.noUtama, 10) || 0;
          if (!urutVal && nomorStr) {
            const m = nomorStr.replace(/\s+/g, '').match(/^[^/]+\/(\d+)(?:\.\d+)?\//);
            if (m) urutVal = parseInt(m[1], 10) || 0;
          }
          if (urutVal > maxNikah) maxNikah = urutVal;
        });
        return String(maxNikah + 1);
      }

      // Baca SEMUA baris RIWAYAT SURAT (termasuk input dari Register & input langsung di Sheet)
      const pool = [];
      if (Array.isArray(window.__allRiwayatSuratCache)) {
        pool.push(...window.__allRiwayatSuratCache);
      } else if (Array.isArray(window.__riwayatPersuratanCache)) {
        pool.push(...window.__riwayatPersuratanCache);
      }
      if (Array.isArray(appData?.arsipSurat)) {
        pool.push(...appData.arsipSurat);
      }

      let maxUrut = 0;
      pool.forEach(item => {
        const nomorStr = String(item.nomorUtuh || item.nomorSurat || '').trim();
        const nomorNoSpace = nomorStr.replace(/\s+/g, '');
        const kodeItem = String(item.kodeSurat || '').trim();
        const tglStr = String(item.tglSurat || item.tanggalSurat || '').trim();
        const tahunItem = (tglStr.match(/\b(20\d{2})\b/) || [])[1] || (nomorStr.match(/\b(20\d{2})\b/) || [])[1] || '';

        const matchKode = kodeItem === kodeTarget || nomorNoSpace.startsWith(kodeTarget + '/');
        const matchTahun = !tahunItem || tahunItem === tahunTarget;
        if (!matchKode || !matchTahun) return;

        let urutVal = parseInt(item.noUtama, 10) || 0;
        if (!urutVal && nomorNoSpace) {
          const m = nomorNoSpace.match(/^[^/]+\/(\d+)(?:\.\d+)?\//);
          if (m) urutVal = parseInt(m[1], 10) || 0;
        }
        if (urutVal > maxUrut) maxUrut = urutVal;
      });

      return String(maxUrut + 1);
    }

    function getDaftarPejabatDesaOptions() {
      const cfg = (appData && appData.config) || {};
      const list = [];
      const seen = new Set();
      const pushPejabat = (nama, jabatan) => {
        const n = String(nama || '').trim();
        if (!n) return;
        const key = n.toUpperCase();
        if (seen.has(key)) return;
        seen.add(key);
        list.push({ nama: n, jabatan: String(jabatan || '').trim() });
      };

      if (Array.isArray(cfg.daftarPejabatTtd)) {
        cfg.daftarPejabatTtd.forEach(p => pushPejabat(p.nama, p.jabatan));
      }
      if (Array.isArray(appData.strukturDesa)) {
        appData.strukturDesa.forEach(s => pushPejabat(s.nama, s.jabatan));
      }
      return list;
    }

    function getBlokPejabatTtd(tpl, draft) {
      const cfg = (appData && appData.config) || {};
      const namaDesa = cfg.namaDesa || 'BENDO';
      const jenis = draft.jenisTtd || 'Kepala Desa';
      const jabAn = String(draft.jabatanAnTtd || 'Kasi Pemerintahan').trim();
      const namaPejabat = String(draft.namaPejabatTtd || (tpl && tpl.pejabat1Nama) || 'H. SUPARMAN, S.Sos').trim();

      let baris1 = `${jenis} ${namaDesa}`;
      let baris2 = '';
      if (jenis === 'a.n. Kepala Desa') {
        baris1 = `a.n. Kepala Desa ${namaDesa}`;
        baris2 = jabAn;
      }
      return { baris1, baris2, namaPejabat };
    }

    function extractCustomVarsFromTemplate(tpl) {
      if (!tpl || !tpl.isiHtml) return [];
      builtInVars = new Set([
        '{{NAMA}}', '{{NIK}}', '{{NO_KK}}', '{{TEMPAT_LAHIR}}', '{{TANGGAL_LAHIR}}', '{{TTL}}',
        '{{JENIS_KELAMIN}}', '{{KEWARGANEGARAAN}}', '{{UMUR}}', '{{AGAMA}}', '{{STATUS_PERKAWINAN}}', '{{PEKERJAAN}}',
        '{{PENDIDIKAN}}', '{{GOLONGAN_DARAH}}', '{{SHDK}}', '{{NAMA_AYAH}}', '{{NAMA_IBU}}',
        '{{DUSUN}}', '{{RT_RW}}', '{{ALAMAT_DOMISILI}}', '{{ALAMAT}}', '{{NO_HP}}', '{{STATUS_KEPENDUDUKAN}}',
        '{{NOMOR_SURAT}}', '{{TANGGAL_SURAT}}', '{{TAHUN_SURAT}}', '{{KEPERLUAN}}', '{{KETERANGAN}}',
        '{{NAMA_DESA}}', '{{KECAMATAN}}', '{{KABUPATEN}}', '{{KODE_KEMENDAGRI}}',
        '{{NAMA_KADES}}', '{{NIP_KADES}}', '{{JABATAN_TTD}}', '{{JABATAN_TTD_BARIS1}}', '{{JABATAN_TTD_BARIS2}}',
        '{{CALON_NAMA}}', '{{CALON_NIK}}', '{{CALON_TTL}}', '{{CALON_AGAMA}}',
        '{{CALON_PEKERJAAN}}', '{{CALON_ALAMAT}}', '{{NAMA_AYAH_CALON}}', '{{NAMA_IBU_CALON}}'
      ]);
      const matches = String(tpl.isiHtml).match(/\{\{[A-Z0-9_]+\}\}/g) || [];
      return [...new Set(matches.filter(v => !builtInVars.has(v)))];
    }

    function compileMailMergeHtml(tpl, draft) {
      try {
        if (!tpl) return '<div class="p-8 text-slate-400">Pilih template surat terlebih dahulu.</div>';
        const cfg = (appData && appData.config) || {};
        const warga = draft.pemohonNik
          ? ((appData.pendudukAktif || []).find(r => String(r['NIK']) === String(draft.pemohonNik)) || {})
          : {};
        const ov = draft.pemohonOverride || {};

        const namaVal = ov.nama !== undefined ? ov.nama : (warga['NAMA'] || draft.pemohonNamaManual || '-');
        const nikVal = ov.nik !== undefined ? ov.nik : (warga['NIK'] || draft.pemohonNik || '-');
        const jkVal = ov.jk !== undefined ? ov.jk : (warga['JENIS KELAMIN'] || '-');
        const tempatLahirVal = ov.tempatLahir !== undefined ? ov.tempatLahir : (warga['TEMPAT LAHIR'] || '');
        const tglLahirVal = ov.tglLahir !== undefined ? ov.tglLahir : (warga['TANGGAL LAHIR'] || '');
        const ttlVal = (tempatLahirVal || tglLahirVal)
          ? [tempatLahirVal, tglLahirVal ? formatTanggalIndo(tglLahirVal) : ''].filter(Boolean).join(', ')
          : '-';
        const kwnVal = ov.kewarganegaraan !== undefined ? ov.kewarganegaraan : (warga['KEWARGANEGARAAN'] || 'Indonesia');
        const agamaVal = ov.agama !== undefined ? ov.agama : (warga['AGAMA'] || 'Islam');
        const statusKawinVal = ov.statusKawin !== undefined ? ov.statusKawin : (warga['STATUS PERKAWINAN'] || '-');
        const pekerjaanVal = ov.pekerjaan !== undefined ? ov.pekerjaan : (warga['PEKERJAAN'] || '-');
        const alamatDefault = warga['DUSUN']
          ? `RT/RW ${warga['RT/RW'] || '-'} DSN. ${warga['DUSUN']} DS. ${cfg.namaDesa || ''} KEC. ${cfg.kecamatan || ''} KAB. ${cfg.kabupaten || ''}`
          : (warga['ALAMAT LENGKAP ASAL'] || '-');
        const alamatVal = ov.alamat !== undefined ? ov.alamat : alamatDefault;

        const umur = tglLahirVal ? calculateAge(tglLahirVal) : (warga['Umur'] || '-');
        const nomorLengkap = generateNomorSuratOtomatis(tpl, draft);
        const ttd = getBlokPejabatTtd(tpl, draft);

        const mapVars = {
          '{{NAMA}}': namaVal || '........................................',
          '{{NIK}}': nikVal || '........................................',
          '{{NO_KK}}': warga['KK'] || '-',
          '{{TEMPAT_LAHIR}}': tempatLahirVal || '-',
          '{{TANGGAL_LAHIR}}': tglLahirVal ? formatTanggalIndo(tglLahirVal) : '-',
          '{{TTL}}': ttlVal,
          '{{JENIS_KELAMIN}}': jkVal || '-',
          '{{KEWARGANEGARAAN}}': kwnVal || 'Indonesia',
          '{{UMUR}}': `${umur} Tahun`,
          '{{AGAMA}}': agamaVal || '-',
          '{{STATUS_PERKAWINAN}}': statusKawinVal || '-',
          '{{PEKERJAAN}}': pekerjaanVal || '-',
          '{{PENDIDIKAN}}': warga['PENDIDIKAN AKHIR'] || '-',
          '{{GOLONGAN_DARAH}}': warga['GOLONGAN DARAH'] || '-',
          '{{SHDK}}': warga['SHDK'] || '-',
          '{{NAMA_AYAH}}': warga['NAMA AYAH'] || '-',
          '{{NAMA_IBU}}': warga['NAMA IBU'] || '-',
          '{{DUSUN}}': warga['DUSUN'] || '-',
          '{{RT_RW}}': warga['RT/RW'] || '-',
          '{{ALAMAT_DOMISILI}}': alamatVal || '-',
          '{{ALAMAT}}': alamatVal || '-',
          '{{NO_HP}}': warga['NO. HP'] || '-',
          '{{STATUS_KEPENDUDUKAN}}': warga['STATUS KEPENDUDUKAN'] || 'AKTIF',
          '{{NOMOR_SURAT}}': nomorLengkap,
          '{{TANGGAL_SURAT}}': formatTanggalIndo(draft.tanggalSurat),
          '{{TAHUN_SURAT}}': (draft.tanggalSurat || new Date().toISOString()).slice(0, 4),
          '{{KEPERLUAN}}': draft.keperluan || '........................................',
          '{{KETERANGAN}}': draft.keterangan || '',
          '{{NAMA_DESA}}': cfg.namaDesa || '',
          '{{KECAMATAN}}': cfg.kecamatan || '',
          '{{KABUPATEN}}': cfg.kabupaten || '',
          '{{KODE_KEMENDAGRI}}': cfg.kodeKemendagri || '',
          '{{NAMA_KADES}}': ttd.namaPejabat,
          '{{NIP_KADES}}': tpl.pejabat1Nip || '',
          '{{JABATAN_TTD}}': ttd.baris2 ? `${ttd.baris1}<br>${ttd.baris2}` : ttd.baris1,
          '{{JABATAN_TTD_BARIS1}}': ttd.baris1,
          '{{JABATAN_TTD_BARIS2}}': ttd.baris2,
          '{{CALON_NAMA}}': draft.calonNama || '-',
          '{{CALON_NIK}}': draft.calonNik || '-',
          '{{CALON_TTL}}': draft.calonTtl || '-',
          '{{CALON_AGAMA}}': draft.calonAgama || '-',
          '{{CALON_PEKERJAAN}}': draft.calonPekerjaan || '-',
          '{{CALON_ALAMAT}}': draft.calonAlamat || '-',
          '{{NAMA_AYAH_CALON}}': draft.calonNamaAyah || '-',
          '{{NAMA_IBU_CALON}}': draft.calonNamaIbu || '-'
        };

        const customFields = draft.customFields || {};
        extractCustomVarsFromTemplate(tpl).forEach(v => {
          mapVars[v] = customFields[v] || '....................';
        });

        let body = tpl.isiHtml || '';
        Object.keys(mapVars).forEach(k => {
          const valToInject = (k === '{{JABATAN_TTD}}') ? mapVars[k] : escapeHtml(mapVars[k]);
          body = body.split(k).join(valToInject);
        });

        const showKop = (tpl.tampilkanKop === undefined || tpl.tampilkanKop === null || String(tpl.tampilkanKop).trim() === '')
          ? true
          : isTplFlagTrue(tpl.tampilkanKop);
        const kopBannerFinal = tpl.kopGambarUrl || cfg.kopGambarGlobalUrl || '';
        const kopFont = cfg.kopFontFamily || 'Times New Roman';
        const kopBorder = cfg.kopBorderStyle || '3px double #000';
        const kopSize12 = cfg.kopSize12 || 13;
        const kopSize3 = cfg.kopSize3 || 16;
        const kopHtml = !showKop
          ? ''
          : (tpl.kopMode === 'gambar' && kopBannerFinal
            ? `<div style="margin-bottom:12px;"><img src="${escapeHtml(resolveDriveImageUrl(kopBannerFinal))}" style="width:100%; max-height:130px; object-fit:contain;" /></div>`
            : `
              <table style="width:100%; border-collapse:collapse; border-bottom:${escapeHtml(kopBorder)}; margin-bottom:14px; font-family:'${escapeHtml(kopFont)}', serif; line-height:1.25;">
                <tr>
                  ${cfg.logoDesa ? `<td style="width:76px; vertical-align:middle; padding-bottom:8px;"><img src="${escapeHtml(resolveDriveImageUrl(cfg.logoDesa))}" style="width:68px; height:68px; object-fit:contain; display:block;" /></td>` : ''}
                  <td style="text-align:center; vertical-align:middle; padding-bottom:8px;">
                    <div style="font-size:${kopSize12}pt; font-weight:bold; letter-spacing:0.5px; margin:0; line-height:1.2;">${escapeHtml(cfg.kopBaris1 || ('PEMERINTAH KABUPATEN ' + (cfg.kabupaten || '')))}</div>
                    <div style="font-size:${kopSize12}pt; font-weight:bold; letter-spacing:0.5px; margin:0; line-height:1.2;">${escapeHtml(cfg.kopBaris2 || ('KECAMATAN ' + (cfg.kecamatan || '')))}</div>
                    <div style="font-size:${kopSize3}pt; font-weight:bold; letter-spacing:1px; margin:0; line-height:1.25;">${escapeHtml(cfg.kopBaris3 || ('KANTOR DESA ' + (cfg.namaDesa || '')))}</div>
                    <div style="font-size:9pt; font-style:italic; margin:2px 0 0 0; line-height:1.2;">${escapeHtml(cfg.kopBaris4 || (cfg.alamatKantor || ''))}</div>
                    ${cfg.kopBaris5 ? `<div style="font-size:8.5pt; margin:1px 0 0 0; line-height:1.2;">${escapeHtml(cfg.kopBaris5)}</div>` : ''}
                  </td>
                  ${cfg.logoDesa ? `<td style="width:76px; padding-bottom:8px;"></td>` : ''}
                </tr>
              </table>
            `);

        const p2Nama = (tpl.pejabat2Nama || '{{NAMA}}').replace('{{NAMA}}', mapVars['{{NAMA}}']);
        const rawLh = String(tpl.lineHeight || '1.5').replace(',', '.').trim();
        let safeLh = parseFloat(rawLh);
        if (isNaN(safeLh) || safeLh <= 0) safeLh = 1.5;
        if (safeLh >= 10 && safeLh < 100) safeLh = safeLh / 10; // Koreksi 15 -> 1.5
        if (safeLh >= 100) safeLh = safeLh / 100;               // Koreksi 150 -> 1.5
        if (safeLh > 2.5) safeLh = 1.5;                         // Batas aman maksimal
        const ttdHtml = tpl.ttdLayout === 'none'
          ? ''
          : (tpl.ttdLayout === 'double'
            ? `
              <table style="width:100%; margin-top:24px; text-align:center; font-size:${tpl.fontSizePt || 12}pt; border-collapse:collapse;">
                <tr>
                  <td style="width:50%; vertical-align:top;">
                    <div>&nbsp;</div>
                    <div>${escapeHtml(tpl.pejabat2Jabatan || 'Yang bersangkutan,')}</div>
                    <div style="height:64px;"></div>
                    <div><b><u>${escapeHtml(p2Nama)}</u></b></div>
                  </td>
                  <td style="width:50%; vertical-align:top;">
                    <div>${escapeHtml(cfg.namaDesa || '')}, ${escapeHtml(formatTanggalIndo(draft.tanggalSurat))}</div>
                    <div>${ttd.baris2 ? `${escapeHtml(ttd.baris1)}<br>${escapeHtml(ttd.baris2)}` : escapeHtml(ttd.baris1)}</div>
                    <div style="height:64px;"></div>
                    <div><b><u>${escapeHtml(ttd.namaPejabat)}</u></b></div>
                    ${tpl.pejabat1Nip ? `<div>NIP. ${escapeHtml(tpl.pejabat1Nip)}</div>` : ''}
                  </td>
                </tr>
              </table>
            `
            : `
              <div style="width:48%; margin-left:52%; margin-top:24px; text-align:center; font-size:${tpl.fontSizePt || 12}pt;">
                <div>${escapeHtml(cfg.namaDesa || '')}, ${escapeHtml(formatTanggalIndo(draft.tanggalSurat))}</div>
                <div>${ttd.baris2 ? `${escapeHtml(ttd.baris1)}<br>${escapeHtml(ttd.baris2)}` : escapeHtml(ttd.baris1)}</div>
                <div style="height:64px;"></div>
                <div><b><u>${escapeHtml(ttd.namaPejabat)}</u></b></div>
                ${tpl.pejabat1Nip ? `<div>NIP. ${escapeHtml(tpl.pejabat1Nip)}</div>` : ''}
              </div>
            `);

        return `
          <div style="font-family:'${escapeHtml(tpl.fontFamily || 'Times New Roman')}', serif; font-size:${tpl.fontSizePt || 12}pt; line-height:${safeLh}; color:#000; text-align:${escapeHtml(tpl.textAlign || 'justify')};">
            ${kopHtml}
            ${body}
            ${ttdHtml}
          </div>
        `;
      } catch (err) {
        return `<div style="padding:16px; color:#b91c1c; background:#fef2f2; border:1px solid #fecaca;">Gagal merender pratinjau surat: ${escapeHtml(err.message)}</div>`;
      }
    }

    function onSearchCalonSurat(query) {
      uiState.suratSearchCalon = query || '';
      const box = document.getElementById('searchCalonSuratResults');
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
        box.innerHTML = `<div class="p-3 text-xs text-slate-400 text-center">Warga tidak ditemukan. Anda dapat mengisi data calon secara manual.</div>`;
        box.classList.remove('hidden');
        return;
      }
      box.innerHTML = list.map(p => `
        <button type="button" onclick="pilihCalonSurat('${escapeHtml(p['NIK'])}')"
          class="w-full text-left px-3.5 py-2 hover:bg-rose-50 border-b border-slate-100 last:border-b-0 transition">
          <div class="text-xs font-bold text-slate-900">${escapeHtml(p['NAMA'])}</div>
          <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(p['NIK'])} • ${escapeHtml(p['DUSUN'] || '-')} (${escapeHtml(p['RT/RW'] || '-')})</div>
        </button>
      `).join('');
      box.classList.remove('hidden');
    }

    function pilihCalonSurat(nik) {
      const w = (appData.pendudukAktif || []).find(p => String(p['NIK']) === String(nik));
      if (!w) return;
      const cfg = (appData && appData.config) || {};
      const alamat = w['DUSUN']
        ? `RT/RW ${w['RT/RW'] || '-'} DSN. ${w['DUSUN']} DS. ${cfg.namaDesa || ''} KEC. ${cfg.kecamatan || ''} KAB. ${cfg.kabupaten || ''}`
        : (w['ALAMAT LENGKAP ASAL'] || '');
      const ttl = [w['TEMPAT LAHIR'] || '', w['TANGGAL LAHIR'] ? formatTanggalIndo(w['TANGGAL LAHIR']) : ''].filter(Boolean).join(', ');

      uiState.suratDraft.calonNama = String(w['NAMA'] || '').toUpperCase();
      uiState.suratDraft.calonNik = String(w['NIK'] || '');
      uiState.suratDraft.calonTtl = ttl;
      uiState.suratDraft.calonAgama = String(w['AGAMA'] || 'ISLAM').toUpperCase();
      uiState.suratDraft.calonPekerjaan = String(w['PEKERJAAN'] || '').toUpperCase();
      uiState.suratDraft.calonAlamat = alamat;
      uiState.suratDraft.calonNamaAyah = String(w['NAMA AYAH'] || '').toUpperCase();
      uiState.suratDraft.calonNamaIbu = String(w['NAMA IBU'] || '').toUpperCase();
      uiState.suratSearchCalon = `${w['NAMA']} - NIK: ${w['NIK']}`;
      renderApp();
    }

    function resetCalonSurat() {
      uiState.suratDraft.calonNama = '';
      uiState.suratDraft.calonNik = '';
      uiState.suratDraft.calonTtl = '';
      uiState.suratDraft.calonAgama = 'ISLAM';
      uiState.suratDraft.calonPekerjaan = '';
      uiState.suratDraft.calonAlamat = '';
      uiState.suratDraft.calonNamaAyah = '';
      uiState.suratDraft.calonNamaIbu = '';
      uiState.suratSearchCalon = '';
      renderApp();
    }

    function resetPemohonSurat() {
      uiState.suratDraft.pemohonNik = '';
      uiState.suratDraft.pemohonNamaManual = '';
      uiState.suratDraft.pemohonOverride = { kewarganegaraan: 'Indonesia', agama: 'Islam' };
      uiState.suratSearchPemohon = '';
      renderApp();
    }

    function updatePemohonOverride(key, val) {
      uiState.suratDraft.pemohonOverride = uiState.suratDraft.pemohonOverride || {};
      uiState.suratDraft.pemohonOverride[key] = val;
      if (key === 'nama') uiState.suratDraft.pemohonNamaManual = val;
      updateSuratPreviewLive();
    }

    function isTplFlagTrue(val) {
      if (val === true || val === 1) return true;
      const s = String(val || '').trim().toUpperCase();
      return s === 'TRUE' || s === '1' || s === 'YA' || s === 'YES';
    }

    function updateSuratNomorField(key, val) {
      uiState.suratDraft[key] = val;
      const selectedTpl = (appData.templateSurat || []).find(t => t.id === uiState.suratDraft.templateId) || (appData.templateSurat || [])[0];
      const previewEl = document.getElementById('suratNomorLengkapPreview');
      if (previewEl) {
        previewEl.value = generateNomorSuratOtomatis(selectedTpl, uiState.suratDraft);
      }
      updateSuratPreviewLive();
    }

    function onChangePejabatNamaDropdown(val) {
      uiState.suratDraft.namaPejabatTtd = val;
      const list = getDaftarPejabatDesaOptions();
      const found = list.find(p => p.nama === val);
      if (found && found.jabatan && uiState.suratDraft.jenisTtd === 'a.n. Kepala Desa') {
        uiState.suratDraft.jabatanAnTtd = found.jabatan;
        const jabEl = document.getElementById('suratJabatanAnInput');
        if (jabEl) jabEl.value = found.jabatan;
      }
      updateSuratPreviewLive();
    }

    function updateSuratPreviewLive() {
      const tpl = (appData.templateSurat || []).find(t => t.id === uiState.suratDraft.templateId);
      const previewEl = document.getElementById('liveSuratPaperPreview');
      if (previewEl) {
        previewEl.innerHTML = compileMailMergeHtml(tpl, uiState.suratDraft);
        requestAnimationFrame(scaleLiveSuratPreview);
      }
    }

    function renderPersuratanPage() {
      try {
        if (!['buat', 'arsip', 'kertas'].includes(uiState.suratSubTab)) {
          uiState.suratSubTab = 'buat';
        }
        if (!uiState.suratDraft) {
          uiState.suratDraft = {
            templateId: '',
            tanggalSurat: new Date().toISOString().slice(0, 10),
            pemohonNik: '',
            pemohonNamaManual: '',
            pemohonOverride: { kewarganegaraan: 'Indonesia', agama: 'Islam' },
            customFields: {}
          };
        }
        if (!appData.config) appData.config = {};
        if (!appData.config.kertasSurat) {
          appData.config.kertasSurat = { ukuran: 'A4', marginTop: 15, marginBottom: 15, marginLeft: 20, marginRight: 15 };
        }
        applyDynamicPrintPageCss();

        const allTemplates = Array.isArray(appData.templateSurat) ? appData.templateSurat : [];
        const activeTemplates = allTemplates.filter(t => t.aktif !== false && String(t.aktif || '').trim().toUpperCase() !== 'FALSE');
        if (!uiState.suratDraft.templateId && activeTemplates.length > 0) {
          uiState.suratDraft.templateId = activeTemplates[0].id;
          uiState.suratDraft.nomorSurat = generateNomorSuratOtomatis(activeTemplates[0]);
        }
        const selectedTpl = activeTemplates.find(t => t.id === uiState.suratDraft.templateId) || activeTemplates[0] || null;
        const isNikahTpl = selectedTpl ? isTplFlagTrue(selectedTpl.isNikah) : false;
        const customVars = selectedTpl ? extractCustomVarsFromTemplate(selectedTpl) : [];
        const ov = uiState.suratDraft.pemohonOverride = uiState.suratDraft.pemohonOverride || { kewarganegaraan: 'Indonesia', agama: 'Islam' };
        if (uiState.suratDraft.noUrut === undefined) {
          uiState.suratDraft.noUrut = String((appData.config && appData.config.nomorSuratTerakhir) || 1);
        }
        if (uiState.suratDraft.kodeDesa === undefined) {
          uiState.suratDraft.kodeDesa = (appData.config && appData.config.kodeDesaSurat) || '418.76.06';
        }
        if (!uiState.suratDraft.jenisTtd) uiState.suratDraft.jenisTtd = 'Kepala Desa';
        if (!uiState.suratDraft.namaPejabatTtd && selectedTpl) uiState.suratDraft.namaPejabatTtd = selectedTpl.pejabat1Nama || '';
        const pejabatOptions = getDaftarPejabatDesaOptions();
        uiState.suratDraft.customFields = uiState.suratDraft.customFields || {};

        const countArsipPersuratan = getFilteredArsipPersuratanBase().length;

        setTimeout(() => {
          if (uiState.suratSubTab === 'buat') scaleLiveSuratPreview();
        }, 50);

        return `
          <div class="space-y-5">
            <!-- Navigasi Sub-Tab Persuratan -->
            <div class="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs w-fit">
              <button type="button" onclick="uiState.suratSubTab='buat'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold transition ${uiState.suratSubTab === 'buat' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">
                <i class="fa-solid fa-file-pen mr-1.5"></i>Buat Surat
              </button>
              <button type="button" onclick="uiState.suratSubTab='arsip'; renderApp(); syncArsipPersuratanDariSheet(true);"
                class="px-4 py-2 rounded-xl text-xs font-bold transition ${uiState.suratSubTab === 'arsip' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">
                <i class="fa-solid fa-box-archive mr-1.5"></i>Arsip Surat (${countArsipPersuratan})
              </button>
              <button type="button" onclick="uiState.suratSubTab='kertas'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold transition ${uiState.suratSubTab === 'kertas' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">
                <i class="fa-solid fa-print mr-1.5"></i>Ukuran Kertas
              </button>
            </div>

            ${uiState.suratSubTab === 'buat' ? `
              <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <!-- Form Input Kiri (5 Kolom) -->
                <div class="xl:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                  <!-- 1. Pilih Template Jenis Surat -->
                  <div>
                    <label class="block text-xs font-extrabold text-slate-800 mb-1.5">1. Pilih Template Jenis Surat * (Bisa Ketik / Pilih)</label>
                    <div class="flex gap-2">
                      <input id="suratTemplateSearchInput" type="text" list="listTemplateSuratDesa"
                        value="${escapeHtml(selectedTpl ? selectedTpl.nama : '')}"
                        oninput="onTypeSearchSuratTemplate(this.value)"
                        onchange="onTypeSearchSuratTemplate(this.value)"
                        placeholder="Ketik nama atau kode jenis surat..."
                        autocomplete="off"
                        class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white focus:ring-2 focus:ring-emerald-500" />
                      ${selectedTpl ? `
                        <button type="button" onclick="const el=document.getElementById('suratTemplateSearchInput'); if(el){el.value=''; el.focus();}"
                          title="Kosongkan untuk cari cepat"
                          class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">
                          <i class="fa-solid fa-xmark"></i>
                        </button>
                      ` : ''}
                    </div>
                    <datalist id="listTemplateSuratDesa">
                      ${activeTemplates.map(t => `<option value="${escapeHtml(t.nama)}">${escapeHtml(t.kodeKlasifikasi || '')}</option>`).join('')}
                    </datalist>
                  </div>

                  <!-- 2. NOMOR SURAT -->
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div class="text-xs font-extrabold text-slate-800"><i class="fa-solid fa-hashtag text-emerald-600 mr-1"></i> 2. Nomor & Tanggal Surat</div>
                    <div class="grid grid-cols-2 gap-2.5">
                      <div>
                        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Kode Desa (Edit)</label>
                        <input type="text" value="${escapeHtml(uiState.suratDraft.kodeDesa || '418.76.06')}"
                          oninput="updateSuratNomorField('kodeDesa', this.value)"
                          class="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Tanggal Surat *</label>
                        <input type="date" value="${escapeHtml(uiState.suratDraft.tanggalSurat)}"
                          oninput="updateSuratNomorField('tanggalSurat', this.value)"
                          class="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Nomor Urut</label>
                        <input type="text" value="${escapeHtml(uiState.suratDraft.noUrut || '')}"
                          oninput="updateSuratNomorField('noUrut', this.value)"
                          placeholder="001"
                          class="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Sub Nomor (Opsional)</label>
                        <input type="text" value="${escapeHtml(uiState.suratDraft.subNo || '')}"
                          oninput="updateSuratNomorField('subNo', this.value)"
                          placeholder="Cth: 1"
                          class="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white" />
                      </div>
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Preview Nomor Lengkap</label>
                      <input id="suratNomorLengkapPreview" type="text" readonly
                        value="${escapeHtml(generateNomorSuratOtomatis(selectedTpl, uiState.suratDraft))}"
                        class="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 text-xs font-mono font-bold" />
                    </div>
                  </div>

                  <!-- 3. PEJABAT YANG MENANDATANGANI -->
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div class="text-xs font-extrabold text-slate-800"><i class="fa-solid fa-signature text-emerald-600 mr-1"></i> 3. Pejabat Penandatangan</div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Jenis Penandatangan</label>
                      <select onchange="uiState.suratDraft.jenisTtd=this.value; renderApp();"
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold">
                        ${['Kepala Desa', 'Pj. Kepala Desa', 'Plt. Kepala Desa', 'a.n. Kepala Desa'].map(j => `
                          <option value="${j}" ${uiState.suratDraft.jenisTtd === j ? 'selected' : ''}>${j}</option>
                        `).join('')}
                      </select>
                    </div>
                    ${uiState.suratDraft.jenisTtd === 'a.n. Kepala Desa' ? `
                      <div>
                        <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Jabatan yang Tanda Tangan *</label>
                        <input id="suratJabatanAnInput" type="text" value="${escapeHtml(uiState.suratDraft.jabatanAnTtd || 'Kasi Pemerintahan')}"
                          oninput="uiState.suratDraft.jabatanAnTtd=this.value; updateSuratPreviewLive();"
                          placeholder="Contoh: Kasi Pemerintahan / Sekretaris Desa"
                          class="w-full px-3 py-2 rounded-lg border border-amber-300 bg-amber-50/40 text-xs" />
                      </div>
                    ` : ''}
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-0.5">Nama Pejabat (Pilih / Ketik Manual)</label>
                      <input type="text" list="listPejabatTtdDesa" value="${escapeHtml(uiState.suratDraft.namaPejabatTtd || '')}"
                        oninput="onChangePejabatNamaDropdown(this.value)"
                        placeholder="Pilih dari daftar atau ketik nama pejabat..."
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold bg-white" />
                      <datalist id="listPejabatTtdDesa">
                        ${pejabatOptions.map(p => `<option value="${escapeHtml(p.nama)}">${escapeHtml(p.jabatan)}</option>`).join('')}
                      </datalist>
                    </div>
                  </div>

                  <!-- 4. DATA PEMOHON -->
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div class="text-xs font-extrabold text-slate-800"><i class="fa-solid fa-user text-emerald-600 mr-1"></i> 4. Data Pemohon</div>
                    <div class="relative">
                      <div class="flex gap-2">
                        <input type="text"
                          value="${escapeHtml(uiState.suratSearchPemohon || '')}"
                          oninput="onSearchPemohonSurat(this.value)"
                          placeholder="Cari NIK atau Nama warga..."
                          autocomplete="off"
                          class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-emerald-500" />
                        ${uiState.suratDraft.pemohonNik ? `
                          <button type="button" onclick="resetPemohonSurat()"
                            class="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300 whitespace-nowrap">
                            <i class="fa-solid fa-xmark mr-1"></i> Reset
                          </button>
                        ` : ''}
                      </div>
                      <div id="searchPemohonSuratResults" class="hidden absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto"></div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div class="sm:col-span-2">
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Nama Lengkap</label>
                        <input type="text" value="${escapeHtml(ov.nama || '')}" oninput="updatePemohonOverride('nama', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">NIK / Nomor KTP</label>
                        <input type="text" value="${escapeHtml(ov.nik || '')}" oninput="updatePemohonOverride('nik', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Jenis Kelamin</label>
                        <input type="text" value="${escapeHtml(ov.jk || '')}" oninput="updatePemohonOverride('jk', this.value)"
                          placeholder="Laki-laki / Perempuan" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Tempat Lahir</label>
                        <input type="text" value="${escapeHtml(ov.tempatLahir || '')}" oninput="updatePemohonOverride('tempatLahir', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Tanggal Lahir</label>
                        <input type="text" value="${escapeHtml(ov.tglLahir || '')}" oninput="updatePemohonOverride('tglLahir', this.value)"
                          placeholder="DD/MM/YYYY atau YYYY-MM-DD" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Kewarganegaraan</label>
                        <input type="text" value="${escapeHtml(ov.kewarganegaraan || 'Indonesia')}" oninput="updatePemohonOverride('kewarganegaraan', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Agama</label>
                        <input type="text" value="${escapeHtml(ov.agama || 'Islam')}" oninput="updatePemohonOverride('agama', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Status Perkawinan</label>
                        <input type="text" value="${escapeHtml(ov.statusKawin || '')}" oninput="updatePemohonOverride('statusKawin', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div>
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Pekerjaan</label>
                        <input type="text" value="${escapeHtml(ov.pekerjaan || '')}" oninput="updatePemohonOverride('pekerjaan', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                      </div>
                      <div class="sm:col-span-2">
                        <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Alamat Lengkap</label>
                        <textarea rows="2" oninput="updatePemohonOverride('alamat', this.value)"
                          class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">${escapeHtml(ov.alamat || '')}</textarea>
                      </div>
                    </div>
                  </div>

                  <!-- 5. DATA CALON PASANGAN (Khusus Template Nikah N1-N6) -->
                  ${isNikahTpl ? `
                    <div class="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                      <div class="text-xs font-extrabold text-rose-900"><i class="fa-solid fa-heart text-rose-600 mr-1"></i> 5. Data Calon Pasangan (N1–N6)</div>
                      <div class="relative">
                        <div class="flex gap-2">
                          <input type="text"
                            value="${escapeHtml(uiState.suratSearchCalon || '')}"
                            oninput="onSearchCalonSurat(this.value)"
                            placeholder="Cari NIK atau Nama calon pasangan..."
                            autocomplete="off"
                            class="flex-1 px-3 py-2 rounded-lg border border-rose-300 text-xs bg-white" />
                          ${uiState.suratDraft.calonNik ? `
                            <button type="button" onclick="resetCalonSurat()"
                              class="px-3 py-2 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold hover:bg-rose-200 whitespace-nowrap">
                              <i class="fa-solid fa-xmark mr-1"></i> Reset
                            </button>
                          ` : ''}
                        </div>
                        <div id="searchCalonSuratResults" class="hidden absolute z-30 left-0 right-0 mt-1 bg-white border border-rose-200 rounded-xl shadow-xl max-h-56 overflow-y-auto"></div>
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div class="sm:col-span-2">
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">Nama Lengkap Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonNama || '')}"
                            oninput="uiState.suratDraft.calonNama=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-bold bg-white" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">NIK Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonNik || '')}"
                            oninput="uiState.suratDraft.calonNik=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-mono bg-white" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">TTL Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonTtl || '')}"
                            oninput="uiState.suratDraft.calonTtl=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs bg-white" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">Agama Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonAgama || 'ISLAM')}"
                            oninput="uiState.suratDraft.calonAgama=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs bg-white" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">Pekerjaan Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonPekerjaan || '')}"
                            oninput="uiState.suratDraft.calonPekerjaan=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs bg-white" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">Nama Ayah Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonNamaAyah || '')}"
                            oninput="uiState.suratDraft.calonNamaAyah=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs bg-white" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">Nama Ibu Calon</label>
                          <input type="text" value="${escapeHtml(uiState.suratDraft.calonNamaIbu || '')}"
                            oninput="uiState.suratDraft.calonNamaIbu=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs bg-white" />
                        </div>
                        <div class="sm:col-span-2">
                          <label class="block text-[10px] font-bold text-rose-800 mb-0.5">Alamat Calon</label>
                          <textarea rows="2" oninput="uiState.suratDraft.calonAlamat=this.value; updateSuratPreviewLive();"
                            class="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs bg-white">${escapeHtml(uiState.suratDraft.calonAlamat || '')}</textarea>
                        </div>
                      </div>
                    </div>
                  ` : ''}

                  <!-- 6. VARIABEL ISIAN TAMBAHAN (Otomatis dari Template) -->
                  ${customVars.length > 0 ? `
                    <div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2.5">
                      <div class="text-xs font-extrabold text-sky-900"><i class="fa-solid fa-sliders text-sky-600 mr-1"></i> ${isNikahTpl ? '6' : '5'}. Isian Tambahan Template</div>
                      <div class="space-y-2">
                        ${customVars.map(v => {
                          const label = v.replace(/[{}]/g, '').replace(/_/g, ' ');
                          const val = (uiState.suratDraft.customFields && uiState.suratDraft.customFields[v]) || '';
                          return `
                            <div>
                              <label class="block text-[10px] font-bold text-sky-800 mb-0.5">${escapeHtml(label)}</label>
                              <input type="text" value="${escapeHtml(val)}"
                                oninput="updateSuratCustomField('${escapeHtml(v)}', this.value)"
                                placeholder="Isi ${escapeHtml(label.toLowerCase())}..."
                                class="w-full px-2.5 py-1.5 rounded-lg border border-sky-200 text-xs bg-white" />
                            </div>
                          `;
                        }).join('')}
                      </div>
                    </div>
                  ` : ''}

                  <!-- Keperluan & Tombol Aksi -->
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div>
                      <label class="block text-[11px] font-bold text-slate-700 mb-0.5">Keperluan Surat</label>
                      <input type="text" value="${escapeHtml(uiState.suratDraft.keperluan || '')}"
                        oninput="uiState.suratDraft.keperluan=this.value; updateSuratPreviewLive();"
                        placeholder="Contoh: Persyaratan Administrasi Bank / Sekolah"
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                    </div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-700 mb-0.5">Keterangan / Catatan Arsip</label>
                      <input type="text" value="${escapeHtml(uiState.suratDraft.keterangan || '')}"
                        oninput="uiState.suratDraft.keterangan=this.value; updateSuratPreviewLive();"
                        placeholder="Opsional"
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-2 pt-1">
                    <button type="button" onclick="simpanDanArsipkanSurat()"
                      class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow transition">
                      <i class="fa-solid fa-floppy-disk mr-1.5"></i> Simpan & Arsipkan
                    </button>
                    <button type="button" onclick="cetakSuratSekarang()"
                      class="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold shadow transition">
                      <i class="fa-solid fa-print mr-1.5"></i> Cetak / PDF
                    </button>
                  </div>
                </div>

                <!-- Panel Pratinjau Kertas Kanan (7 Kolom) -->
                <div class="xl:col-span-7 space-y-3 xl:sticky xl:top-20">
                  <div class="bg-white rounded-2xl px-4 py-3 border border-slate-200 shadow-xs flex items-center justify-between gap-2">
                    <div class="text-xs font-extrabold text-slate-800">
                      <i class="fa-solid fa-eye text-emerald-600 mr-1.5"></i>
                      Live Preview — Kertas ${escapeHtml(getPaperDimensionMm().ukuran)} (${getPaperDimensionMm().w} × ${getPaperDimensionMm().h})
                    </div>
                    <button type="button" onclick="openPreviewSuratFullscreen()"
                      class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition">
                      <i class="fa-solid fa-expand mr-1"></i> Layar Penuh
                    </button>
                  </div>
                  <div class="bg-slate-200/80 rounded-2xl p-3 sm:p-4 border border-slate-300 overflow-hidden">
                    <div id="liveSuratScaleWrapper" class="relative w-full overflow-hidden">
                      <div id="liveSuratPaperPreview"
                        style="width:${getPaperDimensionMm().w}; min-height:${getPaperDimensionMm().h}; padding:${getPaperDimensionMm().marginTop}mm ${getPaperDimensionMm().marginRight}mm ${getPaperDimensionMm().marginBottom}mm ${getPaperDimensionMm().marginLeft}mm; box-sizing:border-box;"
                        class="bg-white shadow-xl rounded-sm">
                        ${compileMailMergeHtml(selectedTpl, uiState.suratDraft)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ` : uiState.suratSubTab === 'arsip' ? renderArsipSuratSubTab() : renderPengaturanKertasSubTab()}
          </div>
        `;
      } catch (err) {
        return `<div class="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">Gagal memuat halaman Persuratan: ${escapeHtml(err.message)}</div>`;
      }
    }

    function onTypeSearchSuratTemplate(val) {
      const q = String(val || '').trim().toLowerCase();
      if (!q) return;
      const allTemplates = Array.isArray(appData.templateSurat) ? appData.templateSurat : [];
      const activeTemplates = allTemplates.filter(t => t.aktif !== false && String(t.aktif || '').trim().toUpperCase() !== 'FALSE');
      const found = activeTemplates.find(t => String(t.nama || '').trim().toLowerCase() === q);
      if (found && found.id !== uiState.suratDraft.templateId) {
        onSelectSuratTemplate(found.id);
      }
    }

    function onSelectSuratTemplate(tplId) {
      uiState.suratDraft.templateId = tplId;
      const tpl = (appData.templateSurat || []).find(t => t.id === tplId);
      if (tpl) {
        uiState.suratDraft.noUrut = getNextNomorUrutByKode(tpl.kodeKlasifikasi, uiState.suratDraft.tanggalSurat);
        uiState.suratDraft.subNo = '';
        uiState.suratDraft.nomorSurat = generateNomorSuratOtomatis(tpl, uiState.suratDraft);
      }
      renderApp();
    }

    function cetakSuratSekarang() {
      const preview = document.getElementById('liveSuratPaperPreview');
      if (!preview) return;
      const k = (appData && appData.config && appData.config.kertasSurat) || {
        ukuran: 'A4', marginTop: 15, marginRight: 15, marginBottom: 15, marginLeft: 20
      };
      const sizes = {
        A4: '210mm 297mm',
        F4: '215mm 330mm',
        Legal: '216mm 356mm',
        Letter: '216mm 279mm'
      };
      const pageSize = sizes[k.ukuran] || '210mm 297mm';

      const win = window.open('', '_blank', 'width=900,height=700');
      if (!win) {
        const printEl = document.getElementById('printAreaContainer');
        if (!printEl) return;
        printEl.innerHTML = preview.innerHTML;
        printEl.classList.remove('hidden');
        window.print();
        setTimeout(() => printEl.classList.add('hidden'), 500);
        return;
      }

      win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Cetak Surat</title>
  <style>
    @page { size: ${pageSize}; margin: ${k.marginTop}mm ${k.marginRight}mm ${k.marginBottom}mm ${k.marginLeft}mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body {
      margin: 0;
      padding: 0;
      background: #fff;
      color: #000;
    }
    .surat-page-break {
      display: block;
      width: 100%;
      page-break-after: always;
      break-after: page;
    }
    .surat-page-break:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    table { border-collapse: collapse; }
    img { max-width: 100%; }
  </style>
</head>
<body>${preview.innerHTML}
<script>
  (function () {
    const imgs = Array.from(document.querySelectorAll('img'));
    const doPrint = () => {
      window.focus();
      setTimeout(() => {
        window.print();
        window.close();
      }, 250);
    };
    if (imgs.length === 0) {
      doPrint();
      return;
    }
    let loaded = 0;
    const done = () => {
      loaded++;
      if (loaded >= imgs.length) doPrint();
    };
    imgs.forEach(img => {
      if (img.complete) done();
      else {
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      }
    });
    // Pengaman maksimal 3.5 detik jika gambar eksternal lambat
    setTimeout(doPrint, 3500);
  })();
<\/script>
</body>
</html>`);
      win.document.close();
    }

    if (!window.__suratResizeScaleBound) {
      window.__suratResizeScaleBound = true;
      window.addEventListener('resize', () => {
        if (typeof uiState !== 'undefined' && uiState.suratSubTab === 'buat') {
          scaleLiveSuratPreview();
        }
      });
    }

    function toDmyHelper(val) {
      const s = String(val || '').trim();
      if (!s) return '';
      const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (iso) return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1]}`;
      return s;
    }

    function parseDateToTsArsip(val) {
      const s = String(val || '').trim();
      if (!s) return null;
      let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
      m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
      if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    }

    async function simpanDanArsipkanSurat() {
      const tpl = (appData.templateSurat || []).find(t => t.id === uiState.suratDraft.templateId);
      const ov = uiState.suratDraft.pemohonOverride || {};
      const warga = uiState.suratDraft.pemohonNik
        ? (appData.pendudukAktif || []).find(r => String(r['NIK']) === String(uiState.suratDraft.pemohonNik))
        : null;

      const namaPemohon = String(ov.nama || (warga && warga['NAMA']) || uiState.suratDraft.pemohonNamaManual || '').trim();
      const nikPemohon = String(ov.nik || (warga && warga['NIK']) || uiState.suratDraft.pemohonNik || '').trim();
      if (!tpl || !namaPemohon) {
        showToast('Pilih template surat dan isi nama pemohon terlebih dahulu!', 'warning');
        return;
      }

      const nomorUtuh = generateNomorSuratOtomatis(tpl, uiState.suratDraft);
      const renderedHtml = compileMailMergeHtml(tpl, uiState.suratDraft);
      const customFields = uiState.suratDraft.customFields || {};
      const keperluanFinal = uiState.suratDraft.keperluan || customFields['{{KEPERLUAN_SURAT}}'] || customFields['{{KEPERLUAN}}'] || '';
      const petugasNama = (currentUser && currentUser.nama) ? currentUser.nama : 'Operator Web';
      const nowStr = new Date().toLocaleString('id-ID');

      // 1. Simpan snapshot lokal & APP_ARSIP_SURAT (untuk cetak ulang persis aslinya)
      const recordArsip = {
        id: 'ARS-' + Date.now(),
        nomorSurat: nomorUtuh,
        tanggalSurat: uiState.suratDraft.tanggalSurat,
        jenisSurat: tpl.nama,
        templateId: tpl.id,
        nik: nikPemohon,
        nama: namaPemohon,
        dusun: (warga && warga['DUSUN']) || '',
        rtrw: (warga && warga['RT/RW']) || '',
        keperluan: keperluanFinal,
        keterangan: uiState.suratDraft.keterangan || '',
        petugas: petugasNama,
        htmlSnapshot: renderedHtml
      };
      appData.arsipSurat = appData.arsipSurat || [];
      appData.arsipSurat.unshift(recordArsip);
      appData.config.nomorSuratTerakhir = (parseInt(uiState.suratDraft.noUrut || appData.config.nomorSuratTerakhir, 10) || 1) + 1;

      // 2. Payload ke Tab RIWAYAT SURAT (Sheet Layanan Surat) dengan penanda [PERSURATAN]
      const isEditMode = Boolean(uiState.suratDraft.isEditMode);
      const oldAudit = String(uiState.suratDraft.oldAuditLog || '').trim();
      const newAudit = isEditMode
        ? `${oldAudit ? oldAudit + ' | ' : ''}Diedit: ${petugasNama} [PERSURATAN] (${nowStr})`
        : `Buat: ${petugasNama} [PERSURATAN] (${nowStr})`;

      const riwayatRecord = {
        tglSurat: toDmyHelper(uiState.suratDraft.tanggalSurat),
        isiSurat: tpl.nama,
        kodeSurat: tpl.kodeKlasifikasi || '470',
        noUtama: parseInt(uiState.suratDraft.noUrut, 10) || 1,
        subNo: parseInt(uiState.suratDraft.subNo, 10) || 0,
        nomorUtuh: nomorUtuh,
        pihak: namaPemohon,
        nik: nikPemohon,
        tglLahir: toDmyHelper(ov.tglLahir || (warga && warga['TANGGAL LAHIR']) || ''),
        jenisKelamin: ov.jk || (warga && warga['JENIS KELAMIN']) || '',
        alamat: ov.alamat || (warga && warga['CATATAN']) || '',
        tujuan: keperluanFinal,
        ket: uiState.suratDraft.keterangan || '',
        fotoUrl: uiState.suratDraft.existingFotoUrl || '',
        auditLog: newAudit,
        htmlSnapshot: renderedHtml,
        savePdfToDrive: true
      };

      // Update status permohonan jika berasal dari menu Permohonan RT/RW
      if (uiState.suratDraft.permohonanId) {
        const pIdx = appData.permohonanSurat.findIndex(p => p.id === uiState.suratDraft.permohonanId);
        if (pIdx !== -1) {
          appData.permohonanSurat[pIdx].status = 'Selesai / Terbit';
          appData.permohonanSurat[pIdx].nomorSuratTerbit = nomorUtuh;
          await sendToGasBackend({
            action: 'savePermohonan',
            sheetName: 'APP_PERMOHONAN',
            record: appData.permohonanSurat[pIdx]
          }, true);
        }
        uiState.suratDraft.permohonanId = '';
      }

      // Simpan snapshot cetak ulang ke APP_ARSIP_SURAT
      await sendToGasBackend({ action: 'saveArsipSurat', record: recordArsip }, true);

      const isNikahSave = (typeof isTplFlagTrue === 'function' && isTplFlagTrue(tpl.isNikah));
      let saveRes = null;

      if (isNikahSave) {
        // KHUSUS NIKAH: HANYA simpan ke tab PERNIKAHAN (tidak masuk ke RIWAYAT SURAT)
        const nikahRecord = {
          tglSurat: toDmyHelper(uiState.suratDraft.tanggalSurat),
          noUtama: parseInt(uiState.suratDraft.noUrut, 10) || 1,
          subNo: parseInt(uiState.suratDraft.subNo, 10) || 0,
          nomorUtuh: nomorUtuh,
          noRegister: nomorUtuh,
          namaSuami: namaPemohon,
          nikSuami: nikPemohon,
          tglLahirSuami: toDmyHelper(ov.tglLahir || (warga && warga['TANGGAL LAHIR']) || ''),
          ortuSuami: [warga && warga['NAMA AYAH'], warga && warga['NAMA IBU']].filter(Boolean).join(' & '),
          alamatSuami: ov.alamat || (warga && warga['CATATAN']) || '',
          namaIstri: uiState.suratDraft.calonNama || '',
          nikIstri: uiState.suratDraft.calonNik || '',
          tglLahirIstri: uiState.suratDraft.calonTtl || '',
          ortuIstri: [uiState.suratDraft.calonNamaAyah, uiState.suratDraft.calonNamaIbu].filter(Boolean).join(' & '),
          alamatIstri: uiState.suratDraft.calonAlamat || '',
          tglMenikah: toDmyHelper(customFields['{{TANGGAL_AKAD}}'] || customFields['{{WAKTU_AKAD}}'] || ''),
          tempatAkad: customFields['{{TEMPAT_AKAD}}'] || '',
          ket: uiState.suratDraft.keterangan || '',
          fotoUrl: uiState.suratDraft.existingFotoUrl || '',
          auditLog: newAudit,
          htmlSnapshot: renderedHtml,
          savePdfToDrive: true
        };
        if (typeof postToGasDirect === 'function') {
          saveRes = await postToGasDirect({ action: 'savePernikahan', record: nikahRecord });
        } else {
          saveRes = await sendToGasBackend({ action: 'savePernikahan', record: nikahRecord }, true);
        }
        if (saveRes && saveRes.pdfUrl) {
          nikahRecord.fotoUrl = saveRes.pdfUrl;
          riwayatRecord.fotoUrl = saveRes.pdfUrl;
        }

        // Update cache lokal tab PERNIKAHAN agar nomor urut berikutnya langsung bertambah
        window.__allPernikahanCache = window.__allPernikahanCache || [];
        const nikahLocalItem = { id: 'local_nikah_' + Date.now(), source: 'sheet', jenis: 'nikah', ...nikahRecord };
        const existNikahIdx = window.__allPernikahanCache.findIndex(r => String(r.nomorUtuh || r.noRegister || '').replace(/\s+/g, '') === nomorUtuh.replace(/\s+/g, ''));
        if (existNikahIdx !== -1) window.__allPernikahanCache[existNikahIdx] = nikahLocalItem;
        else window.__allPernikahanCache.unshift(nikahLocalItem);
      } else {
        // Surat Umum: simpan ke tab RIWAYAT SURAT (+ simpan PDF ke Drive)
        if (typeof postToGasDirect === 'function') {
          saveRes = await postToGasDirect({ action: 'saveRegisterPelayanan', record: riwayatRecord });
        } else {
          saveRes = await sendToGasBackend({ action: 'saveRegisterPelayanan', record: riwayatRecord }, true);
        }
        if (saveRes && saveRes.pdfUrl) {
          riwayatRecord.fotoUrl = saveRes.pdfUrl;
          riwayatRecord.foto = saveRes.pdfUrl;
        }

        // Update cache agar nomor urut berikutnya langsung terbaca
        window.__allRiwayatSuratCache = window.__allRiwayatSuratCache || [];
        window.__riwayatPersuratanCache = window.__riwayatPersuratanCache || [];
        const localItem = { id: 'local_' + Date.now(), source: 'sheet', jenis: 'pelayanan', ...riwayatRecord };
        const existIdx = window.__riwayatPersuratanCache.findIndex(r => String(r.nomorUtuh || '').replace(/\s+/g, '') === nomorUtuh.replace(/\s+/g, ''));
        if (existIdx !== -1) window.__riwayatPersuratanCache[existIdx] = localItem;
        else window.__riwayatPersuratanCache.unshift(localItem);
        const existAllIdx = window.__allRiwayatSuratCache.findIndex(r => String(r.nomorUtuh || '').replace(/\s+/g, '') === nomorUtuh.replace(/\s+/g, ''));
        if (existAllIdx !== -1) window.__allRiwayatSuratCache[existAllIdx] = localItem;
        else window.__allRiwayatSuratCache.unshift(localItem);
      }

      await syncAppStateTabs({ APP_CONFIG: appData.config }, true);

      uiState.suratDraft.isEditMode = false;
      uiState.suratDraft.oldAuditLog = '';
      uiState.suratDraft.existingFotoUrl = '';
      uiState.suratDraft.noUrut = getNextNomorUrutByKode(tpl.kodeKlasifikasi, uiState.suratDraft.tanggalSurat);
      uiState.suratDraft.nomorSurat = generateNomorSuratOtomatis(tpl, uiState.suratDraft);
      if (typeof saveLocalCache === 'function') saveLocalCache();
      renderApp();
      showToast(
        isNikahSave
          ? `Register Nikah ${nomorUtuh} ${isEditMode ? 'diperbarui' : 'tersimpan'} ke tab PERNIKAHAN${riwayatRecord.fotoUrl ? ' + PDF Drive!' : '!'}`
          : `Surat ${nomorUtuh} ${isEditMode ? 'diperbarui' : 'tersimpan'} ke RIWAYAT SURAT${riwayatRecord.fotoUrl ? ' + PDF Drive!' : '!'}`,
        'success'
      );
    }

    async function syncArsipPersuratanDariSheet(silent = false) {
      const gasUrl = (appData?.config?.gasWebAppUrl) || (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '');
      if (!gasUrl) {
        if (!silent) showToast('URL Google Apps Script belum dikonfigurasi.', 'error');
        return;
      }
      if (!silent) showToast('Menarik data RIWAYAT SURAT & PERNIKAHAN...', 'info');
      try {
        const sep = gasUrl.includes('?') ? '&' : '?';
        const [resRiwayat, resNikah] = await Promise.all([
          fetch(`${gasUrl}${sep}action=getRiwayatSurat`).then(r => r.json()),
          fetch(`${gasUrl}${sep}action=getPernikahan`).then(r => r.json()).catch(() => null)
        ]);
        if (resNikah && resNikah.status === 'success' && Array.isArray(resNikah.data)) {
          window.__allPernikahanCache = resNikah.data;
        }
        if (resRiwayat && resRiwayat.status === 'success' && Array.isArray(resRiwayat.data)) {
          // Simpan seluruh baris RIWAYAT SURAT untuk pembacaan nomor urut lintas sumber
          window.__allRiwayatSuratCache = resRiwayat.data;
          // Filter hanya baris dengan penanda [PERSURATAN] untuk tampilan tab Arsip Persuratan
          window.__riwayatPersuratanCache = resRiwayat.data.filter(item => {
            const log = String(item.auditLog || '').toUpperCase();
            const ket = String(item.ket || '').toUpperCase();
            return log.includes('[PERSURATAN]') || ket.includes('[PERSURATAN]');
          });
        }
        if (uiState.suratSubTab === 'arsip') renderApp();
        if (!silent) {
          const totalNikah = (window.__allPernikahanCache || []).filter(item => String(item.auditLog || '').toUpperCase().includes('[PERSURATAN]')).length;
          const totalUmum = (window.__riwayatPersuratanCache || []).length;
          showToast(`Berhasil menarik ${totalUmum + totalNikah} surat dari Persuratan Desa!`, 'success');
        }
      } catch (e) {
        if (!silent) showToast('Gagal terhubung ke server Apps Script.', 'error');
      }
    }

    function editArsipPersuratanByIndex(idx) {
      const a = (window.__arsipPersuratanViewCache || [])[idx];
      if (!a) return;
      const templates = Array.isArray(appData.templateSurat) ? appData.templateSurat : [];
      const foundTpl = templates.find(t => String(t.nama || '').trim().toLowerCase() === String(a.isiSurat || '').trim().toLowerCase())
        || templates.find(t => String(t.kodeKlasifikasi || '').trim() === String(a.kodeSurat || '').trim())
        || templates[0];

      const nomorStr = String(a.nomorUtuh || a.nomorSurat || '').replace(/\s+/g, '');
      const parts = nomorStr.split('/');
      const urutRaw = parts[1] || String(a.noUtama || '1');
      const [urutMain, urutSub] = urutRaw.split('.');
      const tglIso = (() => {
        const s = String(a.tglSurat || '').trim();
        const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        return s.slice(0, 10) || new Date().toISOString().slice(0, 10);
      })();

      uiState.suratDraft = {
        ...(uiState.suratDraft || {}),
        isEditMode: true,
        oldAuditLog: a.auditLog || '',
        existingFotoUrl: a.fotoUrl || a.foto || '',
        templateId: foundTpl ? foundTpl.id : '',
        tanggalSurat: tglIso,
        noUrut: urutMain || '1',
        subNo: urutSub || '',
        kodeDesa: parts[2] || (appData.config && appData.config.kodeDesaSurat) || '418.76.06',
        pemohonNik: String(a.nik || ''),
        pemohonNamaManual: String(a.pihak || ''),
        pemohonOverride: {
          nama: String(a.pihak || ''),
          nik: String(a.nik || ''),
          jk: String(a.jenisKelamin || ''),
          tglLahir: String(a.tglLahir || ''),
          alamat: String(a.alamat || ''),
          kewarganegaraan: 'Indonesia',
          agama: 'Islam'
        },
        keperluan: String(a.tujuan || ''),
        keterangan: String(a.ket || '')
      };
      uiState.suratSearchPemohon = a.pihak ? `${a.pihak}${a.nik ? ' - NIK: ' + a.nik : ''}` : '';
      uiState.suratSubTab = 'buat';
      renderApp();
      showToast(`Mode Edit aktif untuk ${a.nomorUtuh || a.nomorSurat}. Ubah data lalu klik Simpan & Arsipkan.`, 'info');
    }

    function getFilteredArsipPersuratanBase() {
      const hasil = [];

      // 1. Ambil dari tab RIWAYAT SURAT (yang bertanda [PERSURATAN])
      if (Array.isArray(window.__riwayatPersuratanCache)) {
        hasil.push(...window.__riwayatPersuratanCache.map(item => ({
          ...item,
          jenis: item.jenis || 'pelayanan'
        })));
      }

      // 2. Gabungkan juga dari tab PERNIKAHAN (yang bertanda [PERSURATAN])
      if (Array.isArray(window.__allPernikahanCache)) {
        const nikahPersuratan = window.__allPernikahanCache
          .filter(item => {
            const log = String(item.auditLog || '').toUpperCase();
            const ket = String(item.ket || '').toUpperCase();
            return log.includes('[PERSURATAN]') || ket.includes('[PERSURATAN]');
          })
          .map(item => ({
            ...item,
            jenis: 'nikah',
            nomorUtuh: item.nomorUtuh || item.noRegister || '-',
            tglSurat: item.tglSurat || '-',
            isiSurat: 'Surat Pengantar Nikah (N1–N6)',
            pihak: [item.namaSuami, item.namaIstri].filter(Boolean).join(' & ') || item.namaSuami || '-',
            nik: item.nikSuami || '',
            tujuan: item.tempatAkad ? `Akad: ${item.tempatAkad}` : 'Administrasi Nikah KUA'
          }));
        hasil.push(...nikahPersuratan);
      }

      if (hasil.length > 0 || Array.isArray(window.__riwayatPersuratanCache) || Array.isArray(window.__allPernikahanCache)) {
        // Urutkan terbaru di paling atas berdasarkan tanggal surat
        return hasil.sort((a, b) => {
          const tsB = parseDateToTsArsip(b.tglSurat || b.tanggalSurat) || 0;
          const tsA = parseDateToTsArsip(a.tglSurat || a.tanggalSurat) || 0;
          return tsB - tsA;
        });
      }

      // Fallback awal sebelum sync: ambil dari APP_ARSIP_SURAT lokal
      return (appData.arsipSurat || []).map(a => ({
        id: a.id,
        jenis: 'pelayanan',
        nomorUtuh: a.nomorSurat,
        tglSurat: toDmyHelper(a.tanggalSurat),
        isiSurat: a.jenisSurat,
        pihak: a.nama,
        nik: a.nik,
        tujuan: a.keperluan || '',
        ket: a.keterangan || '',
        auditLog: `${a.petugas || '-'} [PERSURATAN]`,
        htmlSnapshot: a.htmlSnapshot || ''
      }));
    }

    function canUserDeletePersuratan() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canDeletePersuratan);
    }

    function canUserExportPersuratan() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canExportPersuratan);
    }

    function konfirmasiHapusPersuratanModal(pesan, onConfirm) {
      window.__onConfirmHapusPersuratan = onConfirm;
      const html = `
        <div class="p-5 space-y-4">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Konfirmasi Hapus Arsip Surat</h3>
              <p class="text-xs text-slate-600 mt-1">${escapeHtml(pesan)}</p>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeGlobalModal()"
              class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50">
              Batal
            </button>
            <button type="button" onclick="closeGlobalModal(); if(typeof window.__onConfirmHapusPersuratan==='function'){ window.__onConfirmHapusPersuratan(); window.__onConfirmHapusPersuratan=null; }"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
              Ya, Hapus
            </button>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    function renderArsipSuratSubTab() {
      const q = (uiState.arsipSearch || '').toLowerCase().trim();
      const fromTs = parseDateToTsArsip(uiState.arsipDateFrom);
      const toTs = parseDateToTsArsip(uiState.arsipDateTo);
      const perPage = parseInt(uiState.arsipPerPage, 10) || 25;

      let list = getFilteredArsipPersuratanBase().slice();
      if (q) {
        list = list.filter(a =>
          String(a.nomorUtuh || a.nomorSurat || '').toLowerCase().includes(q) ||
          String(a.isiSurat || a.jenisSurat || '').toLowerCase().includes(q) ||
          String(a.pihak || a.nama || '').toLowerCase().includes(q) ||
          String(a.nik || '').toLowerCase().includes(q)
        );
      }
      if (fromTs !== null || toTs !== null) {
        list = list.filter(a => {
          const ts = parseDateToTsArsip(a.tglSurat || a.tanggalSurat);
          if (ts === null) return false;
          if (fromTs !== null && ts < fromTs) return false;
          if (toTs !== null && ts > toTs) return false;
          return true;
        });
      }

      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / perPage));
      let page = Math.min(Math.max(1, parseInt(uiState.arsipPage, 10) || 1), totalPages);
      uiState.arsipPage = page;
      const startIdx = (page - 1) * perPage;
      const pageItems = list.slice(startIdx, startIdx + perPage);
      window.__arsipPersuratanViewCache = pageItems;

      return `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <!-- Toolbar Mirip Register Pelayanan -->
          <div class="p-4 border-b border-slate-200 space-y-3">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 class="text-sm font-extrabold text-slate-900">Riwayat Arsip Persuratan Desa <span class="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px]">${total} data</span></h3>
                <p class="text-[11px] text-slate-500">Menampilkan arsip tab <strong>RIWAYAT SURAT</strong> khusus yang diterbitkan dari menu Persuratan Desa (penanda <code>[PERSURATAN]</code>).</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" onclick="syncArsipPersuratanDariSheet(false)"
                  class="px-3 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold hover:bg-sky-600 hover:text-white transition">
                  <i class="fa-solid fa-rotate mr-1"></i> Tarik dari Sheet
                </button>
                ${bisaExport ? `
                  <button type="button" onclick="exportArsipSuratCsv()"
                    class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition">
                    <i class="fa-solid fa-file-excel mr-1"></i> Excel
                  </button>
                  <button type="button" onclick="cetakTabelArsipPersuratan()"
                    class="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition">
                    <i class="fa-solid fa-print mr-1"></i> Cetak
                  </button>
                ` : ''}
                ${bisaHapus ? `
                  <button type="button" onclick="hapusRentangArsipPersuratan()"
                    class="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-600 hover:text-white transition">
                    <i class="fa-solid fa-trash-can mr-1"></i> Hapus Rentang
                  </button>
                ` : ''}
              </div>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div class="relative flex-1">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                <input type="text" value="${escapeHtml(uiState.arsipSearch || '')}"
                  oninput="uiState.arsipSearch=this.value; uiState.arsipPage=1; renderApp();"
                  placeholder="Cari nomor, isi, pihak..."
                  class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div class="flex items-center gap-1.5 text-xs">
                <input type="date" value="${escapeHtml(uiState.arsipDateFrom || '')}"
                  onchange="uiState.arsipDateFrom=this.value; uiState.arsipPage=1; renderApp();"
                  class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                <span class="text-slate-400 font-bold">s/d</span>
                <input type="date" value="${escapeHtml(uiState.arsipDateTo || '')}"
                  onchange="uiState.arsipDateTo=this.value; uiState.arsipPage=1; renderApp();"
                  class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                ${(uiState.arsipDateFrom || uiState.arsipDateTo) ? `
                  <button type="button" onclick="uiState.arsipDateFrom=''; uiState.arsipDateTo=''; uiState.arsipPage=1; renderApp();"
                    class="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-bold">Reset</button>
                ` : ''}
              </div>
            </div>
          </div>

          <!-- Tabel Arsip -->
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-600">
                  <th class="py-3 px-3">Nomor Surat Utuh</th>
                  <th class="py-3 px-3">Tgl Surat</th>
                  <th class="py-3 px-3">Jenis / Nama Surat</th>
                  <th class="py-3 px-3">Pemohon</th>
                  <th class="py-3 px-3">Detail / Lampiran</th>
                  <th class="py-3 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${pageItems.length === 0 ? `
                  <tr><td colspan="6" class="p-10 text-center text-slate-400">Belum ada arsip dari menu Persuratan Desa. Klik <strong>Tarik dari Sheet</strong> untuk menyinkronkan tab RIWAYAT SURAT.</td></tr>
                ` : pageItems.map((a, idx) => `
                  <tr class="border-b border-slate-100 hover:bg-slate-50/80 transition">
                    <td class="py-3 px-3 font-mono font-bold text-emerald-800 whitespace-nowrap">${escapeHtml(a.nomorUtuh || a.nomorSurat || '-')}</td>
                    <td class="py-3 px-3 font-mono whitespace-nowrap text-slate-700">${escapeHtml(a.tglSurat || a.tanggalSurat || '-')}</td>
                    <td class="py-3 px-3 font-bold text-slate-900">${escapeHtml(a.isiSurat || a.jenisSurat || '-')}</td>
                    <td class="py-3 px-3">
                      <div class="font-bold text-slate-900">${escapeHtml(a.pihak || a.nama || '-')}</div>
                      ${a.nik ? `<div class="font-mono text-[11px] text-slate-500">${escapeHtml(a.nik)}</div>` : ''}
                    </td>
                    <td class="py-3 px-3">
                      <div class="text-slate-700 truncate max-w-[200px]">${escapeHtml(a.tujuan || a.keperluan || '-')}</div>
                      <button type="button" onclick="openDetailArsipPersuratanModal(${idx})"
                        class="text-[11px] font-bold text-sky-600 hover:underline mt-0.5">Lihat detail</button>
                    </td>
                    <td class="py-3 px-3">
                      <div class="flex items-center justify-center gap-1.5">
                        <button type="button" onclick="editArsipPersuratanByIndex(${idx})" title="Edit Surat"
                          class="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white flex items-center justify-center transition">
                          <i class="fa-solid fa-pen-to-square text-xs"></i>
                        </button>
                        <button type="button" onclick="cetakUlangArsipByIndex(${idx})" title="Cetak Ulang Surat"
                          class="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white flex items-center justify-center transition">
                          <i class="fa-solid fa-print text-xs"></i>
                        </button>
                        ${bisaHapus ? `
                          <button type="button" onclick="hapusArsipPersuratanByIndex(${idx})" title="Hapus Baris"
                            class="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white flex items-center justify-center transition">
                            <i class="fa-solid fa-trash text-xs"></i>
                          </button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- Footer Pagination -->
          <div class="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 text-slate-600">
              <span>Hal <strong>${page}</strong> / <strong>${totalPages}</strong></span>
              <span class="text-slate-300">|</span>
              <span>Tampilkan</span>
              <select onchange="uiState.arsipPerPage=this.value; uiState.arsipPage=1; renderApp();"
                class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold">
                ${[10, 25, 50, 100].map(n => `<option value="${n}" ${perPage === n ? 'selected' : ''}>${n} baris</option>`).join('')}
              </select>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" ${page <= 1 ? 'disabled' : ''} onclick="uiState.arsipPage=${page - 1}; renderApp();"
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed">
                Sebelumnya
              </button>
              <button type="button" ${page >= totalPages ? 'disabled' : ''} onclick="uiState.arsipPage=${page + 1}; renderApp();"
                class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed">
                Berikutnya
              </button>
            </div>
          </div>
        </div>
      `;
    }

    function openDetailArsipPersuratanModal(idx) {
      const a = (window.__arsipPersuratanViewCache || [])[idx];
      if (!a) return;
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Detail Arsip Surat</h3>
            <p class="text-xs font-mono text-emerald-700 font-bold">${escapeHtml(a.nomorUtuh || a.nomorSurat || '-')}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400 hover:bg-slate-100"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 space-y-2.5 text-xs">
          <div class="grid grid-cols-2 gap-3">
            <div><span class="text-slate-400 block">Tanggal Surat</span><strong>${escapeHtml(a.tglSurat || '-')}</strong></div>
            <div><span class="text-slate-400 block">Jenis / Nama Surat</span><strong>${escapeHtml(a.isiSurat || '-')}</strong></div>
            <div><span class="text-slate-400 block">Pemohon</span><strong>${escapeHtml(a.pihak || '-')}</strong></div>
            <div><span class="text-slate-400 block">NIK</span><strong class="font-mono">${escapeHtml(a.nik || '-')}</strong></div>
            <div class="col-span-2"><span class="text-slate-400 block">Alamat</span><strong>${escapeHtml(a.alamat || '-')}</strong></div>
            <div class="col-span-2"><span class="text-slate-400 block">Keperluan / Tujuan</span><strong>${escapeHtml(a.tujuan || '-')}</strong></div>
            <div class="col-span-2"><span class="text-slate-400 block">Audit Log</span><span class="font-mono text-[11px] text-slate-600">${escapeHtml(a.auditLog || '-')}</span></div>
          </div>
          <div class="pt-4 border-t border-slate-200 flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 font-bold">Tutup</button>
            <button type="button" onclick="closeGlobalModal(); cetakUlangArsipByIndex(${idx});" class="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold hover:bg-violet-700">
              <i class="fa-solid fa-print mr-1"></i> Cetak Ulang
            </button>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    function hapusArsipPersuratanByIndex(idx) {
      if (!canUserDeletePersuratan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menghapus arsip persuratan.', 'error');
        return;
      }
      const target = (window.__arsipPersuratanViewCache || [])[idx];
      if (!target) return;
      const targetNomor = target.nomorUtuh || target.noRegister || target.nomorSurat || '';
      const isNikah = target.jenis === 'nikah';

      konfirmasiHapusPersuratanModal(`Yakin ingin menghapus arsip surat "${targetNomor || '-'}" secara permanen?`, async () => {
        if (isNikah && Array.isArray(window.__allPernikahanCache)) {
          window.__allPernikahanCache = window.__allPernikahanCache.filter(r =>
            String(r.nomorUtuh || r.noRegister || '').replace(/\s+/g, '') !== String(targetNomor).replace(/\s+/g, '')
          );
        } else if (Array.isArray(window.__riwayatPersuratanCache)) {
          window.__riwayatPersuratanCache = window.__riwayatPersuratanCache.filter(r => r.nomorUtuh !== target.nomorUtuh);
        }
        appData.arsipSurat = (appData.arsipSurat || []).filter(a => a.nomorSurat !== targetNomor);
        renderApp();

        if (typeof postToGasDirect === 'function') {
          await postToGasDirect({
            action: 'deleteRegisterItem',
            jenis: isNikah ? 'nikah' : 'pelayanan',
            nomorUtuh: targetNomor,
            tglSurat: target.tglSurat || '',
            isiSurat: isNikah ? (target.namaSuami || '') : (target.isiSurat || '')
          });
        }
        showToast('Arsip surat dihapus dari daftar & Google Sheets.', 'success');
      });
    }

    function cetakUlangArsipSurat(id) {
      const arsip = (appData.arsipSurat || []).find(a => a.id === id);
      if (!arsip) return;
      const printEl = document.getElementById('printAreaContainer');
      printEl.innerHTML = arsip.htmlSnapshot || `<p>Nomor Surat: ${escapeHtml(arsip.nomorSurat)} - ${escapeHtml(arsip.nama)}</p>`;
      printEl.classList.remove('hidden');
      window.print();
      setTimeout(() => printEl.classList.add('hidden'), 500);
    }

    async function hapusArsipPersuratanByIndex(idx) {
      const target = (window.__arsipPersuratanViewCache || [])[idx];
      if (!target) return;
      const targetNomor = target.nomorUtuh || target.noRegister || target.nomorSurat || '';
      const isNikah = target.jenis === 'nikah';

      if (isNikah && Array.isArray(window.__allPernikahanCache)) {
        window.__allPernikahanCache = window.__allPernikahanCache.filter(r =>
          String(r.nomorUtuh || r.noRegister || '').replace(/\s+/g, '') !== String(targetNomor).replace(/\s+/g, '')
        );
      } else if (Array.isArray(window.__riwayatPersuratanCache)) {
        window.__riwayatPersuratanCache = window.__riwayatPersuratanCache.filter(r => r.nomorUtuh !== target.nomorUtuh);
      }
      appData.arsipSurat = (appData.arsipSurat || []).filter(a => a.nomorSurat !== targetNomor);
      renderApp();

      if (typeof postToGasDirect === 'function') {
        await postToGasDirect({
          action: 'deleteRegisterItem',
          jenis: isNikah ? 'nikah' : 'pelayanan',
          nomorUtuh: targetNomor,
          tglSurat: target.tglSurat || '',
          isiSurat: isNikah ? (target.namaSuami || '') : (target.isiSurat || '')
        });
      }
      showToast('Arsip surat dihapus dari daftar & Google Sheets.', 'success');
    }

    function hapusRentangArsipPersuratan() {
      if (!canUserDeletePersuratan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menghapus arsip persuratan.', 'error');
        return;
      }
      const from = uiState.arsipDateFrom || '';
      const to = uiState.arsipDateTo || '';
      if (!from && !to) {
        showToast('Pilih rentang tanggal terlebih dahulu pada filter s/d!', 'warning');
        return;
      }
      konfirmasiHapusPersuratanModal(`Yakin ingin menghapus seluruh arsip persuratan pada rentang tanggal ${from || '...'} s/d ${to || '...'}?`, async () => {
        if (typeof postToGasDirect === 'function') {
          const res = await postToGasDirect({ action: 'deleteRegisterByRange', jenis: 'pelayanan', from, to });
          if (res && res.status === 'success') {
            showToast(`Berhasil menghapus ${res.deletedCount || 0} baris pada rentang tanggal.`, 'success');
            syncArsipPersuratanDariSheet(true);
          }
        }
      });
    }

    function cetakTabelArsipPersuratan() {
      if (!canUserExportPersuratan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk mencetak tabel arsip persuratan.', 'error');
        return;
      }
      const list = window.__arsipPersuratanViewCache || [];
      const printEl = document.getElementById('printAreaContainer');
      printEl.innerHTML = `
        <h3 style="text-align:center; margin-bottom:12px;">Laporan Arsip Persuratan Desa</h3>
        <table border="1" cellspacing="0" cellpadding="6" style="width:100%; font-size:11px; border-collapse:collapse;">
          <thead><tr><th>No</th><th>Nomor Surat</th><th>Tgl Surat</th><th>Jenis Surat</th><th>Pemohon</th><th>NIK</th><th>Keperluan</th></tr></thead>
          <tbody>
            ${list.map((a, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(a.nomorUtuh || '-')}</td><td>${escapeHtml(a.tglSurat || '-')}</td><td>${escapeHtml(a.isiSurat || '-')}</td><td>${escapeHtml(a.pihak || '-')}</td><td>${escapeHtml(a.nik || '-')}</td><td>${escapeHtml(a.tujuan || '-')}</td></tr>`).join('')}
          </tbody>
        </table>
      `;
      printEl.classList.remove('hidden');
      window.print();
      setTimeout(() => printEl.classList.add('hidden'), 500);
    }

    function exportArsipSuratCsv() {
      if (!canUserExportPersuratan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk export arsip persuratan.', 'error');
        return;
      }
      const headers = ['Nomor Surat', 'Tanggal Surat', 'Jenis Surat', 'Pemohon', 'NIK', 'Alamat', 'Keperluan', 'Audit Log'];
      const list = getFilteredArsipPersuratanBase();
      const lines = list.map(a =>
        [a.nomorUtuh || a.nomorSurat, a.tglSurat || a.tanggalSurat, a.isiSurat || a.jenisSurat, a.pihak || a.nama, a.nik, a.alamat, a.tujuan || a.keperluan, a.auditLog]
          .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
      );
      const blob = new Blob(['\uFEFF' + [headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'RIWAYAT_SURAT_PERSURATAN.csv';
      link.click();
      URL.revokeObjectURL(url);
    }

    function renderPengaturanKertasSubTab() {
      const k = appData.config.kertasSurat;
      return `
        <form onsubmit="savePengaturanKertas(event)" class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs max-w-2xl space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">Pengaturan Ukuran Kertas & Margin Cetak Surat (@page)</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 mb-1">Ukuran Kertas Standar</label>
              <select id="kertasUkuran" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white">
                ${['A4', 'F4', 'Legal', 'Letter'].map(u => `<option value="${u}" ${k.ukuran === u ? 'selected' : ''}>${u}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Margin Atas (mm)</label>
              <input id="kertasTop" type="number" value="${k.marginTop}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Margin Bawah (mm)</label>
              <input id="kertasBottom" type="number" value="${k.marginBottom}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Margin Kiri (mm)</label>
              <input id="kertasLeft" type="number" value="${k.marginLeft}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Margin Kanan (mm)</label>
              <input id="kertasRight" type="number" value="${k.marginRight}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
          </div>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
            Simpan Pengaturan Kertas ke APP_CONFIG
          </button>
        </form>
      `;
    }

    async function savePengaturanKertas(e) {
      e.preventDefault();
      appData.config.kertasSurat = {
        ukuran: document.getElementById('kertasUkuran').value,
        marginTop: parseInt(document.getElementById('kertasTop').value, 10) || 15,
        marginBottom: parseInt(document.getElementById('kertasBottom').value, 10) || 15,
        marginLeft: parseInt(document.getElementById('kertasLeft').value, 10) || 20,
        marginRight: parseInt(document.getElementById('kertasRight').value, 10) || 15
      };
      applyDynamicPrintPageCss();
      renderApp();
      await syncAppStateTabs({ APP_CONFIG: appData.config });
      showToast('Ukuran kertas & margin cetak tersimpan ke APP_CONFIG!', 'success');
    }


