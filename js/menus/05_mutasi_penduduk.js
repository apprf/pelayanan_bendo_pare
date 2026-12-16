    /*************************************************************************
     * 13. MODUL MUTASI KEPENDUDUKAN (4 SUB-MENU + RIWAYAT LOG APP_RIWAYAT_MUTASI)
     *************************************************************************/
    function renderMutasiPendudukView() {
      const logs = appData.riwayatMutasi || [];

      return `
        <div class="space-y-6">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <h1 class="text-xl font-extrabold text-slate-900">Modul Mutasi Kependudukan</h1>
            <p class="text-xs text-slate-500 mt-0.5">Pencatatan Pindah Masuk/Reaktivasi, Kelahiran, Pindah Keluar (per KK), dan Kematian yang tersinkron ke <strong>APP_RIWAYAT_MUTASI</strong> & <strong>${SHEET_DB_ACTIVE}</strong>.</p>
          </div>

          <!-- 4 Sub-Menu Mutasi -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button type="button" onclick="uiState.mutasiSubTab='masuk'; renderApp();"
              class="p-3.5 rounded-2xl border text-left transition ${uiState.mutasiSubTab === 'masuk' ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-person-walking-arrow-right mr-1"></i> 1. Pindah Masuk & Reaktivasi</div>
              <div class="text-[11px] opacity-80 mt-0.5">Cek NIK & aktifkan kembali</div>
            </button>
            <button type="button" onclick="uiState.mutasiSubTab='lahir'; renderApp();"
              class="p-3.5 rounded-2xl border text-left transition ${uiState.mutasiSubTab === 'lahir' ? 'bg-sky-600 text-white border-sky-600 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-baby mr-1"></i> 2. Kelahiran Baru</div>
              <div class="text-[11px] opacity-80 mt-0.5">Tarik KK orang tua otomatis</div>
            </button>
            <button type="button" onclick="uiState.mutasiSubTab='keluar'; renderApp();"
              class="p-3.5 rounded-2xl border text-left transition ${uiState.mutasiSubTab === 'keluar' ? 'bg-amber-600 text-white border-amber-600 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-amber-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-truck-moving mr-1"></i> 3. Pindah Keluar</div>
              <div class="text-[11px] opacity-80 mt-0.5">Pilih anggota 1 KK ikut pindah</div>
            </button>
            <button type="button" onclick="uiState.mutasiSubTab='meninggal'; renderApp();"
              class="p-3.5 rounded-2xl border text-left transition ${uiState.mutasiSubTab === 'meninggal' ? 'bg-slate-800 text-white border-slate-800 shadow' : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'}">
              <div class="text-xs font-extrabold"><i class="fa-solid fa-book-skull mr-1"></i> 4. Kematian / Wafat</div>
              <div class="text-[11px] opacity-80 mt-0.5">Pindah ke Database Meninggal</div>
            </button>
          </div>

          <!-- Konten Sub-Menu Mutasi -->
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            ${uiState.mutasiSubTab === 'masuk' ? renderMutasiMasukForm() : ''}
            ${uiState.mutasiSubTab === 'lahir' ? renderMutasiLahirForm() : ''}
            ${uiState.mutasiSubTab === 'keluar' ? renderMutasiKeluarForm() : ''}
            ${uiState.mutasiSubTab === 'meninggal' ? renderMutasiMeninggalForm() : ''}
          </div>

          <!-- Riwayat Log Mutasi Kependudukan -->
          <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div class="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 class="text-sm font-extrabold text-slate-800">Riwayat Log Mutasi Kependudukan (APP_RIWAYAT_MUTASI)</h2>
              <span class="text-xs font-semibold text-slate-500">Total: ${logs.length} Catatan</span>
            </div>
            <div class="overflow-x-auto">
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
                  ${logs.length === 0 ? `<tr><td colspan="6" class="p-8 text-center text-slate-400">Belum ada riwayat mutasi kependudukan.</td></tr>` : logs.map(l => `
                    <tr class="border-b border-slate-100">
                      <td class="p-3 font-mono">${escapeHtml(l.tanggal)}</td>
                      <td class="p-3"><span class="px-2 py-0.5 rounded-md font-bold bg-emerald-50 text-emerald-700">${escapeHtml(l.jenis)}</span></td>
                      <td class="p-3 font-bold text-slate-800">${escapeHtml(l.nama)}<div class="font-mono text-[11px] font-normal text-slate-500">${escapeHtml(l.nik)}</div></td>
                      <td class="p-3">${escapeHtml(l.dusun || '-')} (${escapeHtml(l.rtrw || '-')})</td>
                      <td class="p-3 text-slate-600">${escapeHtml(l.keterangan || '-')}</td>
                      <td class="p-3 text-slate-500">${escapeHtml(l.petugas || '-')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    function renderMutasiMasukForm() {
      return `
        <div class="space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">1. Pindah Masuk & Reaktivasi NIK Lama</h3>
          <p class="text-xs text-slate-500">Masukkan 16 digit NIK untuk memeriksa apakah warga pernah terdaftar di Database Pindah (MUTASI KELUAR) atau masih aktif.</p>
          <div class="flex flex-col sm:flex-row gap-2 max-w-xl">
            <input id="cekNikMutasiMasuk" type="text" maxlength="16" placeholder="Masukkan 16 digit NIK pendatang..."
              class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono" />
            <button type="button" onclick="cekNikPindahMasuk()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
              Cek NIK di Database
            </button>
          </div>
          <div id="hasilCekMutasiMasuk"></div>
        </div>
      `;
    }

    function cekNikPindahMasuk() {
      const nik = (document.getElementById('cekNikMutasiMasuk').value || '').trim();
      const box = document.getElementById('hasilCekMutasiMasuk');
      if (nik.length !== 16) {
        showToast('Masukkan 16 digit NIK yang valid.', 'warning');
        return;
      }
      const inAktif = appData.pendudukAktif.find(r => String(r['NIK']) === nik);
      if (inAktif) {
        box.innerHTML = `<div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">NIK <strong>${nik}</strong> atas nama <strong>${escapeHtml(inAktif['NAMA'])}</strong> sudah berstatus AKTIF di Dusun ${escapeHtml(inAktif['DUSUN'])} RT/RW ${escapeHtml(inAktif['RT/RW'])}.</div>`;
        return;
      }
      const inPindah = appData.pendudukPindah.find(r => String(r['NIK']) === nik);
      if (inPindah) {
        const dusunOptions = [...new Set(appData.wilayah.map(w => w.dusun))];
        const rtrwOptions = [...new Set(appData.wilayah.flatMap(w => w.rtList))];
        box.innerHTML = `
          <form onsubmit="submitReaktivasiWarga(event, '${nik}')" class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 mt-3">
            <div class="text-xs font-bold text-emerald-900">Ditemukan di Database Pindah: <strong>${escapeHtml(inPindah['NAMA'])}</strong> (KK Lama: ${escapeHtml(inPindah['KK'])}). Lengkapi data reaktivasi:</div>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label class="block text-[11px] font-bold mb-1">Tanggal Masuk Kembali *</label>
                <input id="reaktTgl" type="date" required value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl border text-xs bg-white" />
              </div>
              <div>
                <label class="block text-[11px] font-bold mb-1">Dusun Tujuan *</label>
                <select id="reaktDusun" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                  ${dusunOptions.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold mb-1">RT/RW Tujuan *</label>
                <select id="reaktRtRw" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">
                  ${rtrwOptions.map(rt => `<option value="${escapeHtml(rt)}">${escapeHtml(rt)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold mb-1">Alamat Asal Sebelumnya</label>
                <input id="reaktAsal" type="text" required placeholder="Alamat daerah asal" class="w-full px-3 py-2 rounded-xl border text-xs bg-white" />
              </div>
            </div>
            <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">Reaktivasi Kembali ke ${SHEET_DB_ACTIVE}</button>
          </form>
        `;
      } else {
        box.innerHTML = `
          <div class="p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>NIK <strong>${nik}</strong> belum ada di database desa. Silakan lanjutkan ke formulir input penduduk pendatang 55 kolom.</span>
            <button type="button" onclick="prepareNewInputPenduduk({ 'NIK': '${nik}', 'ASAL_PENDUDUK': 'PENDATANG LUAR DESA', 'STATUS KEPENDUDUKAN': 'PENDATANG / DOMISILI', 'TANGGAL MASUK': '${new Date().toISOString().slice(0, 10)}' })"
              class="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold shrink-0">Buka Form Pendatang 55 Kolom</button>
          </div>
        `;
      }
    }

    async function submitReaktivasiWarga(e, nik) {
      e.preventDefault();
      const idx = appData.pendudukPindah.findIndex(r => String(r['NIK']) === String(nik));
      if (idx === -1) return;
      const warga = appData.pendudukPindah.splice(idx, 1)[0];
      warga['ASAL PENDUDUK'] = 'Penduduk Pendatang';
      warga['ASAL_PENDUDUK'] = 'Penduduk Pendatang';
      warga['STATUS PENDUDUK'] = 'Aktif';
      warga['STATUS_PENDUDUK'] = 'Aktif';
      warga['TANGGAL MASUK'] = document.getElementById('reaktTgl').value;
      warga['DUSUN'] = document.getElementById('reaktDusun').value;
      warga['RT/RW'] = document.getElementById('reaktRtRw').value;
      warga['ALAMAT LENGKAP ASAL'] = document.getElementById('reaktAsal').value.trim();
      warga['NAMA PENDATA'] = currentUser.nama;
      warga['TANGGAL PENDATAAN'] = new Date().toISOString().slice(0, 10);

      const normalizedWarga = normalizePendudukRow(warga, appData.pendudukAktif.length + 1);
      appData.pendudukAktif.push(normalizedWarga);
      appData.riwayatMutasi.unshift({
        id: 'MUT-' + Date.now(),
        tanggal: warga['TANGGAL MASUK'],
        jenis: 'PINDAH MASUK (REAKTIVASI)',
        nik: warga['NIK'],
        nama: warga['NAMA'],
        dusun: warga['DUSUN'],
        rtrw: warga['RT/RW'],
        keterangan: `Reaktivasi dari: ${warga['ALAMAT LENGKAP ASAL']}`,
        petugas: currentUser.nama
      });
      renderApp();

      // Simpan ke PENDATAAN 2023 + catat ke tab MUTASI MASUK & APP_RIWAYAT_MUTASI
      const res = await sendToGasBackend({
        action: 'prosesMutasiWeb',
        jenisMutasi: 'MUTASI MASUK',
        pendata: currentUser.nama,
        asal: { desa: warga['ALAMAT LENGKAP ASAL'] },
        records: [normalizedWarga]
      }, true);
      await syncAppStateTabs({ APP_RIWAYAT_MUTASI: appData.riwayatMutasi });

      if (res && res.status === 'success') {
        showToast(`Warga ${warga['NAMA']} berhasil direaktivasi ke ${SHEET_DB_ACTIVE} & tab MUTASI MASUK!`, 'success');
      } else {
        showToast(`Tersimpan lokal, namun gagal sinkron ke server: ${res?.message || 'Cek koneksi'}`, 'warning');
      }
    }

    function renderMutasiLahirForm() {
      return `
        <div class="space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">2. Pencatatan Kelahiran Baru</h3>
          <p class="text-xs text-slate-500">Masukkan 16 digit Nomor KK Orang Tua untuk menarik otomatis Nama Ayah, Nama Ibu, Dusun, dan RT/RW ke form bayi baru.</p>
          <div class="flex flex-col sm:flex-row gap-2 max-w-xl">
            <input id="cariKkKelahiran" type="text" maxlength="16" placeholder="Masukkan 16 digit No. KK Orang Tua..."
              class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono" />
            <button type="button" onclick="prosesKkKelahiran()" class="px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700">
              Tarik Data KK Orang Tua
            </button>
          </div>
        </div>
      `;
    }

    function prosesKkKelahiran() {
      const kk = (document.getElementById('cariKkKelahiran').value || '').trim();
      const members = appData.pendudukAktif.filter(r => String(r['KK']) === kk);
      if (!members.length) {
        showToast('Nomor KK orang tua tidak ditemukan di database aktif.', 'warning');
        return;
      }
      const ayah = members.find(m => m['JENIS KELAMIN'] === 'LAKI-LAKI' && (m['SHDK'] === 'KEPALA KELUARGA' || m['SHDK'] === 'SUAMI')) || members[0];
      const ibu = members.find(m => m['JENIS KELAMIN'] === 'PEREMPUAN' && (m['SHDK'] === 'ISTRI' || m['SHDK'] === 'KEPALA KELUARGA')) || {};

      appData.riwayatMutasi.unshift({
        id: 'MUT-' + Date.now(),
        tanggal: new Date().toISOString().slice(0, 10),
        jenis: 'KELAHIRAN BARU',
        nik: 'BAYI-BARU',
        nama: `Anak dari ${ayah['NAMA']} & ${ibu['NAMA'] || '-'}`,
        dusun: ayah['DUSUN'],
        rtrw: ayah['RT/RW'],
        keterangan: `Pembukaan Form Kelahiran KK ${kk}`,
        petugas: currentUser.nama
      });

      prepareNewInputPenduduk({
        'KK': kk,
        'DUSUN': ayah['DUSUN'],
        'RT/RW': ayah['RT/RW'],
        'CATATAN': ayah['CATATAN'],
        'SHDK': 'ANAK',
        'NAMA AYAH': ayah['NAMA'] || '',
        'NAMA IBU': ibu['NAMA'] || '',
        'TANGGAL LAHIR': new Date().toISOString().slice(0, 10),
        'ASAL PENDUDUK': 'KELAHIRAN BARU',
        'ASAL_PENDUDUK': 'KELAHIRAN BARU',
        'STATUS PENDUDUK': 'Aktif',
        'STATUS_PENDUDUK': 'Aktif',
        'STATUS PERKAWINAN': 'BELUM KAWIN'
      });
      showToast('Data Ayah, Ibu, dan Wilayah KK berhasil ditarik ke Form Bayi Baru!', 'success');
    }

    function renderMutasiKeluarForm() {
      const scoped = filterByUserScope(appData.pendudukAktif);
      return `
        <div class="space-y-4">
          <h3 class="text-base font-extrabold text-slate-900">3. Pencatatan Pindah Keluar (Per Individu / Satu Keluarga)</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Pilih Warga Pemohon Pindah</label>
              <select id="mutasiKeluarSelectNik" onchange="renderAnggotaIkutPindah(this.value)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">-- Pilih Warga Aktif --</option>
                ${scoped.map(r => `<option value="${escapeHtml(r['NIK'])}">${escapeHtml(r['NAMA'])} - NIK: ${escapeHtml(r['NIK'])} (KK: ${escapeHtml(r['KK'])})</option>`).join('')}
              </select>
            </div>
          </div>
          <div id="mutasiKeluarDetailBox"></div>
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

    async function submitMutasiPindahKeluar(e, noKK) {
      e.preventDefault();
      const checkedNiks = Array.from(document.querySelectorAll('input[name="ikutPindahNik"]:checked')).map(cb => cb.value);
      if (!checkedNiks.length) {
        showToast('Pilih minimal 1 warga yang pindah.', 'warning');
        return;
      }
      const tgl = document.getElementById('pindahTgl').value;
      const lingkup = document.getElementById('pindahLingkup').value;
      const tujuan = document.getElementById('pindahTujuan').value.trim();

      const remainingAktif = [];
      for (const r of appData.pendudukAktif) {
        if (checkedNiks.includes(String(r['NIK']))) {
          r['STATUS PENDUDUK'] = 'Pindah';
          r['STATUS_PENDUDUK'] = 'Pindah';
          r['CATATAN'] = `Pindah (${lingkup}) ke: ${tujuan} (${tgl})`;
          appData.pendudukPindah.push(r);
          appData.riwayatMutasi.unshift({
            id: 'MUT-' + Date.now() + '-' + r['NIK'].slice(-4),
            tanggal: tgl,
            jenis: 'PINDAH KELUAR',
            nik: r['NIK'],
            nama: r['NAMA'],
            dusun: r['DUSUN'],
            rtrw: r['RT/RW'],
            keterangan: `${lingkup} -> ${tujuan}`,
            petugas: currentUser.nama
          });
        } else {
          remainingAktif.push(r);
        }
      }
      appData.pendudukAktif = remainingAktif;
      renderApp();

      // Pindahkan baris secara atomik di Google Sheets: PENDATAAN 2023 -> MUTASI KELUAR
      const res = await sendToGasBackend({
        action: 'prosesMutasiWeb',
        jenisMutasi: 'MUTASI KELUAR',
        nikList: checkedNiks,
        jenisTujuan: lingkup,
        tujDesa: tujuan,
        tglPindah: tgl,
        ketPindah: `Pindah (${lingkup}) ke: ${tujuan}`,
        pendata: currentUser.nama
      }, true);
      await syncAppStateTabs({ APP_RIWAYAT_MUTASI: appData.riwayatMutasi });

      if (res && res.status === 'success') {
        showToast(`${checkedNiks.length} warga berhasil dipindahkan dari ${SHEET_DB_ACTIVE} ke tab MUTASI KELUAR!`, 'success');
      } else {
        showToast(`Tersimpan lokal, namun gagal sinkron ke server: ${res?.message || 'Cek koneksi'}`, 'warning');
      }
    }

    function renderMutasiMeninggalForm() {
      const scoped = filterByUserScope(appData.pendudukAktif);
      return `
        <form onsubmit="submitMutasiKematian(event)" class="space-y-4 max-w-3xl">
          <h3 class="text-base font-extrabold text-slate-900">4. Pencatatan Kematian / Warga Wafat</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 mb-1">Pilih Warga Meninggal *</label>
              <select id="matiNik" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">-- Pilih Warga Aktif --</option>
                ${scoped.map(r => `<option value="${escapeHtml(r['NIK'])}">${escapeHtml(r['NAMA'])} - NIK: ${escapeHtml(r['NIK'])} (${escapeHtml(r['DUSUN'])})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Meninggal *</label>
              <input id="matiTgl" type="date" required value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tempat Meninggal *</label>
              <input id="matiTempat" type="text" required placeholder="Rumah / RSUD Tuban" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Penyebab Kematian *</label>
              <input id="matiPenyebab" type="text" required placeholder="Sakit / Usia Lanjut / Kecelakaan" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Nomor Surat Keterangan Kematian</label>
              <input id="matiNoSurat" type="text" placeholder="474.3 / ... / 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
          </div>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900">
            Catat Kematian & Pindahkan ke Database Meninggal
          </button>
        </form>
      `;
    }

    async function submitMutasiKematian(e) {
      e.preventDefault();
      const nik = document.getElementById('matiNik').value;
      const tgl = document.getElementById('matiTgl').value;
      const tempat = document.getElementById('matiTempat').value.trim();
      const penyebab = document.getElementById('matiPenyebab').value.trim();
      const noSurat = document.getElementById('matiNoSurat').value.trim();

      const idx = appData.pendudukAktif.findIndex(r => String(r['NIK']) === String(nik));
      if (idx === -1) return;
      const warga = appData.pendudukAktif.splice(idx, 1)[0];
      warga['STATUS PENDUDUK'] = 'Meninggal';
      warga['STATUS_PENDUDUK'] = 'Meninggal';
      warga['CATATAN'] = `Wafat tgl ${tgl} di ${tempat} (${penyebab}) - No.Surat: ${noSurat}`;
      appData.pendudukMeninggal.push(warga);

      appData.riwayatMutasi.unshift({
        id: 'MUT-' + Date.now(),
        tanggal: tgl,
        jenis: 'KEMATIAN / WAFAT',
        nik: warga['NIK'],
        nama: warga['NAMA'],
        dusun: warga['DUSUN'],
        rtrw: warga['RT/RW'],
        keterangan: `Wafat di ${tempat} (${penyebab}) • Surat: ${noSurat || '-'}`,
        petugas: currentUser.nama
      });

      renderApp();

      // Pindahkan baris secara atomik di Google Sheets: PENDATAAN 2023 -> KEMATIAN
      const res = await sendToGasBackend({
        action: 'prosesMutasiWeb',
        jenisMutasi: 'KEMATIAN',
        nikList: [String(nik)],
        tglMeninggal: tgl,
        sebabMeninggal: `${penyebab} (Tempat: ${tempat}${noSurat ? ', No.Surat: ' + noSurat : ''})`,
        tglPelaporan: new Date().toISOString().slice(0, 10),
        pendata: currentUser.nama
      }, true);
      await syncAppStateTabs({ APP_RIWAYAT_MUTASI: appData.riwayatMutasi });

      if (res && res.status === 'success') {
        showToast(`Data kematian ${warga['NAMA']} dipindahkan dari ${SHEET_DB_ACTIVE} ke tab KEMATIAN!`, 'success');
      } else {
        showToast(`Tersimpan lokal, namun gagal sinkron ke server: ${res?.message || 'Cek koneksi'}`, 'warning');
      }
    }

