    /*************************************************************************
     * 15. MODUL PERSURATAN DESA (MAIL-MERGE 36 VARIABEL + N1-N4 + ARSIP + KERTAS)
     *************************************************************************/
    function applyDynamicPrintPageCss() {
      const k = appData.config.kertasSurat || { ukuran: 'A4', marginTop: 15, marginBottom: 15, marginLeft: 20, marginRight: 15 };
      const sizes = {
        A4: '210mm 297mm',
        F4: '215mm 330mm',
        Legal: '216mm 356mm',
        Letter: '216mm 279mm'
      };
      const styleEl = document.getElementById('dynamicPrintStyle');
      if (styleEl) {
        styleEl.innerHTML = `@page { size: ${sizes[k.ukuran] || '210mm 297mm'}; margin: ${k.marginTop}mm ${k.marginRight}mm ${k.marginBottom}mm ${k.marginLeft}mm; }`;
      }
    }

    function generateNomorSuratOtomatis(tpl) {
      const kode = (tpl && tpl.kodeKlasifikasi) || '470';
      const urut = String(appData.config.nomorSuratTerakhir || 1).padStart(3, '0');
      const blnRomawi = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][new Date().getMonth()];
      const thn = new Date().getFullYear();
      return `${kode} / ${urut} / 414.411.14 / ${blnRomawi} / ${thn}`;
    }

    function compileMailMergeHtml(tpl, draft) {
      if (!tpl) return '<div class="p-8 text-slate-400">Pilih template surat terlebih dahulu.</div>';
      const cfg = appData.config;
      const warga = appData.pendudukAktif.find(r => String(r['NIK']) === String(draft.pemohonNik)) || {};
      const umur = warga['TANGGAL LAHIR'] ? calculateAge(warga['TANGGAL LAHIR']) : (warga['Umur'] || '-');
      const ttl = warga['TEMPAT LAHIR'] ? `${warga['TEMPAT LAHIR']}, ${formatTanggalIndo(warga['TANGGAL LAHIR'])}` : '-';
      const alamat = warga['CATATAN'] || (warga['DUSUN'] ? `RT/RW ${warga['RT/RW']} ${warga['DUSUN']}, Desa ${cfg.namaDesa}` : '-');

      const mapVars = {
        '{{NAMA}}': warga['NAMA'] || draft.pemohonNamaManual || '........................................',
        '{{NIK}}': warga['NIK'] || draft.pemohonNik || '........................................',
        '{{NO_KK}}': warga['KK'] || '-',
        '{{TEMPAT_LAHIR}}': warga['TEMPAT LAHIR'] || '-',
        '{{TANGGAL_LAHIR}}': formatTanggalIndo(warga['TANGGAL LAHIR']),
        '{{TTL}}': ttl,
        '{{JENIS_KELAMIN}}': warga['JENIS KELAMIN'] || '-',
        '{{UMUR}}': `${umur} Tahun`,
        '{{AGAMA}}': warga['AGAMA'] || '-',
        '{{STATUS_PERKAWINAN}}': warga['STATUS PERKAWINAN'] || '-',
        '{{PEKERJAAN}}': warga['PEKERJAAN'] || '-',
        '{{PENDIDIKAN}}': warga['PENDIDIKAN AKHIR'] || '-',
        '{{GOLONGAN_DARAH}}': warga['GOLONGAN DARAH'] || '-',
        '{{SHDK}}': warga['SHDK'] || '-',
        '{{NAMA_AYAH}}': warga['NAMA AYAH'] || '-',
        '{{NAMA_IBU}}': warga['NAMA IBU'] || '-',
        '{{DUSUN}}': warga['DUSUN'] || '-',
        '{{RT_RW}}': warga['RT/RW'] || '-',
        '{{ALAMAT_DOMISILI}}': alamat,
        '{{NO_HP}}': warga['NO. HP'] || '-',
        '{{STATUS_KEPENDUDUKAN}}': warga['STATUS KEPENDUDUKAN'] || 'AKTIF',
        '{{NOMOR_SURAT}}': draft.nomorSurat || generateNomorSuratOtomatis(tpl),
        '{{TANGGAL_SURAT}}': formatTanggalIndo(draft.tanggalSurat),
        '{{TAHUN_SURAT}}': (draft.tanggalSurat || new Date().toISOString()).slice(0, 4),
        '{{KEPERLUAN}}': draft.keperluan || '........................................',
        '{{KETERANGAN}}': draft.keterangan || '',
        '{{NAMA_DESA}}': cfg.namaDesa,
        '{{KECAMATAN}}': cfg.kecamatan,
        '{{KABUPATEN}}': cfg.kabupaten,
        '{{KODE_KEMENDAGRI}}': cfg.kodeKemendagri,
        '{{NAMA_KADES}}': tpl.pejabat1Nama || 'H. SUPARMAN, S.Sos',
        '{{NIP_KADES}}': tpl.pejabat1Nip || '',
        '{{JABATAN_TTD}}': tpl.pejabat1Jabatan || `Kepala Desa ${cfg.namaDesa}`,
        '{{CALON_NAMA}}': draft.calonNama || '-',
        '{{CALON_NIK}}': draft.calonNik || '-',
        '{{CALON_TTL}}': draft.calonTtl || '-',
        '{{CALON_AGAMA}}': draft.calonAgama || '-',
        '{{CALON_PEKERJAAN}}': draft.calonPekerjaan || '-',
        '{{CALON_ALAMAT}}': draft.calonAlamat || '-'
      };

      let body = tpl.isiHtml || '';
      Object.keys(mapVars).forEach(k => {
        body = body.split(k).join(escapeHtml(mapVars[k]));
      });

      const kopHtml = tpl.kopMode === 'gambar' && tpl.kopGambarUrl
        ? `<div style="margin-bottom:12px;"><img src="${escapeHtml(tpl.kopGambarUrl)}" style="width:100%; max-height:130px; object-fit:contain;" /></div>`
        : `
          <div style="display:flex; align-items:center; border-bottom:3px double #000; padding-bottom:8px; margin-bottom:14px;">
            ${cfg.logoDesa ? `<img src="${escapeHtml(resolveDriveImageUrl(cfg.logoDesa))}" style="width:68px; height:68px; object-fit:contain; margin-right:12px;" />` : ''}
            <div style="flex:1; text-align:center;">
              <div style="font-size:13pt; font-weight:bold; letter-spacing:0.5px;">PEMERINTAH KABUPATEN ${escapeHtml(cfg.kabupaten)}</div>
              <div style="font-size:13pt; font-weight:bold; letter-spacing:0.5px;">KECAMATAN ${escapeHtml(cfg.kecamatan)}</div>
              <div style="font-size:16pt; font-weight:bold; letter-spacing:1px;">KEPALA DESA ${escapeHtml(cfg.namaDesa)}</div>
              <div style="font-size:9pt; font-style:italic;">${escapeHtml(cfg.alamatKantor)}</div>
            </div>
          </div>
        `;

      const p2Nama = (tpl.pejabat2Nama || '').replace('{{NAMA}}', mapVars['{{NAMA}}']);
      const ttdHtml = tpl.ttdLayout === 'double'
        ? `
          <table style="width:100%; margin-top:24px; text-align:center; font-size:${tpl.fontSizePt || 12}pt;">
            <tr>
              <td style="width:50%; vertical-align:top;">
                <div>${escapeHtml(tpl.pejabat2Jabatan || 'Pemohon / Yang Bersangkutan')}</div>
                <div style="height:64px;"></div>
                <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(p2Nama)}</div>
              </td>
              <td style="width:50%; vertical-align:top;">
                <div>${escapeHtml(cfg.namaDesa)}, ${formatTanggalIndo(draft.tanggalSurat)}</div>
                <div>${escapeHtml(tpl.pejabat1Jabatan || 'Kepala Desa ' + cfg.namaDesa)}</div>
                <div style="height:64px;"></div>
                <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(tpl.pejabat1Nama)}</div>
                ${tpl.pejabat1Nip ? `<div>NIP. ${escapeHtml(tpl.pejabat1Nip)}</div>` : ''}
              </td>
            </tr>
          </table>
        `
        : `
          <div style="width:48%; margin-left:52%; margin-top:24px; text-align:center; font-size:${tpl.fontSizePt || 12}pt;">
            <div>${escapeHtml(cfg.namaDesa)}, ${formatTanggalIndo(draft.tanggalSurat)}</div>
            <div>${escapeHtml(tpl.pejabat1Jabatan || 'Kepala Desa ' + cfg.namaDesa)}</div>
            <div style="height:68px;"></div>
            <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(tpl.pejabat1Nama)}</div>
            ${tpl.pejabat1Nip ? `<div>NIP. ${escapeHtml(tpl.pejabat1Nip)}</div>` : ''}
          </div>
        `;

      return `
        <div style="font-family:'${escapeHtml(tpl.fontFamily || 'Times New Roman')}', serif; font-size:${tpl.fontSizePt || 12}pt; line-height:${tpl.lineHeight || 1.5}; text-align:${tpl.textAlign || 'justify'}; color:#000;">
          ${kopHtml}
          <div style="text-indent:${tpl.firstLineIndentCm || 0}cm;">
            ${body}
          </div>
          ${ttdHtml}
        </div>
      `;
    }

    function updateSuratPreviewLive() {
      const tpl = appData.templateSurat.find(t => t.id === uiState.suratDraft.templateId);
      const previewEl = document.getElementById('liveSuratPaperPreview');
      if (previewEl) {
        previewEl.innerHTML = compileMailMergeHtml(tpl, uiState.suratDraft);
      }
    }

    function renderPersuratanPage() {
      applyDynamicPrintPageCss();
      const activeTemplates = appData.templateSurat.filter(t => t.aktif !== false);
      if (!uiState.suratDraft.templateId && activeTemplates.length > 0) {
        uiState.suratDraft.templateId = activeTemplates[0].id;
        uiState.suratDraft.nomorSurat = generateNomorSuratOtomatis(activeTemplates[0]);
      }
      const selectedTpl = activeTemplates.find(t => t.id === uiState.suratDraft.templateId) || activeTemplates[0];
      const scopedPenduduk = filterByUserScope(appData.pendudukAktif);

      return `
        <div class="space-y-5">
          <!-- Header & 3 Sub-Tabs -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">Modul Pelayanan Persuratan Desa (Mail-Merge 36 Variabel)</h1>
              <p class="text-xs text-slate-500">Penerbitan surat harian, formulir nikah N1–N4, arsip digital (<strong>APP_ARSIP_SURAT</strong>), dan kalibrasi margin cetak.</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" onclick="uiState.suratSubTab='terbitkan'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold ${uiState.suratSubTab === 'terbitkan' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700'}">
                <i class="fa-solid fa-file-signature mr-1"></i> Terbitkan Surat
              </button>
              <button type="button" onclick="uiState.suratSubTab='arsip'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold ${uiState.suratSubTab === 'arsip' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700'}">
                <i class="fa-solid fa-box-archive mr-1"></i> Arsip Surat Terbit (${appData.arsipSurat.length})
              </button>
              <button type="button" onclick="uiState.suratSubTab='kertas'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold ${uiState.suratSubTab === 'kertas' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700'}">
                <i class="fa-solid fa-ruler-combined mr-1"></i> Ukuran Kertas & Margin
              </button>
            </div>
          </div>

          ${uiState.suratSubTab === 'terbitkan' ? `
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <!-- Form Input Kiri (5 Kolom) -->
              <div class="xl:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">1. Pilih Template Jenis Surat *</label>
                  <select onchange="onSelectSuratTemplate(this.value)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white">
                    ${activeTemplates.map(t => `<option value="${t.id}" ${selectedTpl && selectedTpl.id === t.id ? 'selected' : ''}>${escapeHtml(t.nama)}</option>`).join('')}
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">2. Cari & Pilih Warga Pemohon (Dari ${SHEET_DB_ACTIVE}) *</label>
                  <select onchange="uiState.suratDraft.pemohonNik=this.value; updateSuratPreviewLive();" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="">-- Pilih Warga Pemohon --</option>
                    ${scopedPenduduk.map(r => `<option value="${escapeHtml(r['NIK'])}" ${uiState.suratDraft.pemohonNik === r['NIK'] ? 'selected' : ''}>${escapeHtml(r['NAMA'])} - NIK: ${escapeHtml(r['NIK'])}</option>`).join('')}
                  </select>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nomor Surat *</label>
                    <input type="text" value="${escapeHtml(uiState.suratDraft.nomorSurat)}" oninput="uiState.suratDraft.nomorSurat=this.value; updateSuratPreviewLive();"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Terbit *</label>
                    <input type="date" value="${escapeHtml(uiState.suratDraft.tanggalSurat)}" onchange="uiState.suratDraft.tanggalSurat=this.value; updateSuratPreviewLive();"
                      class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Keperluan / Bidang Usaha *</label>
                  <input type="text" value="${escapeHtml(uiState.suratDraft.keperluan)}" oninput="uiState.suratDraft.keperluan=this.value; updateSuratPreviewLive();"
                    placeholder="Contoh: Persyaratan Administrasi Bank / Melamar Pekerjaan"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Keterangan Tambahan</label>
                  <textarea rows="2" oninput="uiState.suratDraft.keterangan=this.value; updateSuratPreviewLive();"
                    class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">${escapeHtml(uiState.suratDraft.keterangan)}</textarea>
                </div>

                ${selectedTpl && selectedTpl.isNikah ? `
                  <div class="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                    <div class="text-xs font-extrabold text-rose-800"><i class="fa-solid fa-heart mr-1"></i> Data Calon Pasangan (Formulir Nikah N1–N4)</div>
                    <input type="text" placeholder="Nama Lengkap Calon Pasangan" value="${escapeHtml(uiState.suratDraft.calonNama)}" oninput="uiState.suratDraft.calonNama=this.value.toUpperCase(); updateSuratPreviewLive();" class="w-full px-3 py-2 rounded-lg border text-xs bg-white" />
                    <div class="grid grid-cols-2 gap-2">
                      <input type="text" maxlength="16" placeholder="NIK Calon" value="${escapeHtml(uiState.suratDraft.calonNik)}" oninput="uiState.suratDraft.calonNik=this.value; updateSuratPreviewLive();" class="px-3 py-2 rounded-lg border text-xs font-mono bg-white" />
                      <input type="text" placeholder="Tempat, Tgl Lahir Calon" value="${escapeHtml(uiState.suratDraft.calonTtl)}" oninput="uiState.suratDraft.calonTtl=this.value; updateSuratPreviewLive();" class="px-3 py-2 rounded-lg border text-xs bg-white" />
                      <input type="text" placeholder="Agama Calon" value="${escapeHtml(uiState.suratDraft.calonAgama)}" oninput="uiState.suratDraft.calonAgama=this.value.toUpperCase(); updateSuratPreviewLive();" class="px-3 py-2 rounded-lg border text-xs bg-white" />
                      <input type="text" placeholder="Pekerjaan Calon" value="${escapeHtml(uiState.suratDraft.calonPekerjaan)}" oninput="uiState.suratDraft.calonPekerjaan=this.value.toUpperCase(); updateSuratPreviewLive();" class="px-3 py-2 rounded-lg border text-xs bg-white" />
                    </div>
                    <input type="text" placeholder="Alamat Lengkap Calon Pasangan" value="${escapeHtml(uiState.suratDraft.calonAlamat)}" oninput="uiState.suratDraft.calonAlamat=this.value; updateSuratPreviewLive();" class="w-full px-3 py-2 rounded-lg border text-xs bg-white" />
                  </div>
                ` : ''}

                <div class="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                  <button type="button" onclick="cetakSuratSekarang()" class="flex-1 py-3 px-4 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-print"></i> Cetak / PDF
                  </button>
                  <button type="button" onclick="simpanDanArsipkanSurat()" class="flex-1 py-3 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center justify-center gap-1.5 shadow">
                    <i class="fa-solid fa-cloud-arrow-up"></i> Simpan & Arsipkan
                  </button>
                </div>
              </div>

              <!-- Pratinjau Lembar Surat Real-Time (7 Kolom) -->
              <div class="xl:col-span-7 bg-slate-200/80 rounded-2xl p-4 sm:p-6 border border-slate-300 overflow-x-auto">
                <div class="text-xs font-bold text-slate-600 mb-3 flex items-center justify-between">
                  <span><i class="fa-solid fa-eye mr-1"></i> Pratinjau Dokumen Real-Time (${escapeHtml(appData.config.kertasSurat.ukuran)})</span>
                  <span>Margin: ${appData.config.kertasSurat.marginTop}/${appData.config.kertasSurat.marginRight}/${appData.config.kertasSurat.marginBottom}/${appData.config.kertasSurat.marginLeft} mm</span>
                </div>
                <div id="liveSuratPaperPreview" class="letter-paper mx-auto p-8 sm:p-12 rounded-sm max-w-[210mm] min-h-[270mm]">
                  ${compileMailMergeHtml(selectedTpl, uiState.suratDraft)}
                </div>
              </div>
            </div>
          ` : ''}

          ${uiState.suratSubTab === 'arsip' ? renderArsipSuratSubTab() : ''}
          ${uiState.suratSubTab === 'kertas' ? renderPengaturanKertasSubTab() : ''}
        </div>
      `;
    }

    function onSelectSuratTemplate(tplId) {
      uiState.suratDraft.templateId = tplId;
      const tpl = appData.templateSurat.find(t => t.id === tplId);
      uiState.suratDraft.nomorSurat = generateNomorSuratOtomatis(tpl);
      renderApp();
    }

    function cetakSuratSekarang() {
      const preview = document.getElementById('liveSuratPaperPreview');
      const printEl = document.getElementById('printAreaContainer');
      if (!preview || !printEl) return;
      printEl.innerHTML = preview.innerHTML;
      printEl.classList.remove('hidden');
      window.print();
      setTimeout(() => printEl.classList.add('hidden'), 500);
    }

    async function simpanDanArsipkanSurat() {
      const tpl = appData.templateSurat.find(t => t.id === uiState.suratDraft.templateId);
      const warga = appData.pendudukAktif.find(r => String(r['NIK']) === String(uiState.suratDraft.pemohonNik));
      if (!tpl || !warga) {
        showToast('Pilih template surat dan warga pemohon terlebih dahulu!', 'warning');
        return;
      }

      const renderedHtml = compileMailMergeHtml(tpl, uiState.suratDraft);
      const record = {
        id: 'ARS-' + Date.now(),
        nomorSurat: uiState.suratDraft.nomorSurat || generateNomorSuratOtomatis(tpl),
        tanggalSurat: uiState.suratDraft.tanggalSurat,
        jenisSurat: tpl.nama,
        templateId: tpl.id,
        nik: warga['NIK'],
        nama: warga['NAMA'],
        dusun: warga['DUSUN'],
        rtrw: warga['RT/RW'],
        keperluan: uiState.suratDraft.keperluan,
        keterangan: uiState.suratDraft.keterangan,
        petugas: currentUser.nama,
        htmlSnapshot: renderedHtml
      };

      appData.arsipSurat.unshift(record);
      appData.config.nomorSuratTerakhir = (parseInt(appData.config.nomorSuratTerakhir, 10) || 1) + 1;

      if (uiState.suratDraft.permohonanId) {
        const pIdx = appData.permohonanSurat.findIndex(p => p.id === uiState.suratDraft.permohonanId);
        if (pIdx !== -1) {
          appData.permohonanSurat[pIdx].status = 'Selesai / Terbit';
          appData.permohonanSurat[pIdx].nomorSuratTerbit = record.nomorSurat;
          await sendToGasBackend({
            action: 'savePermohonan',
            sheetName: 'APP_PERMOHONAN',
            record: appData.permohonanSurat[pIdx]
          }, true);
        }
        uiState.suratDraft.permohonanId = '';
      }

      await sendToGasBackend({ action: 'saveArsipSurat', record });
      await syncAppStateTabs({ APP_CONFIG: appData.config }, true);

      uiState.suratDraft.nomorSurat = generateNomorSuratOtomatis(tpl);
      renderApp();
      showToast(`Surat ${record.nomorSurat} berhasil diarsipkan ke APP_ARSIP_SURAT!`, 'success');
    }

    function renderArsipSuratSubTab() {
      const q = (uiState.arsipSearch || '').toLowerCase().trim();
      let list = appData.arsipSurat || [];
      if (q) {
        list = list.filter(a =>
          String(a.nomorSurat || '').toLowerCase().includes(q) ||
          String(a.nama || '').toLowerCase().includes(q) ||
          String(a.nik || '').toLowerCase().includes(q)
        );
      }
      if (uiState.arsipFilterJenis) {
        list = list.filter(a => a.jenisSurat === uiState.arsipFilterJenis);
      }
      const jenisOptions = [...new Set((appData.arsipSurat || []).map(a => a.jenisSurat).filter(Boolean))];

      return `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div class="flex flex-wrap gap-2 w-full sm:w-auto">
              <input type="text" value="${escapeHtml(uiState.arsipSearch)}" oninput="uiState.arsipSearch=this.value; renderApp();"
                placeholder="Cari No. Surat, Nama, atau NIK..." class="px-3 py-2 rounded-xl border border-slate-300 text-xs w-full sm:w-64" />
              <select onchange="uiState.arsipFilterJenis=this.value; renderApp();" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">Semua Jenis Surat</option>
                ${jenisOptions.map(j => `<option value="${escapeHtml(j)}" ${uiState.arsipFilterJenis === j ? 'selected' : ''}>${escapeHtml(j)}</option>`).join('')}
              </select>
            </div>
            <button type="button" onclick="exportArsipSuratCsv()" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shrink-0">
              <i class="fa-solid fa-file-csv mr-1"></i> Export RIWAYAT_SURAT.csv
            </button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <th class="p-3">Nomor Surat</th>
                  <th class="p-3">Tanggal</th>
                  <th class="p-3">Jenis Surat</th>
                  <th class="p-3">Pemohon (NIK)</th>
                  <th class="p-3">Keperluan</th>
                  <th class="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.length === 0 ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada arsip surat terbit.</td></tr>` : list.map(a => `
                  <tr class="border-b border-slate-100 hover:bg-slate-50">
                    <td class="p-3 font-mono font-bold text-emerald-800">${escapeHtml(a.nomorSurat)}</td>
                    <td class="p-3">${escapeHtml(a.tanggalSurat)}</td>
                    <td class="p-3 font-semibold">${escapeHtml(a.jenisSurat)}</td>
                    <td class="p-3 font-bold">${escapeHtml(a.nama)}<div class="font-mono text-[11px] font-normal text-slate-500">${escapeHtml(a.nik)}</div></td>
                    <td class="p-3 text-slate-600">${escapeHtml(a.keperluan || '-')}</td>
                    <td class="p-3 text-right">
                      <button type="button" onclick="cetakUlangArsipSurat('${a.id}')" class="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 font-bold hover:bg-violet-600 hover:text-white">
                        <i class="fa-solid fa-print mr-1"></i> Lihat / Cetak Ulang
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function cetakUlangArsipSurat(id) {
      const arsip = appData.arsipSurat.find(a => a.id === id);
      if (!arsip) return;
      const printEl = document.getElementById('printAreaContainer');
      printEl.innerHTML = arsip.htmlSnapshot || `<p>Nomor Surat: ${escapeHtml(arsip.nomorSurat)} - ${escapeHtml(arsip.nama)}</p>`;
      printEl.classList.remove('hidden');
      window.print();
      setTimeout(() => printEl.classList.add('hidden'), 500);
    }

    function exportArsipSuratCsv() {
      const headers = ['ID', 'Nomor Surat', 'Tanggal Surat', 'Jenis Surat', 'NIK', 'Nama', 'Dusun', 'RT/RW', 'Keperluan', 'Petugas'];
      const lines = (appData.arsipSurat || []).map(a =>
        [a.id, a.nomorSurat, a.tanggalSurat, a.jenisSurat, a.nik, a.nama, a.dusun, a.rtrw, a.keperluan, a.petugas]
          .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
      );
      const blob = new Blob(['\uFEFF' + [headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'RIWAYAT_SURAT.csv';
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

