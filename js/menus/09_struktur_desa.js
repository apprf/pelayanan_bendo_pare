    function getKategoriLembagaList() {
      if (typeof appData === 'object' && appData) {
        // 1. Prioritas utama: kategori yang tersinkron di appData.config.kategoriLembaga (dari Cloud APP_CONFIG)
        if (appData.config && Array.isArray(appData.config.kategoriLembaga) && appData.config.kategoriLembaga.length > 0) {
          appData.kategoriLembaga = [...appData.config.kategoriLembaga];
          return appData.kategoriLembaga;
        }
        // 2. Fallback: array di appData.kategoriLembaga
        if (Array.isArray(appData.kategoriLembaga) && appData.kategoriLembaga.length > 0) {
          return appData.kategoriLembaga;
        }
        // 3. Fallback: localStorage perangkat
        const saved = localStorage.getItem('simdesa_kategori_lembaga_v1');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              appData.kategoriLembaga = parsed;
              return appData.kategoriLembaga;
            }
          } catch (_) {}
        }
        appData.kategoriLembaga = [...DEFAULT_KATEGORI_LEMBAGA];
        return appData.kategoriLembaga;
      }
      return [...DEFAULT_KATEGORI_LEMBAGA];
    }

    async function simpanKategoriLembagaList(list) {
      const bersih = [...new Set(
        (Array.isArray(list) ? list : [])
          .map(item => String(item || '').trim())
          .filter(Boolean)
      )];
      if (!bersih.length) return false;

      if (typeof appData === 'object' && appData) {
        appData.kategoriLembaga = bersih;
        if (!appData.config || typeof appData.config !== 'object') {
          appData.config = typeof getDefaultConfig === 'function' ? getDefaultConfig() : {};
        }
        appData.config.kategoriLembaga = bersih;
      }

      try {
        localStorage.setItem('simdesa_kategori_lembaga_v1', JSON.stringify(bersih));
      } catch (_) {}

      if (typeof saveLocalCache === 'function') saveLocalCache();

      // Sinkronkan ke Cloud (APP_CONFIG) agar terlihat di semua pengguna/perangkat lain
      if (typeof syncAppStateTabs === 'function' && appData?.config) {
        await syncAppStateTabs({ APP_CONFIG: appData.config });
      }
      return true;
    }

    async function tambahKategoriLembaga() {
      if (typeof canUserManageStruktur === 'function' && !canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses mengubah kategori lembaga desa.', 'error');
        return;
      }
      const input = document.getElementById('inputKategoriLembagaBaru');
      const namaBaru = input ? String(input.value || '').trim() : '';
      if (!namaBaru) {
        showToast('Masukkan nama kategori lembaga desa terlebih dahulu.', 'warning');
        return;
      }
      const currentList = getKategoriLembagaList();
      const duplikat = currentList.some(k => k.toLowerCase() === namaBaru.toLowerCase());
      if (duplikat) {
        showToast(`Kategori "${namaBaru}" sudah ada.`, 'warning');
        return;
      }
      const updated = [...currentList, namaBaru];
      if (input) input.value = '';
      if (typeof renderApp === 'function') renderApp();
      await simpanKategoriLembagaList(updated);
      showToast(`Kategori "${namaBaru}" berhasil ditambahkan & disinkronkan ke Cloud.`, 'success');
    }

    async function hapusKategoriLembaga(namaKategori) {
      if (typeof canUserManageStruktur === 'function' && !canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses menghapus kategori lembaga desa.', 'error');
        return;
      }
      const currentList = getKategoriLembagaList();
      if (currentList.length <= 1) {
        showToast('Minimal harus ada 1 kategori lembaga desa.', 'warning');
        return;
      }
      const sedangDipakai = typeof appData === 'object' && appData && Array.isArray(appData.strukturDesa)
        ? appData.strukturDesa.some(s => String(s.kategori || '').trim() === String(namaKategori).trim())
        : false;

      if (sedangDipakai) {
        showToast(`Kategori "${namaKategori}" masih dipakai data pengurus, pindahkan atau hapus pengurusnya dulu.`, 'error');
        return;
      }

      const updated = currentList.filter(k => k !== namaKategori);
      if (typeof uiState === 'object' && uiState && uiState.strukturFilterKat === namaKategori) {
        uiState.strukturFilterKat = 'SEMUA';
      }
      if (typeof renderApp === 'function') renderApp();
      await simpanKategoriLembagaList(updated);
      showToast(`Kategori "${namaKategori}" berhasil dihapus & disinkronkan.`, 'success');
    }

    let __geserKategoriLock = false;

    function geserUrutanKategoriLembaga(index, arah) {
      if (typeof canUserManageStruktur === 'function' && !canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses mengubah urutan kategori.', 'error');
        return;
      }
      if (__geserKategoriLock) return;

      const list = [...getKategoriLembagaList()];
      const idxAsal = Number(index);
      const delta = Number(arah) >= 0 ? 1 : -1; // +1 = kanan, -1 = kiri
      const targetIdx = idxAsal + delta;

      if (idxAsal < 0 || idxAsal >= list.length) return;
      if (targetIdx < 0 || targetIdx >= list.length) return;

      __geserKategoriLock = true;
      try {
        // Tukar posisi secara eksplisit: arah +1 geser ke kanan (index + 1), arah -1 geser ke kiri (index - 1)
        const itemAsal = list[idxAsal];
        list[idxAsal] = list[targetIdx];
        list[targetIdx] = itemAsal;

        const bersih = [...new Set(list.map(x => String(x || '').trim()).filter(Boolean))];
        if (typeof appData === 'object' && appData) {
          appData.kategoriLembaga = bersih;
          if (!appData.config || typeof appData.config !== 'object') {
            appData.config = typeof getDefaultConfig === 'function' ? getDefaultConfig() : {};
          }
          appData.config.kategoriLembaga = [...bersih];
        }
        try {
          localStorage.setItem('simdesa_kategori_lembaga_v1', JSON.stringify(bersih));
        } catch (_) {}

        if (typeof saveLocalCache === 'function') saveLocalCache();
        if (typeof renderApp === 'function') renderApp();

        if (typeof syncAppStateTabs === 'function' && appData?.config) {
          Promise.resolve(syncAppStateTabs({ APP_CONFIG: appData.config })).catch(err => {
            console.warn('Gagal sinkronkan urutan kategori ke Cloud:', err);
          });
        }
      } finally {
        setTimeout(() => {
          __geserKategoriLock = false;
        }, 120);
      }
    }

    function getUrutanPengurusValue(item, fallbackIdx = 0) {
      const raw = item?.urutan ?? item?.noUrut ?? item?.order ?? item?.URUTAN;
      const num = Number(raw);
      return Number.isFinite(num) && num > 0 ? num : (fallbackIdx + 1) * 10;
    }

    function getSortedStrukturDesa() {
      const arr = Array.isArray(appData?.strukturDesa) ? [...appData.strukturDesa] : [];
      const kategoriOrder = getKategoriLembagaList();

      return arr
        .map((item, idx) => ({ item, idx }))
        .sort((a, b) => {
          const katA = String(a.item?.kategori || '').trim();
          const katB = String(b.item?.kategori || '').trim();

          const idxKatA = kategoriOrder.indexOf(katA);
          const idxKatB = kategoriOrder.indexOf(katB);

          const rankKatA = idxKatA === -1 ? kategoriOrder.length + 99 : idxKatA;
          const rankKatB = idxKatB === -1 ? kategoriOrder.length + 99 : idxKatB;
          if (rankKatA !== rankKatB) return rankKatA - rankKatB;

          const urutA = getUrutanPengurusValue(a.item, a.idx);
          const urutB = getUrutanPengurusValue(b.item, b.idx);
          if (urutA !== urutB) return urutA - urutB;

          return a.idx - b.idx;
        })
        .map(entry => entry.item);
    }

    async function geserUrutanPengurus(idPengurus, arah) {
      if (typeof canUserManageStruktur === 'function' && !canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses mengubah urutan pengurus.', 'error');
        return;
      }
      if (!Array.isArray(appData?.strukturDesa)) return;

      const sorted = getSortedStrukturDesa();
      const currentIdx = sorted.findIndex(s => String(s.id) === String(idPengurus));
      if (currentIdx === -1) return;

      const targetIdx = currentIdx + arah;
      if (targetIdx < 0 || targetIdx >= sorted.length) return;

      sorted.forEach((item, i) => {
        item.urutan = i + 1;
      });

      const tempUrutan = sorted[currentIdx].urutan;
      sorted[currentIdx].urutan = sorted[targetIdx].urutan;
      sorted[targetIdx].urutan = tempUrutan;

      appData.strukturDesa = sorted.sort((a, b) => a.urutan - b.urutan);

      if (typeof saveLocalCache === 'function') saveLocalCache();
      if (typeof renderApp === 'function') renderApp();
      if (typeof syncAppStateTabs === 'function') {
        await syncAppStateTabs({ APP_STRUKTUR: appData.strukturDesa });
      }
    }
    
    /*************************************************************************
     * 17. MODUL STRUKTUR DESA (10 KATEGORI LEMBAGA + SINKRON FOTO DRIVE)
     *************************************************************************/
    function renderStrukturDesaView() {
      const kat = uiState.strukturFilterKat;
      const canEditStruktur = canUserManageStruktur();
      const sortedStruktur = getSortedStrukturDesa();
      const list = kat === 'SEMUA'
        ? sortedStruktur
        : sortedStruktur.filter(s => s.kategori === kat);
      
      return `
        <div class="space-y-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-xl font-extrabold text-slate-900">Struktur Pemerintahan & Lembaga Desa</h1>
                ${!canEditStruktur ? `
                  <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold">
                    <i class="fa-solid fa-eye mr-1"></i> Mode Lihat (Hanya Baca)
                  </span>
                ` : ''}
              </div>
              <p class="text-xs text-slate-500 mt-0.5">${getKategoriLembagaList().length} Kategori Lembaga Desa (<strong>APP_STRUKTUR</strong>) dengan sinkronisasi otomatis foto dari Drive.</p>
            </div>
            ${canEditStruktur ? `
              <button type="button" onclick="openTambahStrukturModal()" class="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow shrink-0">
                + Tambah Pengurus
              </button>
            ` : ''}
          </div>

          <!-- Filter 10 Kategori -->
          ${(() => {
            const kategoriList = getKategoriLembagaList();
            const aktifKat = uiState.strukturFilterKat || 'SEMUA';
            const totalSemua = Array.isArray(appData.strukturDesa) ? appData.strukturDesa.length : 0;

            return `
              <div class="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" onclick="uiState.strukturFilterKat = 'SEMUA'; renderApp();"
                    class="px-3.5 py-2 rounded-full text-xs font-bold transition ${aktifKat === 'SEMUA' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                    Semua (${totalSemua})
                  </button>

                  ${kategoriList.map((k, idx) => {
                    const isAktif = aktifKat === k;
                    return `
                      <div class="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-bold transition ${isAktif ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                        ${canEditStruktur && idx > 0 ? `
                          <button type="button" onclick="event.stopPropagation(); geserUrutanKategoriLembaga(${idx}, -1);"
                            title="Geser ke kiri"
                            class="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] hover:bg-black/15 transition">
                            &#9664;
                          </button>
                        ` : ''}
                        <button type="button" onclick="uiState.strukturFilterKat = '${escapeHtml(k)}'; renderApp();" class="cursor-pointer px-0.5">
                          ${escapeHtml(k)}
                        </button>
                        ${canEditStruktur && idx < kategoriList.length - 1 ? `
                          <button type="button" onclick="event.stopPropagation(); geserUrutanKategoriLembaga(${idx}, 1);"
                            title="Geser ke kanan"
                            class="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] hover:bg-black/15 transition">
                            &#9654;
                          </button>
                        ` : ''}
                        ${canEditStruktur ? `
                          <button type="button" onclick="event.stopPropagation(); hapusKategoriLembaga('${escapeHtml(k)}');"
                            title="Hapus kategori ${escapeHtml(k)}"
                            class="ml-0.5 w-4 h-4 rounded-full inline-flex items-center justify-center text-[11px] hover:bg-rose-600 hover:text-white transition">
                            &times;
                          </button>
                        ` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>

                ${canEditStruktur ? `
                  <div class="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
                    <input id="inputKategoriLembagaBaru" type="text" placeholder="Nama kategori lembaga baru..."
                      onkeydown="if(event.key==='Enter'){event.preventDefault();tambahKategoriLembaga();}"
                      class="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:border-emerald-600" />
                    <button type="button" onclick="tambahKategoriLembaga()"
                      class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition shrink-0">
                      + Tambah Kategori
                    </button>
                  </div>
                ` : ''}
              </div>
            `;
          })()}

          <!-- Grid Kartu Pengurus -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${list.length === 0 ? `<div class="col-span-full bg-white rounded-2xl p-10 text-center text-slate-400 text-sm border">Belum ada pengurus terdaftar pada kategori ini.</div>` : list.map(s => {
              const wargaDb = s.nik ? appData.pendudukAktif.find(p => String(p['NIK']) === String(s.nik)) : null;
              const rawPhoto = s.foto || (wargaDb ? getIndividuPhotoRaw(wargaDb) : (s.nik ? `FOTO_INDIVIDU/${s.nik}.jpg` : ''));
              const photoUrl = resolveDriveImageUrl(rawPhoto, 'user');
              const alamatDb = wargaDb
                ? [wargaDb['DUSUN'] ? `Dsn. ${wargaDb['DUSUN']}` : '', wargaDb['RT/RW'] ? `RT/RW ${wargaDb['RT/RW']}` : ''].filter(Boolean).join(', ')
                : '';
              const alamatTampil = s.alamat || alamatDb || '-';
              return `
                <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col items-center text-center relative">
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold mb-3">${escapeHtml(s.kategori)}</span>
                  <img src="${escapeHtml(photoUrl)}" alt="Foto Pengurus" class="w-20 h-20 rounded-2xl object-cover border border-slate-200 mb-3 bg-slate-100" onerror="this.src='https://placehold.co/150x150/e2e8f0/475569?text=PENGURUS'" />
                  <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(s.nama)}</h3>
                  <div class="text-xs font-semibold text-emerald-700 mt-0.5">${escapeHtml(s.jabatan)}</div>
                  <div class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-location-dot text-slate-400 mr-1"></i>${escapeHtml(alamatTampil)}</div>
                  ${s.noHp ? (() => {
                    const waUrl = formatNoHpKeWhatsapp(s.noHp);
                    const pesanAwal = encodeURIComponent(`Halo ${s.nama || 'Bapak/Ibu'}, izin menghubungi terkait ${s.jabatan || 'pelayanan desa'}.`);
                    const hrefWa = waUrl ? `${waUrl}?text=${pesanAwal}` : '';
                    return hrefWa
                      ? `<a href="${escapeHtml(hrefWa)}" target="_blank" rel="noopener noreferrer"
                          title="Chat WhatsApp ke ${escapeHtml(s.nama || s.noHp)}"
                          class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline mt-0.5">
                          <i class="fa-brands fa-whatsapp text-emerald-600 text-xs"></i>
                          <span>${escapeHtml(s.noHp)}</span>
                        </a>`
                      : `<div class="text-[11px] text-slate-500 mt-0.5"><i class="fa-solid fa-phone text-emerald-600 mr-1"></i>${escapeHtml(s.noHp)}</div>`;
                  })() : ''}
                  ${canEditStruktur ? `
                    <div class="mt-4 pt-3 border-t border-slate-100 w-full flex justify-center gap-2">
                      <button type="button" onclick="openTambahStrukturModal('${escapeHtml(s.id)}')" class="px-3 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold hover:bg-amber-600 hover:text-white">
                        <i class="fa-solid fa-pen mr-1"></i> Edit
                      </button>
                      <button type="button" onclick="deleteStrukturItem('${escapeHtml(s.id)}')" class="px-3 py-1 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:text-white">
                        <i class="fa-solid fa-trash mr-1"></i> Hapus
                      </button>
                      <button type="button" onclick="geserUrutanPengurus('${escapeHtml(s.id)}', -1)"
                        title="Naikkan urutan pengurus"
                        class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                        &#9650;
                      </button>
                      <button type="button" onclick="geserUrutanPengurus('${escapeHtml(s.id)}', 1)"
                        title="Turunkan urutan pengurus"
                        class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                        &#9660;
                      </button>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function openTambahStrukturModal(editId = null) {
      if (!canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses untuk mengubah Struktur Desa.', 'error');
        return;
      }
      
      const existing = editId ? appData.strukturDesa.find(s => String(s.id) === String(editId)) : null;
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900">${existing ? 'Edit Pengurus Struktur & Lembaga Desa' : 'Tambah Pengurus Struktur & Lembaga Desa'}</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form onsubmit="saveStrukturItem(event, '${existing ? escapeHtml(existing.id) : ''}')" class="p-5 space-y-3">
          <div>
            <label class="block text-xs font-bold mb-1">Kategori Lembaga *</label>
            <select id="strKategori" class="w-full px-3 py-2.5 rounded-xl border text-xs bg-white">
              ${getKategoriLembagaList().map(k => `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div class="relative">
            <label class="block text-xs font-bold mb-1">NIK Pengurus (Ketik NIK / Nama untuk Cari di Database, atau Isi Manual)</label>
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <i class="fa-solid fa-magnifying-glass"></i>
              </span>
              <input id="strNik" type="text" autocomplete="off"
                value="${escapeHtml(existing ? existing.nik : '')}"
                oninput="searchStrukturWargaByNikOrName(this.value)"
                onfocus="searchStrukturWargaByNikOrName(this.value)"
                placeholder="Ketik 16 digit NIK atau nama warga..."
                class="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
            </div>
            <div id="strWargaDropdownList" class="hidden absolute z-30 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white rounded-xl border border-slate-300 shadow-xl divide-y divide-slate-100"></div>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Nama Lengkap & Gelar *</label>
            <input id="strNama" type="text" required value="${escapeHtml(existing ? existing.nama : '')}" placeholder="Otomatis dari database atau ketik manual"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-bold" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Alamat (Dusun, RT/RW)</label>
            <input id="strAlamat" type="text" value="${escapeHtml(existing ? (existing.alamat || '') : '')}" placeholder="Otomatis dari database (Dusun & RT/RW) atau ketik manual"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold mb-1">Jabatan *</label>
              <input id="strJabatan" type="text" required value="${escapeHtml(existing ? existing.jabatan : '')}" placeholder="Ketua / Sekretaris / Anggota"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">No. HP / WhatsApp</label>
              <input id="strHp" type="text" value="${escapeHtml(existing ? (existing.noHp || '') : '')}" placeholder="Otomatis dari database atau ketik manual"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
          </div>
          <div class="pt-3 border-t flex justify-end gap-2">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl border text-xs font-bold">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">Simpan ke APP_STRUKTUR</button>
          </div>
        </form>
      `;
      openGlobalModal(html);
    }

    function searchStrukturWargaByNikOrName(keyword) {
      const dd = document.getElementById('strWargaDropdownList');
      if (!dd) return;
      const q = (keyword || '').trim().toLowerCase();
      if (!q) {
        dd.classList.add('hidden');
        return;
      }

      // Jika ketik tepat 16 digit NIK yang terdaftar, isi otomatis langsung
      if (q.length === 16) {
        const exact = appData.pendudukAktif.find(r => String(r['NIK']) === q);
        if (exact) {
          selectWargaForStruktur(exact['NIK']);
          return;
        }
      }

      const matches = appData.pendudukAktif.filter(r =>
        String(r['NIK'] || '').toLowerCase().includes(q) ||
        String(r['NAMA'] || '').toLowerCase().includes(q)
      ).slice(0, 12);

      if (matches.length === 0) {
        dd.innerHTML = `<div class="p-2.5 text-[11px] text-slate-500">NIK/Nama tidak ditemukan di database. Silakan lanjutkan pengisian secara manual.</div>`;
      } else {
        dd.innerHTML = matches.map(r => `
          <button type="button" onclick="selectWargaForStruktur('${escapeHtml(r['NIK'])}')"
            class="w-full text-left px-3 py-2 hover:bg-emerald-50 transition flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(r['NAMA'])}</div>
              <div class="text-[11px] font-mono text-slate-500">NIK: ${escapeHtml(r['NIK'])}</div>
            </div>
            <div class="text-right shrink-0 text-[11px] text-emerald-700 font-semibold">
              ${escapeHtml(r['NO. HP'] || 'No. HP kosong')}
            </div>
          </button>
        `).join('');
      }
      dd.classList.remove('hidden');
    }

    function selectWargaForStruktur(nik) {
      const w = appData.pendudukAktif.find(r => String(r['NIK']) === String(nik));
      const dd = document.getElementById('strWargaDropdownList');
      if (dd) dd.classList.add('hidden');
      if (!w) return;

      const nikInp = document.getElementById('strNik');
      const namaInp = document.getElementById('strNama');
      const alamatInp = document.getElementById('strAlamat');
      const hpInp = document.getElementById('strHp');

      if (nikInp) nikInp.value = w['NIK'] || '';
      if (namaInp) namaInp.value = w['NAMA'] || '';
      if (alamatInp) {
        const dusun = String(w['DUSUN'] || '').trim();
        const rtrw = String(w['RT/RW'] || '').trim();
        alamatInp.value = [
          dusun ? `Dsn. ${dusun}` : '',
          rtrw ? `RT/RW ${rtrw}` : ''
        ].filter(Boolean).join(', ');
      }
      if (hpInp && w['NO. HP']) hpInp.value = w['NO. HP'];
      showToast(`Data pengurus diisi dari database: ${w['NAMA']}`, 'success');
    }

    async function saveStrukturItem(e, editId = '') {
      e.preventDefault();
      if (!canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses untuk mengubah Struktur Desa.', 'error');
        return;
      }
      const nik = document.getElementById('strNik').value.trim();
      const wargaMatch = nik ? appData.pendudukAktif.find(p => String(p['NIK']) === nik) : null;
      const autoFoto = (wargaMatch && getIndividuPhotoRaw(wargaMatch))
        ? getIndividuPhotoRaw(wargaMatch)
        : (nik ? `FOTO_INDIVIDU/${nik}.jpg` : '');

      const payload = {
        id: editId || 'STR-' + Date.now(),
        kategori: document.getElementById('strKategori').value,
        nik,
        nama: document.getElementById('strNama').value.trim().toUpperCase(),
        alamat: (document.getElementById('strAlamat')?.value || '').trim(),
        jabatan: document.getElementById('strJabatan').value.trim(),
        noHp: document.getElementById('strHp').value.trim(),
        foto: autoFoto
      };

      if (editId) {
        const idx = appData.strukturDesa.findIndex(s => String(s.id) === String(editId));
        if (idx !== -1) appData.strukturDesa[idx] = { ...appData.strukturDesa[idx], ...payload };
      } else {
        appData.strukturDesa.push(payload);
      }

      closeGlobalModal();
      renderApp();
      await syncAppStateTabs({ APP_STRUKTUR: appData.strukturDesa });
      showToast('Data pengurus struktur desa disimpan ke APP_STRUKTUR!', 'success');
    }

    async function deleteStrukturItem(id) {
      if (!canUserManageStruktur()) {
        showToast('Anda tidak memiliki hak akses untuk menghapus pengurus Struktur Desa.', 'error');
        return;
      }
      appData.strukturDesa = appData.strukturDesa.filter(s => String(s.id) !== String(id));
      renderApp();
      await syncAppStateTabs({ APP_STRUKTUR: appData.strukturDesa });
      showToast('Pengurus dihapus dari struktur desa.', 'info');
    }

    function formatNoHpKeWhatsapp(noHp) {
      let digits = String(noHp || '').replace(/\D/g, '');
      if (!digits) return '';
      if (digits.startsWith('0')) {
        digits = '62' + digits.slice(1);
      } else if (digits.startsWith('8')) {
        digits = '62' + digits;
      }
      return `https://wa.me/${digits}`;
    }

