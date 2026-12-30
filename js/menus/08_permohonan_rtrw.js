    function resetPermohonanLampiran() {
      permohonanLampiranList = [];
      renderPermohonanLampiranPreview();
    }

    function tambahItemLampiranPermohonan(itemBaru) {
      if (!itemBaru) return;
      const listItem = Array.isArray(itemBaru) ? itemBaru : [itemBaru];

      listItem.forEach((item, idx) => {
        if (!item) return;
        permohonanLampiranList.push({
          id: item.id || `lamp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`,
          nama: item.nama || item.name || `Berkas_${permohonanLampiranList.length + 1}`,
          tipe: item.tipe || item.type || 'application/octet-stream',
          dataUrl: item.dataUrl || item.url || item.base64 || '',
          file: item.file || null,
          ukuran: item.ukuran || item.size || 0
        });
      });

      renderPermohonanLampiranPreview();
    }

    function hapusItemLampiranPermohonan(idLampiran) {
      permohonanLampiranList = permohonanLampiranList.filter(item => String(item.id) !== String(idLampiran));
      renderPermohonanLampiranPreview();
    }

    function renderPermohonanLampiranPreview() {
      const container = document.getElementById('permohonanLampiranPreviewList');
      if (!container) return;

      if (!permohonanLampiranList.length) {
        container.innerHTML = `<p class="text-[11px] text-slate-400 italic">Belum ada berkas terlampir (bisa lebih dari 1 berkas).</p>`;
        return;
      }

      container.innerHTML = `
        <div class="flex flex-wrap gap-2 mt-2">
          ${permohonanLampiranList.map((item, idx) => {
            const isGambar = String(item.tipe || '').startsWith('image/') || String(item.dataUrl || '').startsWith('data:image/');
            return `
              <div class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs text-slate-700">
                ${isGambar && item.dataUrl
                  ? `<img src="${escapeHtml(item.dataUrl)}" alt="${escapeHtml(item.nama)}" class="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0" />`
                  : `<span class="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 inline-flex items-center justify-center text-[11px] font-bold shrink-0"><i class="fa-solid fa-file"></i></span>`
                }
                <div class="max-w-[160px] truncate">
                  <div class="font-semibold truncate" title="${escapeHtml(item.nama)}">${idx + 1}. ${escapeHtml(item.nama)}</div>
                  <div class="text-[10px] text-slate-400">Terlampir</div>
                </div>
                <button type="button" onclick="hapusItemLampiranPermohonan('${escapeHtml(item.id)}')"
                  title="Hapus berkas ini"
                  class="w-5 h-5 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white inline-flex items-center justify-center text-xs font-bold transition shrink-0">
                  &times;
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    async function catatMengetahuiOtomatisJikaPerlu(item, options = {}) {
      if (!item || typeof item !== 'object') return false;
      if (!bolehTampilTombolMengetahui(item)) return false;
      if (sudahPernahMengetahuiItem(item)) return false;

      const riwayat = normalisasiRiwayatPermohonan(item);
      const nowStr = getWaktuRiwayatRealtime();
      const namaPetugas = currentUser?.nama || currentUser?.username || currentUser?.role || 'Pengurus Wilayah';
      const olehLabel = getLabelPelakuDanJabatan(currentUser);
      const kunciAkun = String(currentUser?.username || currentUser?.id || namaPetugas).trim();

      if (!Array.isArray(item.mengetahuiOleh)) item.mengetahuiOleh = [];
      item.mengetahuiOleh.push({
        kunci: kunciAkun,
        oleh: olehLabel,
        nama: namaPetugas,
        jabatan: currentUser?.jabatan || '',
        role: currentUser?.role || '',
        waktu: nowStr,
        otomatis: Boolean(options.otomatis)
      });

      riwayat.push({
        status: 'Mengetahui',
        waktu: nowStr,
        oleh: olehLabel
      });

      item.riwayatStatus = riwayat;

      if (typeof saveLocalCache === 'function') saveLocalCache();

      if (typeof sendToGasBackend === 'function') {
        await sendToGasBackend({
          action: 'savePermohonan',
          sheetName: 'APP_PERMOHONAN',
          record: item
        });
      }

      if (options.rerenderTable && typeof renderApp === 'function') {
        renderApp();
      }
      return true;
    }

    async function ubahStatusPermohonanJenjang(id, statusBaru, labelRiwayat) {
      if (!Array.isArray(appData?.permohonanSurat)) return;
      const idx = appData.permohonanSurat.findIndex(p => String(p.id) === String(id));
      if (idx === -1) return;

      const item = appData.permohonanSurat[idx];
      const riwayat = normalisasiRiwayatPermohonan(item);
      const nowStr = getWaktuRiwayatRealtime();
      const olehLabel = getLabelPelakuDanJabatan(currentUser);
      const labelTarget = labelRiwayat || statusBaru;

      const isSelesai = sudahTercatatRiwayatStatus(item, 'Selesai / Terbit');
      const isDiproses = sudahTercatatRiwayatStatus(item, 'Diproses ke Surat');
      const isSiapCetak = sudahTercatatRiwayatStatus(item, 'Siap Cetak di Desa');

      if (statusBaru === 'Siap Cetak di Desa' && (isSiapCetak || isDiproses || isSelesai)) return;
      if (statusBaru === 'Selesai / Terbit' && isSelesai) return;

      riwayat.push({
        status: labelTarget,
        waktu: nowStr,
        oleh: olehLabel
      });

      item.status = statusBaru;
      item.riwayatStatus = riwayat;

      if (typeof saveLocalCache === 'function') saveLocalCache();
      if (typeof renderApp === 'function') renderApp();

      if (typeof sendToGasBackend === 'function') {
        await sendToGasBackend({
          action: 'savePermohonan',
          sheetName: 'APP_PERMOHONAN',
          record: item
        });
      }
      if (typeof showToast === 'function') {
        showToast(`Status permohonan diperbarui menjadi "${statusBaru}".`, 'success');
      }
    }
    
    function getWaktuRiwayatRealtime() {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      const tgl = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const jam = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      return `${tgl} ${jam}`;
    }

    function getLabelPelakuDanJabatan(userObj) {
      const nama = String(userObj?.nama || userObj?.username || 'Petugas').trim();
      const jabatan = String(userObj?.jabatan || userObj?.role || '').trim();
      if (!jabatan || jabatan.toLowerCase() === nama.toLowerCase()) {
        return nama;
      }
      return `${nama} (${jabatan})`;
    }    

    async function konfirmasiMengetahuiPermohonan(id) {
      if (!Array.isArray(appData?.permohonanSurat)) return;
      const idx = appData.permohonanSurat.findIndex(p => String(p.id) === String(id));
      if (idx === -1) return;

      const item = appData.permohonanSurat[idx];
      if (sudahPernahMengetahuiItem(item)) return;

      await catatMengetahuiOtomatisJikaPerlu(item, { otomatis: false, rerenderTable: true });
      if (typeof showToast === 'function') {
        showToast('Konfirmasi "Mengetahui" berhasil dicatat.', 'success');
      }
    }    
    
    function normalisasiRiwayatPermohonan(item) {
      if (Array.isArray(item?.riwayatStatus) && item.riwayatStatus.length > 0) {
        return item.riwayatStatus;
      }
      return [
        {
          status: 'Diajukan',
          waktu: item?.tanggal || '-',
          oleh: item?.pengaju || item?.namaPemohon || 'Sistem'
        }
      ];
    }    

    function getDaftarLampiranPermohonanItem(item) {
      const paths = [];
      if (Array.isArray(item?.lampiranPaths) && item.lampiranPaths.length > 0) {
        item.lampiranPaths.forEach(p => { if (p) paths.push(String(p).trim()); });
      } else if (item?.lampiranPath) {
        String(item.lampiranPath).split('|').forEach(p => {
          const clean = p.trim();
          if (clean && clean !== '-') paths.push(clean);
        });
      }
      return paths;
    }

    function bukaZoomFotoLampiran(src, judul = 'Pratinjau Lampiran') {
      if (!src) return;
      const html = `
        <div class="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-700">
          <h3 class="text-sm font-bold truncate pr-3">${escapeHtml(judul)}</h3>
          <div class="flex items-center gap-2 shrink-0">
            <a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer"
              class="px-3 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold">
              Tab Baru
            </a>
            <button type="button" onclick="closeGlobalModal()"
              class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold">
              Tutup
            </button>
          </div>
        </div>
        <div class="p-4 bg-slate-950 flex items-center justify-center max-h-[82vh] overflow-auto">
          <img src="${escapeHtml(src)}" alt="${escapeHtml(judul)}"
            class="max-w-full max-h-[76vh] object-contain rounded-lg shadow-2xl" />
        </div>
      `;
      if (typeof openGlobalModal === 'function') {
        openGlobalModal(html);
      } else {
        window.open(src, '_blank', 'noopener,noreferrer');
      }
    }

    function bukaDetailPermohonanModal(id) {
      const list = Array.isArray(appData?.permohonanSurat) ? appData.permohonanSurat : [];
      const item = list.find(p => String(p.id) === String(id));
      if (!item) {
        if (typeof showToast === 'function') showToast('Data permohonan tidak ditemukan.', 'error');
        return;
      }

      if (bolehTampilTombolMengetahui(item) && !sudahPernahMengetahuiItem(item)) {
        catatMengetahuiOtomatisJikaPerlu(item, { otomatis: true, rerenderTable: false });
      }

      const lampiranList = getDaftarLampiranPermohonanItem(item);
      const riwayatList = normalisasiRiwayatPermohonan(item);
            
      const lampiranHtml = lampiranList.length === 0
        ? `<p class="text-xs text-slate-400 italic">Tidak ada berkas lampiran.</p>`
        : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${lampiranList.map((rawPath, idx) => {
              const isPdf = /\.pdf(\?|$)/i.test(rawPath) || String(rawPath).startsWith('data:application/pdf');
              const resolvedUrl = typeof resolveDriveImageUrl === 'function'
                ? resolveDriveImageUrl(rawPath, 'file')
                : rawPath;
              const namaPendek = rawPath.split('/').pop() || `Lampiran_${idx + 1}`;

              if (isPdf) {
                return `
                  <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-slate-800 truncate" title="${escapeHtml(namaPendek)}">
                        <i class="fa-solid fa-file-pdf text-rose-600 mr-1.5"></i>${idx + 1}. ${escapeHtml(namaPendek)}
                      </div>
                      <div class="text-[11px] text-slate-500">Dokumen PDF</div>
                    </div>
                    <a href="${escapeHtml(resolvedUrl)}" target="_blank" rel="noopener noreferrer"
                      class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0">
                      Buka PDF
                    </a>
                  </div>
                `;
              }

              return `
                <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                  <div class="text-xs font-bold text-slate-800 truncate" title="${escapeHtml(namaPendek)}">
                    ${idx + 1}. ${escapeHtml(namaPendek)}
                  </div>
                  <img src="${escapeHtml(resolvedUrl)}" alt="${escapeHtml(namaPendek)}"
                    onerror="muatGambarLampiranGas(this, '${escapeHtml(rawPath)}')"
                    onclick="bukaZoomFotoLampiran(this.src, '${escapeHtml(namaPendek)}')"
                    title="Klik untuk memperbesar / fullscreen"
                    class="w-full h-36 object-cover rounded-lg border border-slate-200 bg-white cursor-zoom-in hover:opacity-95 transition" />                  <div class="flex justify-end">
                    <button type="button"
                      onclick="const img = this.closest('.space-y-2')?.querySelector('img'); bukaZoomFotoLampiran(img ? img.src : '${escapeHtml(resolvedUrl)}', '${escapeHtml(namaPendek)}')"
                      class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold">
                      <i class="fa-solid fa-magnifying-glass-plus mr-1"></i>Zoom / Fullscreen
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>`;

      const riwayatHtml = `
        <div class="space-y-2 border-l-2 border-emerald-500 pl-3.5 ml-1">
          ${riwayatList.map((r, i) => `
            <div class="relative bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              <div class="text-xs font-bold text-slate-800">${i + 1}. ${escapeHtml(r.status || '-')}</div>
              <div class="text-[11px] text-slate-500 mt-0.5">
                ${escapeHtml(r.waktu || '-')} &bull; Oleh: <span class="font-semibold text-slate-700">${escapeHtml(r.oleh || '-')}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      const modalHtml = `
        <div class="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-white">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Detail Permohonan Pengantar RT/RW</h3>
            <p class="text-xs text-slate-500">ID: <span class="font-mono">${escapeHtml(item.id || '-')}</span> &bull; Tanggal: ${escapeHtml(item.tanggal || '-')}</p>
          </div>
          <button type="button" onclick="closeGlobalModal()"
            class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">
            &times;
          </button>
        </div>
        <div class="p-4 sm:p-5 space-y-5 max-h-[80vh] overflow-y-auto bg-white text-left">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div><span class="text-slate-400">Nama Pemohon:</span> <span class="font-bold text-slate-800">${escapeHtml(item.namaPemohon || '-')}</span></div>
            <div><span class="text-slate-400">NIK:</span> <span class="font-mono font-semibold text-slate-800">${escapeHtml(item.nikPemohon || '-')}</span></div>
            <div><span class="text-slate-400">Wilayah:</span> <span class="font-semibold text-slate-800">${escapeHtml(item.dusun || '-')} &bull; ${escapeHtml(item.rtrw || '-')}</span></div>
            <div><span class="text-slate-400">Status Saat Ini:</span> <span class="font-bold text-emerald-700">${escapeHtml(item.status || '-')}</span></div>
            <div class="sm:col-span-2"><span class="text-slate-400">Jenis Surat:</span> <span class="font-bold text-slate-800">${escapeHtml(item.jenisSurat || '-')}</span></div>
            <div class="sm:col-span-2"><span class="text-slate-400">Keperluan:</span> <span class="text-slate-700">${escapeHtml(item.keperluan || '-')}</span></div>
          </div>

          <div class="space-y-2">
            <h4 class="text-xs font-extrabold uppercase tracking-wide text-slate-700">Daftar Lampiran (${lampiranList.length})</h4>
            ${lampiranHtml}
          </div>

          <div class="space-y-2">
            <h4 class="text-xs font-extrabold uppercase tracking-wide text-slate-700">Riwayat Status</h4>
            ${riwayatHtml}
          </div>
        </div>
      `;

      if (typeof openGlobalModal === 'function') {
        openGlobalModal(modalHtml);
      }
    }

    function konfirmasiHapusPermohonanModal(pesan, onConfirm) {
      window.__onConfirmHapusPermohonan = onConfirm;
      const html = `
        <div class="p-5 space-y-4">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Konfirmasi Hapus Data</h3>
              <p class="text-xs text-slate-600 mt-1">${escapeHtml(pesan)}</p>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeGlobalModal()"
              class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50">
              Batal
            </button>
            <button type="button" onclick="closeGlobalModal(); if(typeof window.__onConfirmHapusPermohonan==='function'){ window.__onConfirmHapusPermohonan(); window.__onConfirmHapusPermohonan=null; }"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
              Ya, Hapus
            </button>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    function canUserHapusPermohonan() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canDeletePermohonan);
    }

    function hapusPermohonanItem(id) {
      if (!canUserHapusPermohonan()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak menghapus data permohonan.', 'error');
        }
        return;
      }
      if (!Array.isArray(appData?.permohonanSurat)) return;

      konfirmasiHapusPermohonanModal('Yakin ingin menghapus data permohonan ini? Tindakan tidak dapat dibatalkan.', async () => {
        appData.permohonanSurat = appData.permohonanSurat.filter(p => String(p.id) !== String(id));

        if (typeof saveLocalCache === 'function') saveLocalCache();
        if (typeof renderApp === 'function') renderApp();

        if (typeof sendToGasBackend === 'function') {
          await sendToGasBackend({
            action: 'deletePermohonan',
            sheetName: 'APP_PERMOHONAN',
            id
          });
        }
        if (typeof showToast === 'function') {
          showToast('Data permohonan berhasil dihapus.', 'success');
        }
      });
    }

    function normalisasiTanggalIsoPermohonan(val) {
      if (!val) return '';
      const s = String(val).trim();
      const isoMatch = s.match(/(\d{4}-\d{2}-\d{2})/);
      if (isoMatch) return isoMatch[1];
      const dmyMatch = s.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
      if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
      const dt = new Date(s);
      if (!Number.isNaN(dt.getTime())) {
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      return '';
    }

    function getNamaPemohonPermohonan_(p) {
      return String(p?.namaPemohon || p?.pemohon || '-').trim();
    }

    function getNikPemohonPermohonan_(p) {
      return String(p?.nikPemohon || p?.nik || '-').trim();
    }

    function getFilteredPermohonanSuratList() {
      const scopedList = typeof filterByUserScope === 'function'
        ? filterByUserScope(Array.isArray(appData?.permohonanSurat) ? appData.permohonanSurat : [])
        : (Array.isArray(appData?.permohonanSurat) ? appData.permohonanSurat : []);
      const rawList = Array.isArray(scopedList) ? scopedList : [];
      const q = String(uiState.permohonanSearch || '').trim().toLowerCase();
      const fStatus = String(uiState.permohonanFilterStatus || 'SEMUA');
      const fWilayah = String(uiState.permohonanFilterWilayah || 'SEMUA');

      return rawList.filter(p => {
        const matchStatus = fStatus === 'SEMUA' || String(p.status || '') === fStatus;
        const labelWil = `${p.dusun || '-'} | ${p.rtrw || '-'}`;
        const matchWil = fWilayah === 'SEMUA' || labelWil === fWilayah;
        const hay = [
          p.id, p.tanggal, p.namaPemohon, p.nikPemohon,
          p.dusun, p.rtrw, p.jenisSurat, p.keperluan, p.status
        ].map(v => String(v || '').toLowerCase()).join(' ');
        const matchQ = !q || hay.includes(q);
        return matchStatus && matchWil && matchQ;
      });
    }

    function canUserExportPermohonan() {
      if (!currentUser) return false;
      return currentUser.role === 'admin_lengkap' || Boolean(currentUser.canExportPermohonan);
    }

    function exportPermohonanKeExcel() {
      if (!canUserExportPermohonan()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak akses untuk export data permohonan.', 'error');
        }
        return;
      }

      const baseRows = getFilteredPermohonanSuratList();
      if (!baseRows.length) {
        if (typeof showToast === 'function') {
          showToast('Tidak ada data permohonan untuk di-export.', 'warning');
        }
        return;
      }

      const tanggalValid = baseRows
        .map(p => normalisasiTanggalIsoPermohonan(p.tanggal))
        .filter(Boolean)
        .sort();
      const minTgl = tanggalValid[0] || new Date().toISOString().slice(0, 10);
      const maxTgl = tanggalValid[tanggalValid.length - 1] || new Date().toISOString().slice(0, 10);

      const html = `
        <div class="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-white">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Export Riwayat Permohonan ke Excel</h3>
            <p class="text-xs text-slate-500">Pilih rentang tanggal data permohonan yang ingin di-export (mengikuti filter aktif).</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">&times;</button>
        </div>
        <form onsubmit="konfirmasiExportPermohonanPeriode(event)" class="p-4 sm:p-5 space-y-4 bg-white text-left">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold mb-1">Tanggal Mulai *</label>
              <input id="exportPermTglMulai" type="date" required value="${minTgl}"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Tanggal Selesai *</label>
              <input id="exportPermTglSelesai" type="date" required value="${maxTgl}"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
          </div>
          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            Total data terfilter saat ini: <strong>${baseRows.length} data</strong> (rentang tersedia: <strong>${minTgl}</strong> s.d. <strong>${maxTgl}</strong>). Kosongkan atau samakan dengan batas yang diinginkan lalu klik <strong>Export Excel</strong>.
          </div>
          <div class="pt-2 border-t flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border text-xs font-bold">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i class="fa-solid fa-file-excel"></i> Export Excel
            </button>
          </div>
        </form>
      `;

      if (typeof openGlobalModal === 'function') {
        openGlobalModal(html);
      }
    }

    function konfirmasiExportPermohonanPeriode(e) {
      e.preventDefault();
      if (!canUserExportPermohonan()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak akses untuk export data permohonan.', 'error');
        }
        return;
      }

      const tglMulai = String(document.getElementById('exportPermTglMulai')?.value || '').trim();
      const tglSelesai = String(document.getElementById('exportPermTglSelesai')?.value || '').trim();
      if (!tglMulai || !tglSelesai) return;

      if (tglMulai > tglSelesai) {
        if (typeof showToast === 'function') {
          showToast('Tanggal mulai tidak boleh melebihi tanggal selesai.', 'error');
        }
        return;
      }

      const baseRows = getFilteredPermohonanSuratList();
      const rows = baseRows.filter(p => {
        const iso = normalisasiTanggalIsoPermohonan(p.tanggal);
        return iso && iso >= tglMulai && iso <= tglSelesai;
      });

      if (!rows.length) {
        if (typeof showToast === 'function') {
          showToast(`Tidak ada data permohonan pada periode ${tglMulai} s.d. ${tglSelesai}.`, 'warning');
        }
        return;
      }

      const gasUrl = String(
        appData?.config?.gasWebAppUrl ||
        (typeof DEFAULT_GAS_WEB_APP_URL !== 'undefined' ? DEFAULT_GAS_WEB_APP_URL : '') ||
        ''
      ).trim();
      const folderId = String(
        appData?.config?.driveMainFolderId ||
        (typeof DEFAULT_DRIVE_MAIN_FOLDER_ID !== 'undefined' ? DEFAULT_DRIVE_MAIN_FOLDER_ID : '') ||
        ''
      ).trim();

      const escCell = (v) => String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

      const resolveLampiranExportLink = (item) => {
        if (!item) return '';
        if (typeof item === 'string') {
          const s = item.trim();
          if (!s) return '';
          if (/^https?:\/\//i.test(s)) return s;

          const idxMap = (typeof driveFileIndexMap === 'object' && driveFileIndexMap) ? driveFileIndexMap : null;
          const appPhotoMap = (typeof appData?.photoUrlMap === 'object' && appData.photoUrlMap) ? appData.photoUrlMap : null;
          const winCache = (typeof window !== 'undefined' && window.__permohonanLampiranCache) ? window.__permohonanLampiranCache : null;

          const cached =
            (idxMap && (idxMap[s] || idxMap[s.toLowerCase()])) ||
            (appPhotoMap && (appPhotoMap[s] || appPhotoMap[s.toLowerCase()])) ||
            (winCache && (winCache[s] || winCache[s.toLowerCase()]));

          if (cached) {
            if (typeof cached === 'string' && /^https?:\/\//i.test(cached)) return cached;
            if (typeof cached === 'object') {
              if (cached.url && /^https?:\/\//i.test(cached.url)) return cached.url;
              if (cached.thumbnailUrl && /^https?:\/\//i.test(cached.thumbnailUrl)) return cached.thumbnailUrl;
              if (cached.fileId || cached.id) {
                return `https://drive.google.com/file/d/${encodeURIComponent(cached.fileId || cached.id)}/view`;
              }
            }
          }

          if (gasUrl) {
            const sep = gasUrl.includes('?') ? '&' : '?';
            return `${gasUrl}${sep}action=getFile&path=${encodeURIComponent(s)}&folderId=${encodeURIComponent(folderId)}`;
          }
          return '';
        }

        if (typeof item === 'object') {
          if (item.url && /^https?:\/\//i.test(item.url)) return item.url;
          if (item.thumbnailUrl && /^https?:\/\//i.test(item.thumbnailUrl)) return item.thumbnailUrl;
          if (item.fileId || item.id) {
            return `https://drive.google.com/file/d/${encodeURIComponent(item.fileId || item.id)}/view`;
          }
          const p = item.path || item.relativePath || item.lampiranPath || item.dataUrl || '';
          if (p) return resolveLampiranExportLink(p);
        }
        return '';
      };

      const trHtml = rows.map((p, idx) => {
        const riwayatArr = typeof normalisasiRiwayatPermohonan === 'function'
          ? normalisasiRiwayatPermohonan(p)
          : [];
        const riwayatRingkas = riwayatArr
          .map(r => `${r.status || '-'} (${r.waktu || '-'}) oleh ${r.oleh || '-'}`)
          .join(' | ');
        const lampiranArr = typeof getDaftarLampiranPermohonanItem === 'function'
          ? getDaftarLampiranPermohonanItem(p)
          : [];

        const lampiranLinksHtml = lampiranArr.length > 0
          ? lampiranArr.map((item, i) => {
              const rawLabel = (typeof item === 'object' && (item.nama || item.name || item.path))
                ? String(item.nama || item.name || item.path).split('/').pop()
                : (typeof item === 'string' ? String(item).split('/').pop() : `Berkas ${i + 1}`);
              const href = resolveLampiranExportLink(item);
              return href
                ? `<a href="${escCell(href)}" target="_blank" rel="noopener">${escCell(rawLabel || `Berkas ${i + 1}`)}</a>`
                : escCell(rawLabel || `Berkas ${i + 1}`);
            }).join('<br/>')
          : '-';

        return `
          <tr>
            <td>${idx + 1}</td>
            <td>${escCell(p.id || '-')}</td>
            <td>${escCell(p.tanggal || '-')}</td>
            <td>${escCell(p.namaPemohon || '-')}</td>
            <td>'${escCell(p.nikPemohon || '-')}</td>
            <td>${escCell(p.dusun || '-')}</td>
            <td>${escCell(p.rtrw || '-')}</td>
            <td>${escCell(p.jenisSurat || '-')}</td>
            <td>${escCell(p.keperluan || '-')}</td>
            <td>${escCell(p.status || 'Menunggu Verifikasi RT/RW')}</td>
            <td>${lampiranLinksHtml}</td>
            <td>${escCell(riwayatRingkas || '-')}</td>
          </tr>
        `;
      }).join('');

      const tableHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:x="urn:schemas-microsoft-com:office:excel"
              xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
        </head>
        <body>
          <table border="1">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Permohonan</th>
                <th>Tanggal</th>
                <th>Nama Pemohon</th>
                <th>NIK Pemohon</th>
                <th>Dusun</th>
                <th>RT/RW</th>
                <th>Jenis Surat</th>
                <th>Keperluan</th>
                <th>Status Saat Ini</th>
                <th>Link Berkas Lampiran</th>
                <th>Riwayat Status</th>
              </tr>
            </thead>
            <tbody>${trHtml}</tbody>
          </table>
        </body>
        </html>
      `;

      const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Riwayat_Permohonan_RTRW_${tglMulai}_sd_${tglSelesai}.xls`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      if (typeof closeGlobalModal === 'function') closeGlobalModal();
      if (typeof showToast === 'function') {
        showToast(`Berhasil meng-export ${rows.length} data permohonan (${tglMulai} s.d. ${tglSelesai}) ke Excel.`, 'success');
      }
    }

    function bukaModalHapusPermohonanPeriode() {
      if (typeof canUserHapusPermohonan === 'function' && !canUserHapusPermohonan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menghapus riwayat permohonan.', 'error');
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const html = `
        <div class="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-white">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Hapus Riwayat Permohonan Berdasarkan Rentang Tanggal</h3>
            <p class="text-xs text-slate-500">Data permohonan yang berada pada periode tanggal terpilih akan dihapus permanen.</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">&times;</button>
        </div>
        <form onsubmit="konfirmasiHapusPermohonanPeriode(event)" class="p-4 sm:p-5 space-y-4 bg-white text-left">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold mb-1">Tanggal Mulai *</label>
              <input id="hapusPermTglMulai" type="date" required value="${today}"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Tanggal Selesai *</label>
              <input id="hapusPermTglSelesai" type="date" required value="${today}"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
            </div>
          </div>
          <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            Pastikan rentang tanggal sudah benar sebelum menghapus. Perubahan akan disimpan dan disinkronkan ke <strong>APP_PERMOHONAN</strong>.
          </div>
          <div class="pt-2 border-t flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border text-xs font-bold">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
              Hapus Sesuai Periode
            </button>
          </div>
        </form>
      `;

      if (typeof openGlobalModal === 'function') {
        openGlobalModal(html);
      }
    }

    async function konfirmasiHapusPermohonanPeriode(e) {
      e.preventDefault();
      if (typeof canUserHapusPermohonan === 'function' && !canUserHapusPermohonan()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk menghapus riwayat permohonan.', 'error');
        return;
      }

      const tglMulai = String(document.getElementById('hapusPermTglMulai')?.value || '').trim();
      const tglSelesai = String(document.getElementById('hapusPermTglSelesai')?.value || '').trim();
      if (!tglMulai || !tglSelesai) return;

      if (tglMulai > tglSelesai) {
        if (typeof showToast === 'function') showToast('Tanggal mulai tidak boleh melebihi tanggal selesai.', 'error');
        return;
      }

      const semua = Array.isArray(appData?.permohonanSurat) ? appData.permohonanSurat : [];
      const cocok = semua.filter(p => {
        const iso = normalisasiTanggalIsoPermohonan(p.tanggal);
        return iso && iso >= tglMulai && iso <= tglSelesai;
      });

      if (cocok.length === 0) {
        if (typeof showToast === 'function') {
          showToast(`Tidak ditemukan riwayat permohonan pada rentang ${tglMulai} s.d. ${tglSelesai}.`, 'warning');
        }
        return;
      }

      const yakin = confirm(`Hapus ${cocok.length} data permohonan pada periode ${tglMulai} s.d. ${tglSelesai}?`);
      if (!yakin) return;

      const idTerhapus = new Set(cocok.map(p => String(p.id)));
      appData.permohonanSurat = semua.filter(p => !idTerhapus.has(String(p.id)));

      if (typeof closeGlobalModal === 'function') closeGlobalModal();
      if (typeof saveLocalCache === 'function') saveLocalCache();
      if (typeof renderApp === 'function') renderApp();

      if (typeof sendToGasBackend === 'function') {
        for (const p of cocok) {
          await sendToGasBackend({
            action: 'deletePermohonan',
            sheetName: 'APP_PERMOHONAN',
            id: p.id
          }, true);
        }
      } else if (typeof syncAppStateTabs === 'function') {
        await syncAppStateTabs({ APP_PERMOHONAN: appData.permohonanSurat });
      }

      if (typeof showToast === 'function') {
        showToast(`${cocok.length} riwayat permohonan (${tglMulai} s.d. ${tglSelesai}) berhasil dihapus.`, 'success');
      }
    }  

    /*************************************************************************
     * 16. MODUL PERMOHONAN RT/RW & INFO WILAYAH
     *************************************************************************/
    window.__permohonanLampiranCache = window.__permohonanLampiranCache || {};

    function renderPermohonanRtRwPage() {
      const bisaAjukanPengantar = typeof canUserAjukanPengantar === 'function' ? canUserAjukanPengantar() : true;
      const bisaKirimInfoRtRw = typeof canUserKirimInfoRtRw === 'function' ? canUserKirimInfoRtRw() : true;
      const bisaHapus = typeof canUserHapusPermohonan === 'function' ? canUserHapusPermohonan() : false;
      const bisaExport = typeof canUserExportPermohonan === 'function' ? canUserExportPermohonan() : false;
      const list = filterByUserScope(appData.permohonanSurat);
      const infoList = filterByUserScope(appData.permohonanKeRtRw);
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

      return `
        <div class="space-y-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 class="text-xl font-extrabold text-slate-900">Permohonan Pengantar RT/RW & Instruksi Wilayah</h1>
              <p class="text-xs text-slate-500">Alur pelayanan berjenjang RT/RW ke Kantor Desa (<strong>APP_PERMOHONAN</strong> & <strong>APP_PERMOHONAN_RTRW</strong>).</p>
            </div>
            ${(bisaExport || bisaHapus) ? `
              <div class="flex flex-wrap items-center gap-2 text-xs">
                ${bisaExport ? `
                  <button type="button" onclick="exportPermohonanKeExcel()"
                    class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5">
                    <i class="fa-solid fa-file-excel"></i> Export Excel
                  </button>
                ` : ''}
                ${bisaHapus ? `
                  <button type="button" onclick="bukaModalHapusPermohonanPeriode()"
                    class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold inline-flex items-center gap-1.5 transition">
                    <i class="fa-solid fa-calendar-xmark"></i> Hapus Periode
                  </button>
                ` : ''}
              </div>
            ` : ''}
            <div class="flex flex-wrap gap-2">
              <button type="button" onclick="uiState.rtrwSubTab='daftar'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold ${uiState.rtrwSubTab === 'daftar' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700'}">
                Daftar Permohonan (${list.length})
              </button>
              ${bisaAjukanPengantar ? `
                <button type="button" onclick="uiState.rtrwSubTab='ajukan'; renderApp();"
                  class="px-4 py-2 rounded-xl text-xs font-bold ${uiState.rtrwSubTab === 'ajukan' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700'}">
                  + Ajukan Pengantar RT/RW
                </button>
              ` : ''}
              <button type="button" onclick="uiState.rtrwSubTab='info_rtrw'; renderApp();"
                class="px-4 py-2 rounded-xl text-xs font-bold ${uiState.rtrwSubTab === 'info_rtrw' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 text-slate-700'}">
                Permohonan / Info ke RT/RW (${infoList.length})
              </button>
            </div>
          </div>

          ${uiState.rtrwSubTab === 'daftar' ? (() => {
            const scopedList = typeof filterByUserScope === 'function'
              ? filterByUserScope(Array.isArray(appData?.permohonanSurat) ? appData.permohonanSurat : [])
              : (Array.isArray(appData?.permohonanSurat) ? appData.permohonanSurat : []);
            const rawList = Array.isArray(scopedList) ? scopedList : [];
            const q = String(uiState.permohonanSearch || '').trim().toLowerCase();
            const fStatus = String(uiState.permohonanFilterStatus || 'SEMUA');
            const fWilayah = String(uiState.permohonanFilterWilayah || 'SEMUA');
            const perPage = Number(uiState.permohonanPerPage || 10);
            const currentPage = Math.max(1, Number(uiState.permohonanPage || 1));

            const wilayahOptions = [...new Set(
              rawList.map(p => `${p.dusun || '-'} | ${p.rtrw || '-'}`).filter(Boolean)
            )];

            const filtered = rawList.filter(p => {
              const matchStatus = fStatus === 'SEMUA' || String(p.status || '') === fStatus;
              const labelWil = `${p.dusun || '-'} | ${p.rtrw || '-'}`;
              const matchWil = fWilayah === 'SEMUA' || labelWil === fWilayah;
              const hay = [
                p.id, p.tanggal, p.namaPemohon, p.nikPemohon,
                p.dusun, p.rtrw, p.jenisSurat, p.keperluan, p.status
              ].map(v => String(v || '').toLowerCase()).join(' ');
              const matchQ = !q || hay.includes(q);
              return matchStatus && matchWil && matchQ;
            });

            const totalItems = filtered.length;
            const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
            const safePage = Math.min(currentPage, totalPages);
            const startIdx = (safePage - 1) * perPage;
            const pageItems = filtered.slice(startIdx, startIdx + perPage);

            const jenjang = getRoleJenjangPermohonan();
            const bisaHapus = canUserHapusPermohonan();

            return `
              <div class="space-y-3">
                <div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div class="flex flex-col sm:flex-row flex-wrap gap-2 flex-1">
                    <input type="text"
                      value="${escapeHtml(uiState.permohonanSearch || '')}"
                      oninput="uiState.permohonanSearch = this.value; uiState.permohonanPage = 1; renderApp();"
                      placeholder="Cari nama, NIK, jenis surat, keperluan..."
                      class="px-3 py-2 rounded-xl border border-slate-200 text-xs w-full sm:w-64 focus:outline-none focus:border-emerald-500" />

                    <select onchange="uiState.permohonanFilterStatus = this.value; uiState.permohonanPage = 1; renderApp();"
                      class="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700">
                      <option value="SEMUA" ${fStatus === 'SEMUA' ? 'selected' : ''}>Semua Status</option>
                      <option value="Diajukan" ${fStatus === 'Diajukan' ? 'selected' : ''}>Diajukan</option>
                      <option value="Menunggu Verifikasi" ${fStatus === 'Menunggu Verifikasi' ? 'selected' : ''}>Menunggu Verifikasi</option>
                      <option value="Mengetahui" ${fStatus === 'Mengetahui' ? 'selected' : ''}>Mengetahui</option>
                      <option value="Siap Cetak di Desa" ${fStatus === 'Siap Cetak di Desa' ? 'selected' : ''}>Siap Cetak di Desa</option>
                      <option value="Diproses ke Surat" ${fStatus === 'Diproses ke Surat' ? 'selected' : ''}>Diproses ke Surat</option>
                      <option value="Selesai / Terbit" ${fStatus === 'Selesai / Terbit' ? 'selected' : ''}>Selesai / Terbit</option>
                    </select>

                    <select onchange="uiState.permohonanFilterWilayah = this.value; uiState.permohonanPage = 1; renderApp();"
                      class="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700">
                      <option value="SEMUA" ${fWilayah === 'SEMUA' ? 'selected' : ''}>Semua Wilayah</option>
                      ${wilayahOptions.map(w => `
                        <option value="${escapeHtml(w)}" ${fWilayah === w ? 'selected' : ''}>${escapeHtml(w)}</option>
                      `).join('')}
                    </select>
                  </div>

                  <div class="flex items-center gap-2 text-xs text-slate-600 shrink-0">
                    <span>Tampil:</span>
                    <select onchange="uiState.permohonanPerPage = Number(this.value); uiState.permohonanPage = 1; renderApp();"
                      class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800">
                      <option value="10" ${perPage === 10 ? 'selected' : ''}>10</option>
                      <option value="25" ${perPage === 25 ? 'selected' : ''}>25</option>
                      <option value="50" ${perPage === 50 ? 'selected' : ''}>50</option>
                    </select>
                    <span class="text-slate-400">(${totalItems} data)</span>
                  </div>
                </div>

                <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr class="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                          <th class="p-3">Tanggal & Pemohon</th>
                          <th class="p-3">Wilayah</th>
                          <th class="p-3">Jenis Surat & Keperluan</th>
                          <th class="p-3">Lampiran</th>
                          <th class="p-3">Riwayat Status</th>
                          <th class="p-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${pageItems.length === 0
                          ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada permohonan pengantar RT/RW.</td></tr>`
                          : pageItems.map(p => {
                              const lampiranArr = getDaftarLampiranPermohonanItem(p);
                              const riwayatArr = normalisasiRiwayatPermohonan(p);
                              const riwayatTerakhir = riwayatArr[riwayatArr.length - 1];

                              return `
                                <tr onclick="bukaDetailPermohonanModal('${escapeHtml(p.id)}')"
                                  class="border-b border-slate-100 hover:bg-emerald-50/40 cursor-pointer transition">
                                  <td class="p-3">
                                    <div class="text-[11px] text-slate-400">${escapeHtml(p.tanggal || '-')}</div>
                                    <div class="font-bold text-slate-900">${escapeHtml(p.namaPemohon || '-')}</div>
                                    <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(p.nikPemohon || '-')}</div>
                                  </td>
                                  <td class="p-3">
                                    <div class="font-semibold text-slate-800">${escapeHtml(p.dusun || '-')}</div>
                                    <div class="text-[11px] text-slate-500">RT/RW ${escapeHtml(p.rtrw || '-')}</div>
                                  </td>
                                  <td class="p-3 font-semibold text-slate-800">
                                    ${escapeHtml(p.jenisSurat || '-')}
                                    <div class="text-[11px] font-normal text-slate-500">${escapeHtml(p.keperluan || '-')}</div>
                                  </td>
                                  <td class="p-3">
                                    ${lampiranArr.length > 0
                                      ? `<span class="px-2 py-1 rounded bg-sky-50 text-sky-700 font-mono text-[10px]">${lampiranArr.length} berkas</span>`
                                      : `<span class="text-slate-400">-</span>`
                                    }
                                  </td>
                                  <td class="p-3">
                                    <div class="font-bold text-emerald-700">${escapeHtml(p.status || 'Menunggu Verifikasi RT/RW')}</div>
                                    <div class="text-[11px] text-slate-500 mt-0.5">
                                      Riwayat (${riwayatArr.length}): ${escapeHtml(riwayatTerakhir?.status || '-')}
                                      ${riwayatTerakhir?.waktu ? ` (${escapeHtml(riwayatTerakhir.waktu)})` : ''}
                                    </div>
                                  </td>
                                  <td class="p-3 text-right space-x-1 whitespace-nowrap" onclick="event.stopPropagation();">
                                    ${bolehTampilTombolMengetahui(p) ? (
                                      sudahPernahMengetahuiItem(p)
                                        ? `<button type="button" disabled
                                            class="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-[11px] font-bold cursor-not-allowed">
                                            Sudah Diketahui
                                          </button>`
                                        : `<button type="button"
                                            onclick="konfirmasiMengetahuiPermohonan('${escapeHtml(p.id)}')"
                                            class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">
                                            Mengetahui
                                          </button>`
                                    ) : ''}

                                    ${jenjang === 'pelayanan' ? (() => {
                                      const isSiapCetak = sudahTercatatRiwayatStatus(p, 'Siap Cetak di Desa');
                                      const isDiproses = sudahTercatatRiwayatStatus(p, 'Diproses ke Surat');
                                      const isSelesai = sudahTercatatRiwayatStatus(p, 'Selesai / Terbit');

                                      const disableSiapCetak = isSiapCetak || isDiproses || isSelesai;
                                      const disableProses = isDiproses || isSelesai;
                                      const disableSelesai = isSelesai;

                                      return `
                                        ${disableSiapCetak
                                          ? `<button type="button" disabled class="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-[11px] font-bold cursor-not-allowed">Siap Cetak</button>`
                                          : `<button type="button" onclick="ubahStatusPermohonanJenjang('${escapeHtml(p.id)}', 'Siap Cetak di Desa', 'Siap Cetak di Desa')" class="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold">Siap Cetak</button>`
                                        }
                                        ${disableSelesai
                                          ? `<button type="button" disabled class="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-[11px] font-bold cursor-not-allowed">Selesai / Terbit</button>`
                                          : `<button type="button" onclick="ubahStatusPermohonanJenjang('${escapeHtml(p.id)}', 'Selesai / Terbit', 'Selesai / Terbit')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">Selesai / Terbit</button>`
                                        }
                                        ${disableProses
                                          ? `<button type="button" disabled class="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-[11px] font-bold cursor-not-allowed">Proses ke Surat</button>`
                                          : `<button type="button" onclick="prosesPermohonanKeSurat('${escapeHtml(p.id)}')" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold">Proses ke Surat</button>`
                                        }
                                      `;
                                    })() : ''}

                                    ${bisaHapus ? `
                                      <button type="button"
                                        onclick="hapusPermohonanItem('${escapeHtml(p.id)}')"
                                        title="Hapus Permohonan"
                                        class="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 font-bold hover:bg-rose-600 hover:text-white transition">
                                        <i class="fa-solid fa-trash"></i>
                                      </button>
                                    ` : ''}
                                  </td>
                                </tr>
                              `;
                            }).join('')
                        }
                      </tbody>
                    </table>
                  </div>

                  <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <div>Halaman <strong>${safePage}</strong> dari <strong>${totalPages}</strong></div>
                    <div class="flex items-center gap-1.5">
                      <button type="button" ${safePage <= 1 ? 'disabled' : ''}
                        onclick="uiState.permohonanPage = ${safePage - 1}; renderApp();"
                        class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 font-semibold">
                        Prev
                      </button>
                      <button type="button" ${safePage >= totalPages ? 'disabled' : ''}
                        onclick="uiState.permohonanPage = ${safePage + 1}; renderApp();"
                        class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 font-semibold">
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            `;
          })() : ''}

          ${uiState.rtrwSubTab === 'ajukan' ? (bisaAjukanPengantar ? `
            <form onsubmit="submitPermohonanRtRw(event)" class="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs max-w-3xl space-y-4">
              <h3 class="text-base font-extrabold text-slate-900">Ajukan Permohonan Pengantar RT/RW Baru</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold mb-1">Kategori Pemohon</label>
                  <select id="permKategori" onchange="togglePemohonWargaSelect(this.value)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="warga">Warga Terdaftar di Database Desa</option>
                    <option value="non_warga">Pemohon Non-Warga / Luar Desa</option>
                  </select>
                </div>
                <div id="permWargaSelectWrap" class="relative">
                  <label class="block text-xs font-bold mb-1">Cari Warga Desa (Ketik Nama / NIK)</label>
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <i class="fa-solid fa-magnifying-glass"></i>
                    </span>
                    <input id="permSearchWarga" type="text" autocomplete="off"
                      oninput="searchWargaPermohonan(this.value)"
                      onfocus="searchWargaPermohonan(this.value)"
                      placeholder="Ketik nama atau 16 digit NIK warga..."
                      class="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
                  </div>
                  <div id="permWargaDropdownList" class="hidden absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white rounded-xl border border-slate-300 shadow-xl divide-y divide-slate-100"></div>
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Nama Pemohon *</label>
                  <input id="permNama" type="text" required placeholder="Otomatis terisi jika warga terdaftar" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-bold" />
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">NIK Pemohon (16 Digit)</label>
                  <input id="permNik" type="text" maxlength="16" oninput="if(this.value.trim().length===16) autoFillPermohonanByNik(this.value.trim());"
                    placeholder="Otomatis terisi jika warga terdaftar" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono" />
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">Dusun *</label>
                  <select id="permDusun" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    ${dusunOptions.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold mb-1">RT / RW *</label>
                  <select id="permRtRw" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}">${escapeHtml(rt)}</option>`).join('')}
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-bold mb-1">Jenis Surat Yang Dimohon (Pilih atau Ketik Manual) *</label>
                  <input id="permJenisSurat" list="permTemplateList" type="text" required
                    placeholder="Ketik manual jenis surat atau pilih dari daftar..."
                    class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white" />
                  <datalist id="permTemplateList">
                    ${appData.templateSurat.map(t => `<option value="${escapeHtml(t.nama)}"></option>`).join('')}
                  </datalist>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-bold mb-1">Keperluan *</label>
                  <input id="permKeperluan" type="text" required placeholder="Jelaskan keperluan pengajuan surat..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>

                <!-- Lampiran Berkas: Live Foto (AF Aktif), Kamera HP, dan Pilih File -->
                <div class="sm:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label class="block text-xs font-extrabold text-slate-800">Lampiran Berkas (KTP / KK / Surat Pengantar)</label>
                      <p class="text-[11px] text-slate-500">Gunakan Kamera Live (Auto-Focus), Kamera HP, atau Pilih File dari perangkat.</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                      <button type="button" onclick="openPermohonanLiveCamera()"
                        class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center gap-1.5 shadow-xs">
                        <i class="fa-solid fa-camera"></i> Live Foto (AF Aktif)
                      </button>
                      <label class="cursor-pointer px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 inline-flex items-center gap-1.5 shadow-xs">
                        <i class="fa-solid fa-mobile-screen-button"></i> Kamera HP
                        <input id="permCameraHpInput" type="file" accept="image/*" capture="environment" onchange="handlePermohonanFilesSelect(event)" class="hidden" />
                      </label>
                      <label class="cursor-pointer px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 inline-flex items-center gap-1.5">
                        <i class="fa-solid fa-folder-open text-amber-600"></i> Pilih File
                        <input id="permFileLampiran" type="file" accept="image/*,.pdf" multiple onchange="handlePermohonanFilesSelect(event)" class="hidden" />
                      </label>
                    </div>
                  </div>
                  <input id="permLampiranBase64" type="hidden" value="" />
                  <input id="permLampiranMime" type="hidden" value="" />
                  <input id="permLampiranName" type="hidden" value="" />
                  <div id="permLampiranPreviewBox" class="hidden p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">                      
                      <img id="permLampiranPreviewImg" src="" alt="Pratinjau Lampiran" class="w-16 h-16 rounded-lg object-cover border border-slate-200 hidden" />
                      <div class="min-w-0">
                        <div id="permLampiranPreviewTitle" class="text-xs font-bold text-slate-800 truncate">Berkas siap diunggah</div>
                        <div class="text-[11px] text-emerald-700">Akan disimpan ke folder Drive BERKAS_PENDUKUNG</div>
                      </div>
                    </div>
                    <button type="button" onclick="clearPermohonanAttachment()" class="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:text-white">
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
              <div id="permohonanLampiranPreviewList"></div>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow">
                Kirim Permohonan Pengantar ke APP_PERMOHONAN
              </button>
            </form>
            ` : `
              <div class="bg-white rounded-2xl p-6 border border-amber-200 shadow-xs max-w-2xl space-y-3">
                <div class="text-sm font-extrabold text-amber-800">Akses Form Ajukan Pengantar Dibatasi</div>
                <p class="text-xs text-slate-600">Akun Anda belum memiliki hak akses <strong>canAjukanPengantar</strong> (No. 6). Hubungi Admin/Superuser untuk mengaktifkan izin ini.</p>
                <button type="button" onclick="uiState.rtrwSubTab='daftar'; renderApp();"
                  class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                  Kembali ke Daftar Permohonan
                </button>
              </div>
            `) : ''}

          ${uiState.rtrwSubTab === 'info_rtrw' ? `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              ${bisaKirimInfoRtRw ? `
                <form onsubmit="submitInfoKeRtRw(event)" class="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4 self-start">
                  <h3 class="text-base font-extrabold text-slate-900">Kirim Instruksi / Permohonan Data ke RT/RW</h3>
                  <div>
                    <label class="block text-xs font-bold mb-1">Dusun Tujuan *</label>
                    <select id="infoRtDusun" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                      ${dusunOptions.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold mb-1">RT / RW Tujuan *</label>
                    <select id="infoRtTarget" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                      ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}">RT/RW ${escapeHtml(rt)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold mb-1">Perihal / Instruksi Pelengkapan Data *</label>
                    <textarea id="infoRtPesan" rows="4" required placeholder="Contoh: Mohon segera melengkapi foto rumah & NIK balita warga RT 001/001..." class="w-full p-3 rounded-xl border text-xs"></textarea>
                  </div>
                  <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                    Kirim Instruksi ke APP_PERMOHONAN_RTRW
                  </button>
                </form>
              ` : ''}

              <div class="${bisaKirimInfoRtRw ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 class="text-base font-extrabold text-slate-900">Daftar Permohonan / Instruksi Wilayah & Respon</h3>
                    <p class="text-[11px] text-slate-500">Dapat dilihat dan direspon oleh RT, RW, Kasun, maupun Pelayanan/Admin Desa.</p>
                  </div>
                  <span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">${infoList.length} Instruksi</span>
                </div>

                ${infoList.length === 0 ? `<div class="text-xs text-slate-400 py-8 text-center">Belum ada instruksi wilayah yang dikirim.</div>` : infoList.map(inf => {
                  const responList = Array.isArray(inf.daftarRespon)
                    ? inf.daftarRespon
                    : (inf.respon ? [{
                        id: 'RSP-LEGACY',
                        tanggal: inf.tanggalRespon || inf.tanggal,
                        penulis: inf.penanggap || 'Pengurus Wilayah',
                        jabatan: '',
                        status: inf.status || 'Ditindaklanjuti',
                        isi: inf.respon
                      }] : []);
                  const statusNow = inf.status || (responList.length > 0 ? responList[responList.length - 1].status : 'Menunggu Respon');
                  const statusBadge = statusNow === 'Selesai / Terpenuhi'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : (statusNow === 'Sedang Ditindaklanjuti'
                      ? 'bg-sky-100 text-sky-800 border-sky-200'
                      : (statusNow === 'Kendala di Lapangan'
                        ? 'bg-rose-100 text-rose-800 border-rose-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'));

                  return `
                  <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <!-- Header Instruksi -->
                    <div class="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="text-xs font-extrabold text-emerald-800">${escapeHtml(inf.dusun)} • RT/RW ${escapeHtml(inf.rtrw)}</span>
                          <span class="px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${statusBadge}">${escapeHtml(statusNow)}</span>
                        </div>
                        <div class="text-[11px] text-slate-400 mt-0.5">Dikirim oleh: <strong>${escapeHtml(inf.pengirim)}</strong> • ${escapeHtml(inf.tanggal)}</div>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="openResponInfoRtRwModal('${escapeHtml(inf.id)}')"
                          class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition inline-flex items-center gap-1.5 shadow-2xs">
                          <i class="fa-solid fa-reply"></i> Beri Respon / Update Status
                        </button>
                        ${(typeof canUserHapusPermohonan === 'function' && canUserHapusPermohonan()) ? `
                          <button type="button" data-delete-id="${escapeHtml(String(inf.id ?? ''))}" onclick="deleteInfoRtRw(this.dataset.deleteId)" title="Hapus Instruksi Wilayah"
                            class="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-600 hover:text-white transition">
                            <i class="fa-solid fa-trash"></i>
                          </button>
                        ` : ''}
                      </div>
                    </div>

                    <!-- Isi Instruksi dari Pelayanan/Admin -->
                    <div class="p-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                      ${escapeHtml(inf.pesan)}
                    </div>

                    <!-- Riwayat Respon Berjenjang (RT / RW / Kasun / Pelayanan) -->
                    <div class="space-y-2 pl-3 border-l-2 border-emerald-300">
                      <div class="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                        <i class="fa-solid fa-comments text-emerald-600 mr-1"></i> Respon & Tindak Lanjut Wilayah (${responList.length})
                      </div>
                      ${responList.length === 0 ? `
                        <div class="text-[11px] italic text-slate-400 py-1">Belum ada respon dari RT/RW/Kasun maupun tindak lanjut balasan.</div>
                      ` : responList.map(rsp => `
                        <div class="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs space-y-1">
                          <div class="flex items-center justify-between gap-2 flex-wrap">
                            <div class="font-bold text-slate-900">
                              ${escapeHtml(rsp.penulis)}
                              ${rsp.jabatan ? `<span class="text-[10px] font-semibold text-emerald-700">(${escapeHtml(rsp.jabatan)})</span>` : ''}
                            </div>
                            <div class="flex items-center gap-1.5">
                              <span class="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[10px] font-bold text-emerald-800">${escapeHtml(rsp.status)}</span>
                              <span class="text-[10px] text-slate-400">${escapeHtml(rsp.tanggal)}</span>
                            </div>
                          </div>
                          <p class="text-slate-700 whitespace-pre-line leading-relaxed">${escapeHtml(rsp.isi)}</p>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }

    function togglePemohonWargaSelect(kategori) {
      const wrap = document.getElementById('permWargaSelectWrap');
      const searchInp = document.getElementById('permSearchWarga');
      const namaInp = document.getElementById('permNama');
      const nikInp = document.getElementById('permNik');
      if (kategori === 'non_warga') {
        if (wrap) wrap.classList.add('hidden');
        if (searchInp) searchInp.value = '';
        if (namaInp) namaInp.value = '';
        if (nikInp) nikInp.value = '';
      } else {
        if (wrap) wrap.classList.remove('hidden');
      }
    }

    function searchWargaPermohonan(keyword) {
      const dd = document.getElementById('permWargaDropdownList');
      if (!dd) return;
      const q = (keyword || '').trim().toLowerCase();
      if (!q) {
        dd.classList.add('hidden');
        return;
      }
      const scoped = filterByUserScope(appData.pendudukAktif);
      const matches = scoped.filter(r =>
        String(r['NAMA'] || '').toLowerCase().includes(q) ||
        String(r['NIK'] || '').toLowerCase().includes(q)
      ).slice(0, 15);

      if (matches.length === 0) {
        dd.innerHTML = `<div class="p-3 text-xs text-slate-400">Warga tidak ditemukan di database. Anda dapat mengisi manual atau pilih kategori Pemohon Non-Warga.</div>`;
      } else {
        dd.innerHTML = matches.map(r => `
          <button type="button" onclick="selectWargaPermohonan('${escapeHtml(r['NIK'])}')"
            class="w-full text-left px-3 py-2 hover:bg-emerald-50 transition flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(r['NAMA'])}</div>
              <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(r['NIK'])}</div>
            </div>
            <div class="text-right shrink-0 text-[10px] font-bold text-emerald-700">
              <div>${escapeHtml(r['DUSUN'] || '-')}</div>
              <div>RT/RW ${escapeHtml(r['RT/RW'] || '-')}</div>
            </div>
          </button>
        `).join('');
      }
      dd.classList.remove('hidden');
    }

    function selectWargaPermohonan(nik) {
      const dd = document.getElementById('permWargaDropdownList');
      if (dd) dd.classList.add('hidden');
      autoFillPermohonanByNik(nik);
    }

    function autoFillPermohonanByNik(nik) {
      const w = appData.pendudukAktif.find(r => String(r['NIK']) === String(nik));
      if (!w) return;
      const searchInp = document.getElementById('permSearchWarga');
      const namaInp = document.getElementById('permNama');
      const nikInp = document.getElementById('permNik');
      const dusunSel = document.getElementById('permDusun');
      const rtrwSel = document.getElementById('permRtRw');

      if (searchInp) searchInp.value = `${w['NAMA']} (${w['NIK']})`;
      if (namaInp) namaInp.value = w['NAMA'] || '';
      if (nikInp) nikInp.value = w['NIK'] || '';

      if (dusunSel && w['DUSUN']) {
        const dVal = String(w['DUSUN']).trim();
        const optExists = Array.from(dusunSel.options).some(o => o.value.toUpperCase() === dVal.toUpperCase());
        if (!optExists) {
          const opt = document.createElement('option');
          opt.value = dVal;
          opt.textContent = dVal;
          dusunSel.appendChild(opt);
        }
        Array.from(dusunSel.options).forEach(o => {
          if (o.value.toUpperCase() === dVal.toUpperCase()) dusunSel.value = o.value;
        });
      }

      if (rtrwSel && w['RT/RW']) {
        const rtVal = String(w['RT/RW']).trim();
        const rtExists = Array.from(rtrwSel.options).some(o => o.value.toUpperCase() === rtVal.toUpperCase());
        if (!rtExists) {
          const opt = document.createElement('option');
          opt.value = rtVal;
          opt.textContent = rtVal;
          rtrwSel.appendChild(opt);
        }
        Array.from(rtrwSel.options).forEach(o => {
          if (o.value.toUpperCase() === rtVal.toUpperCase()) rtrwSel.value = o.value;
        });
      }
      showToast(`Data warga "${w['NAMA']}" otomatis diisikan.`, 'success');
    }

    function setPermohonanAttachmentPreview(base64Data, mimeType, fileName) {
      const b64Inp = document.getElementById('permLampiranBase64');
      const mimeInp = document.getElementById('permLampiranMime');
      const nameInp = document.getElementById('permLampiranName');
      const box = document.getElementById('permLampiranPreviewBox');
      const img = document.getElementById('permLampiranPreviewImg');
      const title = document.getElementById('permLampiranPreviewTitle');

      const safeName = fileName || `Lampiran_${(Array.isArray(permohonanLampiranList) ? permohonanLampiranList.length : 0) + 1}`;
      const safeMime = mimeType || 'application/octet-stream';
      const safeB64 = base64Data || '';

      // Simpan ke daftar multi-lampiran tanpa menimpa berkas sebelumnya
      if (typeof tambahItemLampiranPermohonan === 'function' && safeB64) {
        tambahItemLampiranPermohonan({
          nama: safeName,
          tipe: safeMime,
          dataUrl: safeB64
        });
      }

      // Jaga kompatibilitas field tunggal (berisi lampiran terakhir)
      if (b64Inp) b64Inp.value = safeB64;
      if (mimeInp) mimeInp.value = safeMime;
      if (nameInp) nameInp.value = safeName;
      if (title) title.textContent = safeName;

      if (img) {
        if (String(safeMime).startsWith('image/') || String(safeB64).startsWith('data:image/')) {
          img.src = safeB64;
          img.classList.remove('hidden');
        } else {
          img.classList.add('hidden');
        }
      }
      if (box) box.classList.remove('hidden');
    }

    function clearPermohonanAttachment() {
      const ids = ['permLampiranBase64', 'permLampiranMime', 'permLampiranName', 'permFileLampiran', 'permCameraHpInput'];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const box = document.getElementById('permLampiranPreviewBox');
      if (box) box.classList.add('hidden');
      if (typeof resetPermohonanLampiran === 'function') {
        resetPermohonanLampiran();
      }
    }

    async function handlePermohonanFilesSelect(event) {
      const files = event?.target?.files ? Array.from(event.target.files) : [];
      if (!files.length) return;

      for (const file of files) {
        let base64 = '';
        if (file.type && file.type.startsWith('image/')) {
          base64 = await compressImageFile(file, 900, 0.8);
        } else {
          base64 = await new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = ev => res(ev.target.result);
            r.onerror = rej;
            r.readAsDataURL(file);
          });
        }
        setPermohonanAttachmentPreview(base64, file.type || 'application/octet-stream', file.name);
      }

      if (typeof showToast === 'function') {
        const label = files.length === 1
          ? `Lampiran "${files[0].name}" siap dikirim.`
          : `${files.length} berkas lampiran siap dikirim.`;
        showToast(label, 'info');
      }

      if (event?.target) event.target.value = '';
    }

    function openPermohonanLiveCamera() {
      const html = `
        <div class="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <h3 class="text-sm font-extrabold"><i class="fa-solid fa-camera mr-2 text-emerald-400"></i> Live Foto Berkas Permohonan (Auto-Focus Aktif)</h3>
          <button type="button" onclick="stopLiveCamera(); closeGlobalModal();" class="p-1.5 rounded-lg hover:bg-slate-800"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-4 bg-slate-950 flex flex-col items-center">
          <video id="webrtcVideoPreview" autoplay playsinline class="w-full max-h-[60vh] rounded-xl bg-black object-contain"></video>
          <div class="mt-4 flex items-center gap-3">
            <button type="button" onclick="capturePermohonanLivePhoto()" class="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-500 shadow-lg flex items-center gap-2">
              <i class="fa-solid fa-camera-retro"></i> Jepret Foto Berkas
            </button>
            <button type="button" onclick="stopLiveCamera(); closeGlobalModal();" class="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm">Batal</button>
          </div>
        </div>
      `;
      openGlobalModal(html);

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 },
            advanced: [{ focusMode: 'continuous' }]
          }
        })
          .then(stream => {
            activeMediaStream = stream;
            const track = stream.getVideoTracks()[0];
            if (track && typeof track.applyConstraints === 'function') {
              track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
            }
            const video = document.getElementById('webrtcVideoPreview');
            if (video) video.srcObject = stream;
          })
          .catch(() => {
            showToast('Kamera Live tidak tersedia. Silakan gunakan tombol Kamera HP atau Pilih File.', 'warning');
          });
      }
    }

    function capturePermohonanLivePhoto() {
      const video = document.getElementById('webrtcVideoPreview');
      if (!video || !video.videoWidth) return;
      const canvas = document.createElement('canvas');
      const maxW = 900;
      const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      stopLiveCamera();
      closeGlobalModal();
      setPermohonanAttachmentPreview(dataUrl, 'image/jpeg', `LIVE_BERKAS_${Date.now()}.jpg`);
      showToast('Foto berkas berhasil dijepret dari Kamera Live!', 'success');
    }

    async function submitPermohonanRtRw(e) {
      if (typeof canUserAjukanPengantar === 'function' && !canUserAjukanPengantar()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk mengajukan permohonan pengantar.', 'error');
        return;
      }
      e.preventDefault();

      const submitBtn = e.target?.querySelector('button[type="submit"]');
      if (submitBtn && submitBtn.disabled) return;
      const origBtnText = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengunggah berkas & menyimpan...';
      }

      try {
        const nik = document.getElementById('permNik').value.trim();
        const nama = document.getElementById('permNama').value.trim().toUpperCase();
        const daftarLampiran = Array.isArray(permohonanLampiranList) && permohonanLampiranList.length > 0
          ? permohonanLampiranList
          : ((document.getElementById('permLampiranBase64')?.value || '')
              ? [{
                  nama: document.getElementById('permLampiranName')?.value || 'lampiran.jpg',
                  tipe: document.getElementById('permLampiranMime')?.value || 'image/jpeg',
                  dataUrl: document.getElementById('permLampiranBase64')?.value || ''
                }]
              : []);

        const lampiranPaths = [];
        for (let i = 0; i < daftarLampiran.length; i++) {
          const item = daftarLampiran[i];
          const b64Val = item?.dataUrl || '';
          if (!b64Val) continue;

          if (submitBtn) {
            submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengunggah berkas ${i + 1}/${daftarLampiran.length}...`;
          }

          const origName = item?.nama || `lampiran_${i + 1}.jpg`;
          const mimeVal = item?.tipe || 'image/jpeg';
          const ext = (origName.split('.').pop() || 'jpg').toLowerCase();
          const namaSimpan = `${nik || 'NONWARGA'}_PERM_${Date.now()}_${i + 1}.${ext}`;

          const up = await uploadFileToDriveGas('BERKAS_PENDUKUNG', namaSimpan, b64Val, mimeVal);
          if (up && up.relativePath) {
            lampiranPaths.push(up.relativePath);
            if (typeof window.__permohonanLampiranCache === 'object' && window.__permohonanLampiranCache !== null) {
              const langsungUrl = up.fileId
                ? `https://drive.google.com/thumbnail?id=${up.fileId}&sz=w1000`
                : (up.url && String(up.url).startsWith('http') ? up.url : '');
              if (langsungUrl) {
                window.__permohonanLampiranCache[up.relativePath] = langsungUrl;
                window.__permohonanLampiranCache[up.relativePath.toLowerCase()] = langsungUrl;
              }
            }
          }
        }

        const lampiranPath = lampiranPaths.join(' | ');
        const waktuSekarang = getWaktuRiwayatRealtime();
        const tglSaja = waktuSekarang.slice(0, 10);
        const pelakuLabel = getLabelPelakuDanJabatan(currentUser);
        const pengajuRole = String(currentUser?.role || '').toLowerCase();
        const pengajuJenjang = typeof getRoleJenjangPermohonan === 'function'
          ? getRoleJenjangPermohonan()
          : 'pelayanan';

        const record = {
          id: 'PRM-' + Date.now(),
          tanggal: tglSaja,
          kategori: document.getElementById('permKategori').value,
          nikPemohon: nik,
          namaPemohon: nama,
          dusun: document.getElementById('permDusun').value,
          rtrw: document.getElementById('permRtRw').value,
          jenisSurat: document.getElementById('permJenisSurat').value.trim(),
          keperluan: document.getElementById('permKeperluan').value.trim(),
          lampiranPath,
          lampiranPaths,
          status: 'Diajukan',
          pengaju: currentUser?.nama || currentUser?.username || 'Petugas',
          pengajuUsername: currentUser?.username || '',
          pengajuRole,
          pengajuJenjang,
          mengetahuiOleh: [],
          riwayatStatus: [
            {
              status: 'Diajukan',
              waktu: waktuSekarang,
              oleh: pelakuLabel
            }
          ]
        };

        appData.permohonanSurat.unshift(record);
        if (typeof clearPermohonanAttachment === 'function') {
          clearPermohonanAttachment();
        }
        uiState.rtrwSubTab = 'daftar';
        renderApp();

        await sendToGasBackend({
          action: 'savePermohonan',
          sheetName: 'APP_PERMOHONAN',
          record
        });
        if (typeof updateSyncStatus === 'function') {
          updateSyncStatus('online', 'Tersinkron ke Cloud');
        }
        showToast('Permohonan pengantar RT/RW berhasil dikirim ke APP_PERMOHONAN!', 'success');
      } catch (err) {
        console.error('Gagal kirim permohonan:', err);
        if (typeof updateSyncStatus === 'function') {
          updateSyncStatus('offline', 'Gagal sinkronisasi lampiran');
        }
        if (typeof showToast === 'function') {
          showToast('Terjadi kendala saat mengunggah lampiran/menyimpan permohonan.', 'error');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnText;
        }
      }
    }

    async function updateStatusPermohonan(id, newStatus) {
      const idx = appData.permohonanSurat.findIndex(p => p.id === id);
      if (idx === -1) return;
      appData.permohonanSurat[idx].status = newStatus;
      renderApp();
      await sendToGasBackend({
        action: 'savePermohonan',
        sheetName: 'APP_PERMOHONAN',
        record: appData.permohonanSurat[idx]
      }, true);
      showToast(`Status permohonan diperbarui: ${newStatus}`, 'info');
    }

    function sudahTercatatRiwayatStatus(item, targetStatus) {
      const arr = normalisasiRiwayatPermohonan(item);
      const target = String(targetStatus || '').trim().toLowerCase();
      return arr.some(r => String(r?.status || '').trim().toLowerCase() === target);
    }

    function prosesPermohonanKeSurat(permId) {
      const p = appData.permohonanSurat.find(x => x.id === permId);
      if (!p) return;
      if (sudahTercatatRiwayatStatus(p, 'Diproses ke Surat') || sudahTercatatRiwayatStatus(p, 'Selesai / Terbit')) {
        return;
      }

      const nowStr = getWaktuRiwayatRealtime();
      const olehLabel = getLabelPelakuDanJabatan(currentUser);
      const riwayat = normalisasiRiwayatPermohonan(p);
      riwayat.push({
        status: 'Diproses ke Surat',
        waktu: nowStr,
        oleh: olehLabel
      });
      p.status = 'Diproses ke Surat';
      p.riwayatStatus = riwayat;
      if (typeof saveLocalCache === 'function') saveLocalCache();
      if (typeof sendToGasBackend === 'function') {
        sendToGasBackend({
          action: 'savePermohonan',
          sheetName: 'APP_PERMOHONAN',
          record: p
        });
      }

      const tpl = appData.templateSurat.find(t => t.nama === p.jenisSurat) || appData.templateSurat[0];
      uiState.suratDraft = {
        ...uiState.suratDraft,
        templateId: tpl ? tpl.id : '',
        pemohonNik: getNikPemohonPermohonan_(p),
        pemohonNamaManual: getNamaPemohonPermohonan_(p),
        nomorSurat: generateNomorSuratOtomatis(tpl),
        keperluan: p.keperluan || '',
        permohonanId: p.id
      };
      uiState.suratSubTab = 'terbitkan';
      activeTab = 'persuratan';
      renderApp();
    }

    async function submitInfoKeRtRw(e) {
      if (typeof canUserKirimInfoRtRw === 'function' && !canUserKirimInfoRtRw()) {
        if (typeof showToast === 'function') showToast('Anda tidak memiliki hak akses untuk mengirim instruksi ke RT/RW.', 'error');
        return;
      }
      e.preventDefault();
      const record = {
        id: 'INF-RT-' + Date.now(),
        tanggal: new Date().toISOString().slice(0, 10),
        dusun: document.getElementById('infoRtDusun').value,
        rtrw: document.getElementById('infoRtTarget').value,
        pesan: document.getElementById('infoRtPesan').value.trim(),
        pengirim: currentUser.nama,
        status: 'Menunggu Respon',
        daftarRespon: []
      };
      appData.permohonanKeRtRw.unshift(record);
      renderApp();
      await sendToGasBackend({
        action: 'savePermohonan',
        sheetName: 'APP_PERMOHONAN_RTRW',
        record
      });
      showToast('Instruksi wilayah terkirim ke APP_PERMOHONAN_RTRW!', 'success');
    }

    function openResponInfoRtRwModal(infoId) {
      const inf = (appData.permohonanKeRtRw || []).find(x => String(x.id) === String(infoId));
      if (!inf) {
        showToast('Data instruksi wilayah tidak ditemukan.', 'error');
        return;
      }
      const currentStatus = inf.status || 'Sedang Ditindaklanjuti';
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">Respon / Tindak Lanjut Instruksi Wilayah</h3>
            <p class="text-xs text-slate-500">${escapeHtml(inf.dusun)} • RT/RW ${escapeHtml(inf.rtrw)} (Dari: ${escapeHtml(inf.pengirim)})</p>
          </div>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400 hover:bg-slate-200"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="submitResponInfoRtRw(event, '${escapeHtml(inf.id)}')" class="p-5 space-y-4 overflow-y-auto">
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <div class="text-[10px] font-bold uppercase text-slate-400 mb-1">Isi Permohonan / Instruksi:</div>
            <div class="whitespace-pre-line">${escapeHtml(inf.pesan)}</div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Status Tindak Lanjut *</label>
            <select id="rspInfoStatus" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white">
              ${['Sedang Ditindaklanjuti', 'Selesai / Terpenuhi', 'Kendala di Lapangan', 'Menunggu Respon'].map(st =>
                `<option value="${st}" ${currentStatus === st ? 'selected' : ''}>${st}</option>`
              ).join('')}
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Catatan Respon / Laporan Hasil Lapangan *</label>
            <textarea id="rspInfoIsi" rows="4" required placeholder="Tuliskan laporan tindak lanjut dari RT/RW/Kasun atau balasan konfirmasi dari Pelayanan/Admin..."
              class="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"></textarea>
          </div>

          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
            <i class="fa-solid fa-eye mr-1"></i> Respon ini akan tercatat atas nama <strong>${escapeHtml(currentUser.nama)}</strong> (${escapeHtml(currentUser.jabatan || currentUser.role)}) dan dapat dipantau oleh RT, RW, Kasun, serta Pelayanan/Admin Desa.
          </div>

          <div class="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow">
              Kirim Respon & Sinkron Cloud
            </button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    async function submitResponInfoRtRw(e, infoId) {
      e.preventDefault();
      const idx = (appData.permohonanKeRtRw || []).findIndex(x => String(x.id) === String(infoId));
      if (idx === -1) return;

      const statusBaru = document.getElementById('rspInfoStatus').value;
      const isiRespon = document.getElementById('rspInfoIsi').value.trim();
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

      const item = appData.permohonanKeRtRw[idx];
      if (!Array.isArray(item.daftarRespon)) {
        item.daftarRespon = item.respon
          ? [{
              id: 'RSP-LEGACY',
              tanggal: item.tanggalRespon || item.tanggal,
              penulis: item.penanggap || 'Pengurus Wilayah',
              jabatan: '',
              status: item.status || 'Ditindaklanjuti',
              isi: item.respon
            }]
          : [];
      }

      item.daftarRespon.push({
        id: 'RSP-' + Date.now(),
        tanggal: nowStr,
        penulis: currentUser.nama,
        jabatan: currentUser.jabatan || currentUser.role,
        status: statusBaru,
        isi: isiRespon
      });

      item.status = statusBaru;
      item.respon = isiRespon;
      item.penanggap = currentUser.nama;
      item.tanggalRespon = nowStr;

      closeGlobalModal();
      renderApp();
      await sendToGasBackend({
        action: 'savePermohonan',
        sheetName: 'APP_PERMOHONAN_RTRW',
        record: item
      });
      showToast('Respon tindak lanjut wilayah berhasil disimpan & disinkronkan!', 'success');
    }

    function deletePermohonanSurat(id) {
      if (typeof canUserHapusPermohonan === 'function' && !canUserHapusPermohonan()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak menghapus data permohonan surat.', 'error');
        }
        return;
      }
      konfirmasiHapusPermohonanModal(
        `Hapus ${cocok.length} data permohonan pada periode ${tglMulai} s.d. ${tglSelesai}?`,
        async () => {
          const idTerhapus = new Set(cocok.map(p => String(p.id)));
          appData.permohonanSurat = semua.filter(p => !idTerhapus.has(String(p.id)));

          if (typeof saveLocalCache === 'function') saveLocalCache();
          if (typeof renderApp === 'function') renderApp();

          if (typeof sendToGasBackend === 'function') {
            for (const p of cocok) {
              await sendToGasBackend({
                action: 'deletePermohonan',
                sheetName: 'APP_PERMOHONAN',
                id: p.id
              }, true);
            }
          } else if (typeof syncAppStateTabs === 'function') {
            await syncAppStateTabs({ APP_PERMOHONAN: appData.permohonanSurat });
          }

          if (typeof showToast === 'function') {
            showToast(`${cocok.length} riwayat permohonan (${tglMulai} s.d. ${tglSelesai}) berhasil dihapus.`, 'success');
          }
        }
      );
    }

    function deleteInfoRtRw(id) {
      if (typeof canUserHapusPermohonan === 'function' && !canUserHapusPermohonan()) {
        if (typeof showToast === 'function') {
          showToast('Anda tidak memiliki hak menghapus riwayat instruksi/permohonan ke RT/RW.', 'error');
        }
        return;
      }
      if (!id) return;
      konfirmasiHapusPermohonanModal('Hapus info / instruksi ke RT/RW ini secara permanen?', async () => {

        const targetId = String(id);
        appData.permohonanKeRtRw = (appData.permohonanKeRtRw || []).filter(x => {
          const itemId = String(x?.id ?? x?.ID ?? x?.idInstruksi ?? x?.['ID INSTRUKSI'] ?? '');
          return itemId !== targetId;
        });

        if (typeof saveLocalCache === 'function') {
          try { saveLocalCache(); } catch (err) { console.error(err); }
        }
        if (typeof renderApp === 'function') {
          renderApp();
        }
        if (typeof sendToGasBackend === 'function') {
          await sendToGasBackend({
            action: 'fullSync',
            tabs: { APP_PERMOHONAN_RTRW: appData.permohonanKeRtRw }
          });
        } else if (typeof syncAppStateTabs === 'function') {
          await syncAppStateTabs({ APP_PERMOHONAN_RTRW: appData.permohonanKeRtRw });
        }
        if (typeof showToast === 'function') {
          showToast('Riwayat instruksi RT/RW berhasil dihapus & disinkronkan!', 'info');
        }
      });  
    }

    window.deleteInfoRtRw = deleteInfoRtRw;

