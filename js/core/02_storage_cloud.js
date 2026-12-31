    function getIndividuPhotoRaw(row) {
      if (!row) return '';
      return row['FOTO INDIVIDU'] || row['FOTO'] || '';
    }

    function normalizeDriveRelativePath(val, folderType = 'FOTO_INDIVIDU', fallbackKey = '') {
      if (!val || typeof val !== 'string') return '';
      let clean = val.trim().replace(/\\/g, '/');
      if (!clean) return '';

      // Jika sudah format path relatif standar
      if (/^(FOTO_INDIVIDU|FOTO_RUMAH|BERKAS_PENDUKUNG)\//i.test(clean)) {
        const parts = clean.split('/');
        return `${parts[0].toUpperCase()}/${parts.slice(1).join('/')}`;
      }

      // Jika hanya nama file (misal: "3523110101850001.jpg")
      if (!clean.startsWith('http://') && !clean.startsWith('https://') && !clean.startsWith('data:')) {
        const fileNameOnly = clean.split('/').pop();
        return `${folderType}/${fileNameOnly}`;
      }

      // Jika berupa URL Google Drive/base64 saat upload baru, kembalikan path standar jika fallbackKey tersedia
      if (fallbackKey) {
        return `${folderType}/${fallbackKey}.jpg`;
      }
      return clean;
    }

    function registerDriveFileMapping(rawVal, resolvedUrl) {
      if (!rawVal || !resolvedUrl) return;
      const cleanKey = String(rawVal).trim().replace(/\\/g, '/');
      driveFileIndexMap[cleanKey] = resolvedUrl;
      driveFileIndexMap[cleanKey.toLowerCase()] = resolvedUrl;
      const baseName = cleanKey.split('/').pop();
      if (baseName) {
        driveFileIndexMap[baseName] = resolvedUrl;
        driveFileIndexMap[baseName.toLowerCase()] = resolvedUrl;
      }
    }

    function resolveDriveImageUrl(val, fallbackType = 'user') {
      const fallbackUser = 'https://placehold.co/200x200/e2e8f0/475569?text=FOTO+WARGA';
      const fallbackHouse = 'https://placehold.co/400x260/e2e8f0/475569?text=FOTO+RUMAH';
      const fallback = fallbackType === 'house' ? fallbackHouse : fallbackUser;
      if (!val || typeof val !== 'string') return fallback;
      const clean = val.trim().replace(/\\/g, '/');
      if (!clean) return fallback;

      // 1. Jika data URI (pratinjau lokal sementara)
      if (clean.startsWith('data:image/')) {
        return clean;
      }
      
      // 1b. Cek cache lokal lampiran permohonan
      const cachedLampiran = window.__permohonanLampiranCache?.[clean] || window.__permohonanLampiranCache?.[clean.toLowerCase()];
      if (cachedLampiran) {
        return cachedLampiran;
      }

      // 2. Cek apakah path relatif sudah terindeks dari Google Drive backend
      const mapped = driveFileIndexMap[clean] || driveFileIndexMap[clean.toLowerCase()];
      if (mapped) return mapped;
      const baseName = clean.split('/').pop();
      if (baseName && (driveFileIndexMap[baseName] || driveFileIndexMap[baseName.toLowerCase()])) {
        return driveFileIndexMap[baseName] || driveFileIndexMap[baseName.toLowerCase()];
      }

      // 3. Jika URL penuh (termasuk Google Drive view/open/uc/thumbnail)
      if (clean.startsWith('http://') || clean.startsWith('https://')) {
        const matchId = clean.match(/[-\w]{25,}/);
        if (clean.includes('drive.google.com') && matchId) {
          return `https://drive.google.com/thumbnail?id=${matchId[0]}&sz=w600`;
        }
        return clean;
      }

      // 4. Jika berupa path relatif spreadsheet (misal: FOTO_INDIVIDU/352311...jpg atau FOTO_RUMAH/352311...jpg)
      const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || DEFAULT_GAS_WEB_APP_URL;
      const folderId = (appData && appData.config && appData.config.driveMainFolderId) || DEFAULT_DRIVE_MAIN_FOLDER_ID;
      if (gasUrl) {
        const sep = gasUrl.includes('?') ? '&' : '?';
        return `${gasUrl}${sep}action=getFile&path=${encodeURIComponent(clean)}&folderId=${encodeURIComponent(folderId)}`;
      }

      return `https://placehold.co/300x300/ecfdf5/047857?text=${encodeURIComponent(baseName || 'DRIVE_FILE')}`;
    }

    function muatGambarLampiranGas(imgEl, rawPath) {
      if (!imgEl || imgEl.dataset.gasLoaded === '1') return;
      imgEl.dataset.gasLoaded = '1';

      const clean = String(rawPath || '').trim().replace(/\\/g, '/');
      if (!clean) return;

      const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || DEFAULT_GAS_WEB_APP_URL;
      const folderId = (appData && appData.config && appData.config.driveMainFolderId) || DEFAULT_DRIVE_MAIN_FOLDER_ID;
      if (!gasUrl) return;

      const cbName = '__cbLampiran_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
      const scriptEl = document.createElement('script');

      window[cbName] = function (data) {
        try {
          let finalSrc = '';
          if (data?.thumbnailUrl) {
            finalSrc = data.thumbnailUrl;
          } else if (data?.fileId || data?.id) {
            const fid = data.fileId || data.id;
            finalSrc = `https://drive.google.com/thumbnail?id=${fid}&sz=w1000`;
          } else if (data?.dataUrl) {
            finalSrc = data.dataUrl;
          } else if (data?.base64) {
            const mime = data.mimeType || 'image/jpeg';
            finalSrc = `data:${mime};base64,${data.base64}`;
          }

          if (finalSrc) {
            window.__permohonanLampiranCache = window.__permohonanLampiranCache || {};
            window.__permohonanLampiranCache[clean] = finalSrc;
            window.__permohonanLampiranCache[clean.toLowerCase()] = finalSrc;
            imgEl.src = finalSrc;
          }
        } finally {
          delete window[cbName];
          scriptEl.remove();
        }
      };

      scriptEl.onerror = function () {
        delete window[cbName];
        scriptEl.remove();
      };

      const sep = gasUrl.includes('?') ? '&' : '?';
      scriptEl.src = `${gasUrl}${sep}action=getDriveFile&relativePath=${encodeURIComponent(clean)}&mainFolderId=${encodeURIComponent(folderId)}&callback=${cbName}`;
      document.head.appendChild(scriptEl);
    }

    // Normalisasi 1 baris penduduk agar seluruh 55 kolom lengkap & sinkron FOTO / FOTO INDIVIDU
    function normalizePendudukRow(rawRow = {}, indexFallback = null) {
      const row = {};
      KOLOM_55_PENDUDUK.forEach(col => {
        row[col] = rawRow[col] !== undefined && rawRow[col] !== null ? String(rawRow[col]) : '';
      });
      if (!row['NO'] || !row['NO'].trim()) {
        row['NO'] = generateUniqueNo8();
      }
      const parsedUrut = parseInt(String(row['No Urut'] || '').replace(/[^\d]/g, ''), 10);
      if (isNaN(parsedUrut) || parsedUrut <= 0) {
        const fallbackVal = indexFallback !== null ? indexFallback : getNextNoUrut();
        row['No Urut'] = String(fallbackVal);
      } else {
        row['No Urut'] = String(parsedUrut);
      }
      const fotoInd = rawRow['FOTO INDIVIDU'] || rawRow['FOTO'] || '';
      row['FOTO'] = fotoInd;
      row['FOTO INDIVIDU'] = fotoInd;
      if (rawRow['FOTO_URL']) row['FOTO_URL'] = String(rawRow['FOTO_URL']);
      if (rawRow['FOTO_RUMAH_URL']) row['FOTO_RUMAH_URL'] = String(rawRow['FOTO_RUMAH_URL']);
      if (fotoInd && rawRow['FOTO_URL']) registerDriveFileMapping(fotoInd, rawRow['FOTO_URL']);
      if (row['FOTO RUMAH'] && rawRow['FOTO_RUMAH_URL']) registerDriveFileMapping(row['FOTO RUMAH'], rawRow['FOTO_RUMAH_URL']);

      // Normalisasi Jenis Kelamin (L / LAKI-LAKI vs P / PEREMPUAN)
      if (row['JENIS KELAMIN']) {
        row['JENIS KELAMIN'] = normalizeJenisKelamin(row['JENIS KELAMIN']);
      }

      // Normalisasi SHDK agar tidak tertimpa menjadi KEPALA KELUARGA
      if (row['SHDK']) {
        row['SHDK'] = normalizeShdk(row['SHDK']);
      }

      // Hitung ulang Umur dari Tanggal Lahir dengan parser tanggal fleksibel
      const computedAge = calculateAge(row['TANGGAL LAHIR']);
      if (computedAge !== null) {
        row['Umur'] = String(computedAge);
      } else if (row['Umur']) {
        const parsedAge = parseInt(String(row['Umur']).replace(/[^\d]/g, ''), 10);
        row['Umur'] = !isNaN(parsedAge) ? String(parsedAge) : '';
      }

      // Selaraskan Kolom H (ASAL PENDUDUK) dan Kolom AZ (STATUS PENDUDUK)
      const asalFix = row['ASAL PENDUDUK'] || rawRow['ASAL_PENDUDUK'] || rawRow['STATUS KEPENDUDUKAN'] || 'Penduduk Asli';
      const statusFix = row['STATUS PENDUDUK'] || rawRow['STATUS_PENDUDUK'] || 'Aktif';
      row['ASAL PENDUDUK'] = asalFix;
      row['ASAL_PENDUDUK'] = asalFix;
      row['STATUS KEPENDUDUKAN'] = asalFix;
      row['STATUS PENDUDUK'] = statusFix;
      row['STATUS_PENDUDUK'] = statusFix;

      return row;
    }

    function saveLocalCache() {
      const nowTs = Date.now();
      appData._cachedAt = nowTs;
      appData.savedAt = nowTs;

      // Jika IndexedDB tersedia, langsung simpan data besar ke IndexedDB saja
      // agar tidak memicu QuotaExceededError di localStorage setiap kali simpan.
      if (typeof simpanCacheBesarKeIndexedDb === 'function') {
        simpanCacheBesarKeIndexedDb(LOCAL_STORAGE_KEY, appData).catch(err => {
          console.warn('Gagal menyimpan cache ke IndexedDB:', err);
        });
        return;
      }

      // Fallback hanya jika browser tidak mendukung / tidak ada fungsi IndexedDB
      if (!window.__localStorageFull) {
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appData));
        } catch (e) {
          window.__localStorageFull = true;
          console.warn('Cache LocalStorage penuh:', e);
          try {
            localStorage.removeItem(LOCAL_STORAGE_KEY);
          } catch (_) {}
        }
      }
    }

    function loadLocalCache() {
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          appData = {
            ...appData,
            ...parsed,
            config: {
              ...getDefaultConfig(),
              ...(parsed.config || {}),
              loginTheme: {
                ...getDefaultConfig().loginTheme,
                ...((parsed.config && parsed.config.loginTheme) || {})
              },
              kertasSurat: {
                ...getDefaultConfig().kertasSurat,
                ...((parsed.config && parsed.config.kertasSurat) || {})
              },
              customOptions: {
                ...DEFAULT_MASTER_OPTIONS,
                ...((parsed.config && parsed.config.customOptions) || {})
              }
            }
          };
          if (!appData.config.gasWebAppUrl) appData.config.gasWebAppUrl = DEFAULT_GAS_WEB_APP_URL;
          if (!appData.config.driveMainFolderId) appData.config.driveMainFolderId = DEFAULT_DRIVE_MAIN_FOLDER_ID;
          return true;
        }
      } catch (e) {
        console.warn('Gagal membaca cache lokal:', e);
      }
      return false;
    }
    
    function terapkanParsedCacheKeAppData(parsed) {
      if (!parsed || typeof parsed !== 'object') return false;
      appData = {
        ...appData,
        ...parsed,
        config: {
          ...getDefaultConfig(),
          ...(parsed.config || {}),
          loginTheme: {
            ...getDefaultConfig().loginTheme,
            ...((parsed.config && parsed.config.loginTheme) || {})
          },
          kertasSurat: {
            ...getDefaultConfig().kertasSurat,
            ...((parsed.config && parsed.config.kertasSurat) || {})
          },
          customOptions: {
            ...DEFAULT_MASTER_OPTIONS,
            ...((parsed.config && parsed.config.customOptions) || {})
          }
        }
      };
      if (!appData.config.gasWebAppUrl) appData.config.gasWebAppUrl = DEFAULT_GAS_WEB_APP_URL;
      if (!appData.config.driveMainFolderId) appData.config.driveMainFolderId = DEFAULT_DRIVE_MAIN_FOLDER_ID;
      if (appData.photoUrlMap && typeof appData.photoUrlMap === 'object') {
        Object.entries(appData.photoUrlMap).forEach(([k, v]) => {
          if (typeof registerDriveFileMapping === 'function') {
            registerDriveFileMapping(k, v);
          } else if (typeof driveFileIndexMap === 'object' && driveFileIndexMap !== null) {
            driveFileIndexMap[k] = v;
            driveFileIndexMap[k.toLowerCase()] = v;
          }
        });
      }
      return true;
    }

    async function hydrateCacheDariIndexedDb(forceApply = false) {
      if (typeof muatCacheBesarDariIndexedDb !== 'function') return false;
      try {
        const cached = await muatCacheBesarDariIndexedDb(LOCAL_STORAGE_KEY);
        if (!cached || typeof cached !== 'object') return false;

        const cachedTs = Number(cached._cachedAt || cached.savedAt || 0);
        const currentTs = Number(appData?._cachedAt || appData?.savedAt || 0);
        const currentCount = Array.isArray(appData?.pendudukAktif) ? appData.pendudukAktif.length : 0;
        const cachedCount = Array.isArray(cached?.pendudukAktif) ? cached.pendudukAktif.length : 0;

        // Jika data saat ini sudah lebih baru dan tidak dipaksa, lewati agar tidak menimpa perubahan terbaru
        if (!forceApply && currentTs > 0 && cachedTs > 0 && cachedTs < currentTs) {
          return false;
        }

        // Jika memori sudah punya data penduduk aktif dan cache IndexedDB kosong, jangan timpa
        if (!forceApply && currentCount > 0 && cachedCount === 0) {
          return false;
        }
        
        // Jika memori sudah punya data penduduk aktif tapi belum bertempel waktu, jangan timpa cache lama
        if (!forceApply && currentCount > 0 && currentTs === 0 && cachedTs > 0) {
          return false;
        }

        const ok = typeof terapkanParsedCacheKeAppData === 'function'
          ? terapkanParsedCacheKeAppData(cached)
          : false;

        if (ok) {
          if (typeof syncActiveUserWithLoadedUsers === 'function') {
            syncActiveUserWithLoadedUsers();
          }
          if (typeof updateSyncStatus === 'function' && (!syncStatus || syncStatus.state === 'idle')) {
            updateSyncStatus('offline', 'Dimuat dari cache IndexedDB');
          }
          if (typeof renderApp === 'function') {
            renderApp();
          }
        }
        return ok;
      } catch (e) {
        console.warn('Gagal memuat cache dari IndexedDB:', e);
        return false;
      }
    }
        
    function simdesaOpenCacheDb() {
      return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) return reject(new Error('IndexedDB tidak didukung'));
        const req = indexedDB.open('SIMDESA_CACHE_DB_V1', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('cache')) {
            db.createObjectStore('cache');
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    async function simpanCacheBesarKeIndexedDb(key, value) {
      const db = await simdesaOpenCacheDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('cache', 'readwrite');
        tx.objectStore('cache').put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    }

    async function muatCacheBesarDariIndexedDb(key) {
      const db = await simdesaOpenCacheDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('cache', 'readonly');
        const req = tx.objectStore('cache').get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }    
    
    function enqueueOfflineAction(payload) {
      if (!payload || payload.action === 'uploadFile') return;
      try {
        let q = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
        if (payload.action === 'fullSync') {
          q = q.filter(item => item?.payload?.action !== 'fullSync');
        }
        q.push({
          id: 'Q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          timestamp: new Date().toISOString(),
          payload
        });
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q));
      } catch (e) {
        console.error('Gagal menyimpan antrean offline:', e);
      }
    }

    async function flushOfflineQueue() {
      let q = [];
      try {
        q = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
      } catch (e) { q = []; }
      if (!q.length) return;

      const MAX_RETRY = 3;
      const remaining = [];
      let sentCount = 0;
      let droppedCount = 0;

      for (const item of q) {
        const retryCount = Number(item._retryCount || 0);
        try {
          const res = await postToGasDirect(item.payload);
          if (!res || res.status === 'error') {
            if (retryCount + 1 < MAX_RETRY) {
              remaining.push({ ...item, _retryCount: retryCount + 1 });
            } else {
              droppedCount++;
              console.warn('Antrean offline dibuang setelah 3x gagal:', item);
            }
          } else {
            sentCount++;
          }
        } catch (err) {
          if (retryCount + 1 < MAX_RETRY) {
            remaining.push({ ...item, _retryCount: retryCount + 1 });
          } else {
            droppedCount++;
            console.warn('Antrean offline dibuang setelah 3x timeout/error:', item, err);
          }
        }
      }

      if (remaining.length > 0) {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
      } else {
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
      }

      if (sentCount > 0 && remaining.length === 0) {
        showToast(`${sentCount} antrean sinkronisasi offline berhasil terkirim ke Google Sheets!`, 'success');
      } else if (droppedCount > 0) {
        showToast(`${droppedCount} antrean lama dibersihkan setelah ${MAX_RETRY}x gagal kirim.`, 'warning');
      }
    }

    function clearOfflineQueue() {
      try {
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
        if (typeof updateSyncStatus === 'function') {
          updateSyncStatus('online', 'Antrean lokal dibersihkan');
        }
        if (typeof showToast === 'function') {
          showToast('Antrean sinkronisasi offline berhasil dibersihkan.', 'success');
        }
      } catch (e) {
        console.warn('Gagal membersihkan antrean offline:', e);
      }
    }

    function updateSyncStatus(state, message) {
      syncStatus.state = state;
      syncStatus.message = message;
      if (state === 'online') {
        syncStatus.lastSync = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      const badgeEl = document.getElementById('headerSyncBadge');
      if (badgeEl) {
        badgeEl.innerHTML = renderSyncBadgeInner();
      }
      const sidebarBadgeEl = document.getElementById('sidebarSyncStatus');
      if (sidebarBadgeEl && typeof renderSidebarSyncInner === 'function') {
        sidebarBadgeEl.innerHTML = renderSidebarSyncInner();
      }
      const headerBtnEl = document.getElementById('headerManualSyncBtn');
        if (headerBtnEl) {
          const isDemo = appData?.config?.modeAplikasi === 'DEMO';
          const isSyncing = !isDemo && syncStatus.state === 'syncing';

          headerBtnEl.disabled = isSyncing;
          headerBtnEl.title = isSyncing
            ? 'Sedang menyinkronkan...'
            : (syncStatus.state === 'online' ? 'Sinkronisasi manual sekarang (Terhubung)' : 'Sinkronisasi manual sekarang (Lokal/Offline)');

          headerBtnEl.className = isSyncing
            ? 'w-9 h-9 rounded-xl border flex items-center justify-center transition shrink-0 bg-sky-50 text-sky-700 border-sky-200 cursor-wait'
            : (isDemo
                ? 'w-9 h-9 rounded-xl border flex items-center justify-center transition shrink-0 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                : (syncStatus.state === 'online'
                    ? 'w-9 h-9 rounded-xl border flex items-center justify-center transition shrink-0 bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'w-9 h-9 rounded-xl border flex items-center justify-center transition shrink-0 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'));

          headerBtnEl.innerHTML = typeof renderHeaderSyncBtnInner === 'function'
            ? renderHeaderSyncBtnInner()
            : `<i class="fa-solid fa-rotate text-sm ${isSyncing ? 'fa-spin' : ''}"></i>`;
        }
    }

    function renderSyncBadgeInner() {
      const isDemo = appData.config.modeAplikasi === 'DEMO';
      if (isDemo) {
        return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> MODE DEMO LOKAL
        </span>`;
      }
      if (syncStatus.state === 'syncing') {
        return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-200">
          <i class="fa-solid fa-rotate fa-spin"></i> Sinkronisasi Cloud...
        </span>`;
      }
      if (syncStatus.state === 'online') {
        return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200" title="${escapeHtml(syncStatus.message)} • Sinkron otomatis tiap 10 menit saat login">
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Cloud Terhubung ${syncStatus.lastSync ? '(' + syncStatus.lastSync + ')' : ''}
        </span>`;
      }
      return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200" title="${escapeHtml(syncStatus.message)}">
        <span class="w-2 h-2 rounded-full bg-rose-500"></span> Cache Lokal / Offline
      </span>`;
    }
    
    let permohonanLampiranList = [];

    function startAutoSyncScheduler() {
      stopAutoSyncScheduler();
      if (!currentUser) return;
      autoSyncIntervalId = setInterval(() => {
        if (!currentUser) {
          stopAutoSyncScheduler();
          return;
        }
        // Jangan hit server GAS saat tab browser sedang disembunyikan / tidak aktif
        if (document.hidden) return;
        if (appData.config.modeAplikasi === 'REAL' && syncStatus.state !== 'syncing') {
          const tabAktif = typeof activeTab !== 'undefined' ? activeTab : '';
          if (tabAktif === 'pbb_desa') {
            // Prioritas 1: data PBB saja
            if (typeof pbbQuickSyncIfNeeded === 'function') pbbQuickSyncIfNeeded(false);
            // Prioritas 2: patch data pendukung di belakang layar
            setTimeout(() => {
              if (!document.hidden && syncStatus.state !== 'syncing') quickSyncFromGasBackend(false);
            }, 2500);
          } else if (tabAktif === 'master_penduduk') {
            // Prioritas 1: sinkron data operasional cepat
            quickSyncFromGasBackend(false);
            // Prioritas 2: patch indeks foto Drive jika masih kosong
            setTimeout(() => {
              if (!document.hidden && typeof loadDriveIndexLazy === 'function' && Object.keys(driveFileIndexMap || {}).length === 0) {
                loadDriveIndexLazy();
              }
            }, 2000);
          } else {
            quickSyncFromGasBackend(false);
            if (typeof pbbQuickSyncIfNeeded === 'function') pbbQuickSyncIfNeeded(false);
          }
        }
      }, AUTO_SYNC_INTERVAL_MS);
    }

    function stopAutoSyncScheduler() {
      if (autoSyncIntervalId !== null) {
        clearInterval(autoSyncIntervalId);
        autoSyncIntervalId = null;
      }
    }

    window.addEventListener('online', () => {
      if (currentUser && appData.config.modeAplikasi === 'REAL') {
        flushOfflineQueue();
        quickSyncFromGasBackend(false);
      }
    });

    /*************************************************************************
     * 4. MESIN SINKRONISASI CLOUD-FIRST KE GOOGLE APPS SCRIPT (Code.gs)
     *************************************************************************/
    let __gasPostQueue = Promise.resolve();

    async function postToGasDirect(payload) {
      const gasUrl = appData.config.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL;

      const executeWithRetry = async () => {
        const MAX_BUSY_RETRY = 2;
        for (let attempt = 0; attempt <= MAX_BUSY_RETRY; attempt++) {
          const response = await fetch(gasUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
          });
          const text = await response.text();
          let parsed;
          try {
            parsed = JSON.parse(text);
          } catch (e) {
            parsed = { status: response.ok ? 'success' : 'error', raw: text };
          }

          const isBusy = parsed && parsed.status === 'error' && /sibuk|antrean|lock/i.test(String(parsed.message || ''));
          if (isBusy && attempt < MAX_BUSY_RETRY) {
            await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
            continue;
          }
          return parsed;
        }
      };

      // Antrekan semua request POST dari tab browser yang sama agar tidak tumpang tindih
      const queuedPromise = __gasPostQueue.then(executeWithRetry, executeWithRetry);
      __gasPostQueue = queuedPromise.catch(() => {});
      return queuedPromise;
    }

    async function sendToGasBackend(payload, silent = false) {
      saveLocalCache();
      if (appData.config.modeAplikasi === 'DEMO') {
        return { status: 'demo_saved' };
      }
      updateSyncStatus('syncing', 'Mengirim pembaruan ke Google Sheets...');
      try {
        const res = await postToGasDirect(payload);
        if (res && (res.status === 'success' || res.success === true)) {
          updateSyncStatus('online', 'Data tersinkron ke Google Sheets');
          return res;
        } else {
          throw new Error((res && res.message) || 'Respon server tidak valid');
        }
      } catch (err) {
        console.warn('Gagal kirim langsung ke GAS, masuk offlineQueue:', err);
        enqueueOfflineAction(payload);
        updateSyncStatus('offline', 'Tersimpan di cache lokal & antrean offline');
        if (!silent) {
          showToast('Koneksi Cloud terganggu. Perubahan disimpan di cache lokal dan akan otomatis dikirim saat online.', 'warning');
        }
        return { status: 'queued', error: err.message };
      }
    }

    // JSONP Fallback jika GET/POST terblokir CORS
    function fetchGasViaJsonp(gasUrl) {
      return new Promise((resolve, reject) => {
        const cbName = 'simdesa_jsonp_cb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
        const script = document.createElement('script');
        const timeout = setTimeout(() => {
          cleanup();
          reject(new Error('JSONP Timeout'));
        }, 12000);

        function cleanup() {
          clearTimeout(timeout);
          delete window[cbName];
          if (script.parentNode) script.parentNode.removeChild(script);
        }

        window[cbName] = function (data) {
          cleanup();
          resolve(data);
        };

        script.onerror = function () {
          cleanup();
          reject(new Error('JSONP Script Load Error'));
        };

        const sep = gasUrl.includes('?') ? '&' : '?';
        script.src = `${gasUrl}${sep}action=getAllData&callback=${cbName}&t=${Date.now()}`;
        document.body.appendChild(script);
      });
    }

    // Tarik Seluruh Data dari Google Apps Script (Cloud-First)
    async function loadFromGasBackend(showFeedback = false) {
      if (appData.config.modeAplikasi === 'DEMO') {
        updateSyncStatus('idle', 'Mode Demo Aktif');
        return false;
      }

      const gasUrl = appData.config.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL;
      const unameParam = (currentUser && currentUser.username)
        ? `&username=${encodeURIComponent(currentUser.username)}`
        : '';
      updateSyncStatus('syncing', 'Menarik data dari Google Sheets...');
      let res = null;

      // 1. Primary GET ?action=getAllData
      try {
        const r = await fetch(`${gasUrl}?action=getAllData${unameParam}&t=${Date.now()}`);
        res = await r.json();
      } catch (e1) {
        // 2. Fallback POST { action: "getAllData" }
        try {
          res = await postToGasDirect({ action: 'getAllData', username: currentUser?.username || '' });
        } catch (e2) {
          // 3. Fallback JSONP
          try {
            res = await fetchGasViaJsonp(gasUrl);
          } catch (e3) {
            console.warn('Semua metode tarik data GAS gagal:', e1, e2, e3);
          }
        }
      }

      if (res && (res.status === 'success' || res.data)) {
        const d = res.data || res;

        const idxMapObj = (typeof driveFileIndexMap === 'object' && driveFileIndexMap) ? driveFileIndexMap : {};
        const cacheMapLama = (appData.photoUrlMap && typeof appData.photoUrlMap === 'object') ? appData.photoUrlMap : {};
        const jumlahCacheLama = Object.keys(cacheMapLama).length;

        if (d.photoUrlMap && typeof d.photoUrlMap === 'object') {
          const entriesBaru = Object.entries(d.photoUrlMap);
          const adaPerubahanUrl =
            showFeedback ||
            jumlahCacheLama === 0 ||
            entriesBaru.length !== jumlahCacheLama ||
            entriesBaru.some(([k, v]) => cacheMapLama[k] !== v);

          if (adaPerubahanUrl) {
            appData.photoUrlMap = { ...cacheMapLama, ...d.photoUrlMap };
            entriesBaru.forEach(([k, v]) => {
              if (typeof registerDriveFileMapping === 'function') {
                registerDriveFileMapping(k, v);
              } else {
                idxMapObj[k] = v;
                idxMapObj[k.toLowerCase()] = v;
                const fname = k.split('/').pop();
                if (fname) {
                  idxMapObj[fname] = v;
                  idxMapObj[fname.toLowerCase()] = v;
                }
              }
            });
          } else if (Object.keys(idxMapObj).length === 0) {
            // Hidrasi cepat dari cache tanpa memproses ulang seluruh mapping
            entriesBaru.forEach(([k, v]) => {
              if (typeof registerDriveFileMapping === 'function') {
                registerDriveFileMapping(k, v);
              } else {
                idxMapObj[k] = v;
                idxMapObj[k.toLowerCase()] = v;
              }
            });
          }
        }

        // Indeks peta file Drive jika dikirimkan oleh Code.gs (driveFiles / fileIndex)
        const rawDriveFiles = d.driveFiles || d.fileIndex || res.driveFiles || {};
        if (rawDriveFiles && typeof rawDriveFiles === 'object') {
          const updatedPhotoMap = { ...(appData.photoUrlMap || {}) };
          let adaTambahanDrive = false;

          if (Array.isArray(rawDriveFiles)) {
            rawDriveFiles.forEach(item => {
              const p = item.path || item.relativePath || item.name;
              const u = item.url || item.thumbnailUrl || (item.id ? `https://drive.google.com/thumbnail?id=${item.id}&sz=w600` : '');
              if (p && u && updatedPhotoMap[p] !== u) {
                updatedPhotoMap[p] = u;
                adaTambahanDrive = true;
                registerDriveFileMapping(p, u);
              }
            });
          } else {
            Object.keys(rawDriveFiles).forEach(k => {
              const val = rawDriveFiles[k];
              const u = typeof val === 'string'
                ? (val.startsWith('http') ? resolveDriveImageUrl(val) : `https://drive.google.com/thumbnail?id=${val}&sz=w600`)
                : (val && (val.url || (val.id ? `https://drive.google.com/thumbnail?id=${val.id}&sz=w600` : '')));
              if (u && updatedPhotoMap[k] !== u) {
                updatedPhotoMap[k] = u;
                adaTambahanDrive = true;
                registerDriveFileMapping(k, u);
              }
            });
          }

          if (adaTambahanDrive) {
            appData.photoUrlMap = updatedPhotoMap;
          }
        }

        // Mapping langsung seluruh key dari Code.gs
        const rawAktif = d.pendudukAktif || d.penduduk || [];
        if (Array.isArray(rawAktif)) {
          appData.pendudukAktif = rawAktif.map((row, i) => normalizePendudukRow(row, i + 1));
        }
        if (Array.isArray(d.pendudukPindah)) {
          appData.pendudukPindah = d.pendudukPindah.map((row, i) => ({
            ...row,
            ...normalizePendudukRow(row, i + 1)
          }));
        }
        if (Array.isArray(d.pendudukMeninggal)) {
          appData.pendudukMeninggal = d.pendudukMeninggal.map((row, i) => ({
            ...row,
            ...normalizePendudukRow(row, i + 1)
          }));
        }
        if (Array.isArray(d.riwayatMutasiMasuk)) appData.riwayatMutasiMasuk = d.riwayatMutasiMasuk;
        if (Array.isArray(d.riwayatMutasiLahir)) appData.riwayatMutasiLahir = d.riwayatMutasiLahir;
        if (Array.isArray(d.arsipSurat)) appData.arsipSurat = d.arsipSurat;
        if (Array.isArray(d.permohonanSurat)) appData.permohonanSurat = d.permohonanSurat;
        if (Array.isArray(d.permohonanKeRtRw)) appData.permohonanKeRtRw = d.permohonanKeRtRw;
        if (Array.isArray(d.riwayatMutasi)) appData.riwayatMutasi = d.riwayatMutasi;
        if (Array.isArray(d.antreanVerifikasiPenduduk)) appData.antreanVerifikasiPenduduk = d.antreanVerifikasiPenduduk;
        if (Array.isArray(d.strukturDesa) && d.strukturDesa.length > 0) appData.strukturDesa = d.strukturDesa;
        if (Array.isArray(d.templateSurat) && d.templateSurat.length > 0) appData.templateSurat = d.templateSurat;
        if (Array.isArray(d.users) && d.users.length > 0) {
          appData.users = d.users.map((u, idx) => ({
            ...u,
            id: u.id !== undefined && u.id !== null && String(u.id).trim() !== ''
              ? String(u.id).trim()
              : `USR-${String(u.username || idx).trim()}-${idx}`,
            scopeType: u.scopeType || 'ALL',
            scopeValues: Array.isArray(u.scopeValues)
              ? u.scopeValues
              : (typeof u.scopeValues === 'string' && u.scopeValues.trim()
                  ? u.scopeValues.split(',').map(s => s.trim())
                  : ['ALL']),
            allowedMenus: Array.isArray(u.allowedMenus)
              ? u.allowedMenus
              : (typeof u.allowedMenus === 'string' && u.allowedMenus.trim()
                  ? u.allowedMenus.split(',').map(s => s.trim())
                  : ALL_MENU_ITEMS.map(m => m.id)),
            canVerifyPenduduk: u.canVerifyPenduduk === true || String(u.canVerifyPenduduk).toLowerCase() === 'true',
            canManagePengumuman: u.canManagePengumuman === true || String(u.canManagePengumuman).toLowerCase() === 'true',
            canManageStruktur: u.canManageStruktur === true || String(u.canManageStruktur).toLowerCase() === 'true',
            canAjukanPengantar: u.canAjukanPengantar === true || String(u.canAjukanPengantar).toLowerCase() === 'true',
            canKirimInfoRtRw: u.canKirimInfoRtRw === true || String(u.canKirimInfoRtRw).toLowerCase() === 'true'
          }));
        }
        if (Array.isArray(d.wilayah) && d.wilayah.length > 0) appData.wilayah = d.wilayah;

        // Jika config dari Cloud null (pertama kali koneksi), pertahankan config lokal lalu dorong inisialisasi awal ke Cloud
        if (!d.config || Object.keys(d.config).length === 0) {
          appData.config.modeAplikasi = 'REAL';
          await sendToGasBackend({
            action: 'saveAppState',
            tabs: {
              APP_CONFIG: appData.config,
              APP_USERS: appData.users,
              APP_WILAYAH: appData.wilayah,
              APP_STRUKTUR: appData.strukturDesa,
              APP_TEMPLATE_SURAT: appData.templateSurat
            }
          }, true);
        } else {
          const prevPengumumanDesa = Array.isArray(appData?.config?.pengumumanDesa) ? appData.config.pengumumanDesa : [];
          const cloudPengumumanDesa = Array.isArray(d.config.pengumumanDesa) ? d.config.pengumumanDesa : null;

          appData.config = {
            ...getDefaultConfig(),
            ...appData.config,
            ...d.config,
            modeAplikasi: 'REAL',
            // Pengaman: jangan sampai pengumuman lokal hilang jika balikan cloud sementara kosong
            pengumumanDesa: (cloudPengumumanDesa && cloudPengumumanDesa.length > 0)
              ? cloudPengumumanDesa
              : prevPengumumanDesa,
            loginTheme: {
              ...getDefaultConfig().loginTheme,
              ...(d.config.loginTheme || {})
            },
            kertasSurat: {
              ...getDefaultConfig().kertasSurat,
              ...(d.config.kertasSurat || {})
            },
            customOptions: {
              ...DEFAULT_MASTER_OPTIONS,
              ...(d.config.customOptions || {})
            }
          };
          if (Array.isArray(appData.config.kategoriLembaga) && appData.config.kategoriLembaga.length > 0) {
            appData.kategoriLembaga = [...appData.config.kategoriLembaga];
            try {
              localStorage.setItem('simdesa_kategori_lembaga_v1', JSON.stringify(appData.kategoriLembaga));
            } catch (_) {}
          }
        }

        saveLocalCache();
        updateSyncStatus('online', 'Sinkronisasi Cloud Berhasil');
        await flushOfflineQueue();

        if (showFeedback) {
          showToast(`Berhasil menarik ${appData.pendudukAktif.length} data penduduk aktif dari Google Sheets!`, 'success');
        }
        renderApp();

        // Muat indeks foto Drive di latar belakang tanpa memblokir tampilan awal
        if (typeof loadDriveIndexLazy === 'function') {
          loadDriveIndexLazy(gasUrl);
        }
        return true;
      } else {
        updateSyncStatus('offline', 'Menggunakan Cache Lokal (Cloud belum merespon)');
        if (showFeedback) {
          showToast('Tidak dapat menjangkau server GAS saat ini. Menampilkan data cache lokal.', 'warning');
        }
        renderApp();
        return false;
      }
    }

    // Lazy-load indeks foto Google Drive di latar belakang setelah data penduduk tampil
    async function loadDriveIndexLazy(gasUrlOverride) {
      if (window.__isLoadingDriveIndex) return;
      window.__isLoadingDriveIndex = true;
      try {
        const gasUrl = gasUrlOverride || (appData && appData.config && appData.config.gasWebAppUrl) || DEFAULT_GAS_WEB_APP_URL;
        const folderId = (appData && appData.config && appData.config.driveMainFolderId) || '';
        const sep = gasUrl.includes('?') ? '&' : '?';
        const url = `${gasUrl}${sep}action=getDriveIndex${folderId ? '&mainFolderId=' + encodeURIComponent(folderId) : ''}&t=${Date.now()}`;

        const r = await fetch(url);
        const res = await r.json();
        if (res && res.status === 'success' && res.photoUrlMap && typeof res.photoUrlMap === 'object') {
          const entries = Object.entries(res.photoUrlMap);
          if (entries.length > 0) {
            appData.photoUrlMap = { ...(appData.photoUrlMap || {}), ...res.photoUrlMap };
            entries.forEach(([k, v]) => {
              if (typeof registerDriveFileMapping === 'function') {
                registerDriveFileMapping(k, v);
              } else {
                const idxMapObj = (typeof driveFileIndexMap === 'object' && driveFileIndexMap) ? driveFileIndexMap : {};
                idxMapObj[k] = v;
                idxMapObj[k.toLowerCase()] = v;
                const fname = k.split('/').pop();
                if (fname) {
                  idxMapObj[fname] = v;
                  idxMapObj[fname.toLowerCase()] = v;
                }
              }
            });
            saveLocalCache();
            renderApp();
          }
        }
      } catch (err) {
        console.warn('Lazy load indeks foto Drive dilewati:', err);
      } finally {
        window.__isLoadingDriveIndex = false;
      }
    }

    // Helper: terapkan snapshot akun terbaru dari server (tanpa perlu logout jika hanya hak akses yang berubah)
    function applyCurrentUserSnapshotFromServer_(snapshot) {
      if (!currentUser || !snapshot || typeof snapshot !== 'object') return false;

      // Jika akun dihapus atau dinonaktifkan oleh admin
      if (snapshot.__deleted === true || snapshot.active === false || String(snapshot.status || '').toLowerCase() === 'nonaktif') {
        if (typeof showToast === 'function') {
          showToast('Akun Anda telah dinonaktifkan atau dihapus. Silakan login ulang.', 'error');
        }
        if (typeof handleLogout === 'function') handleLogout();
        else if (typeof logout === 'function') logout();
        return false;
      }

      // Jika password diubah di perangkat lain -> paksa logout
      const passLama = String(currentUser.password || '');
      const passBaru = String(snapshot.password || '');
      if (passLama && passBaru && passLama !== passBaru) {
        if (typeof showToast === 'function') {
          showToast('Password akun Anda telah diubah di perangkat lain. Silakan login ulang.', 'warning');
        }
        if (typeof handleLogout === 'function') handleLogout();
        else if (typeof logout === 'function') logout();
        return false;
      }

      // Normalisasi array allowedMenus agar perbandingan akurat
      const normMenus = (val) => Array.isArray(val)
        ? val
        : (typeof val === 'string' && val.trim() ? val.split(',').map(s => s.trim()).filter(Boolean) : []);

      const nextUser = {
        ...currentUser,
        ...snapshot,
        allowedMenus: normMenus(snapshot.allowedMenus !== undefined ? snapshot.allowedMenus : currentUser.allowedMenus),
        canVerifyPenduduk: snapshot.canVerifyPenduduk === true || String(snapshot.canVerifyPenduduk).toLowerCase() === 'true',
        canManagePengumuman: snapshot.canManagePengumuman === true || String(snapshot.canManagePengumuman).toLowerCase() === 'true',
        canManageStruktur: snapshot.canManageStruktur === true || String(snapshot.canManageStruktur).toLowerCase() === 'true',
        canExportLaporan: snapshot.canExportLaporan === true || String(snapshot.canExportLaporan).toLowerCase() === 'true',
        canExportImportPenduduk: snapshot.canExportImportPenduduk === true || String(snapshot.canExportImportPenduduk).toLowerCase() === 'true',
        canEditPendudukMaster: snapshot.canEditPendudukMaster === true || String(snapshot.canEditPendudukMaster).toLowerCase() === 'true',
        canPisahKkMaster: snapshot.canPisahKkMaster === true || String(snapshot.canPisahKkMaster).toLowerCase() === 'true',
        canAjukanPengantar: snapshot.canAjukanPengantar === true || String(snapshot.canAjukanPengantar).toLowerCase() === 'true',
        canKirimInfoRtRw: snapshot.canKirimInfoRtRw === true || String(snapshot.canKirimInfoRtRw).toLowerCase() === 'true',
        canDeletePersuratan: snapshot.canDeletePersuratan === true || String(snapshot.canDeletePersuratan).toLowerCase() === 'true',
        canExportPersuratan: snapshot.canExportPersuratan === true || String(snapshot.canExportPersuratan).toLowerCase() === 'true'
      };

      const changed = JSON.stringify({
        role: currentUser.role,
        allowedMenus: currentUser.allowedMenus,
        pbbPermissions: currentUser.pbbPermissions,
        pbbScope: currentUser.pbbScope,
        scopeType: currentUser.scopeType,
        scopeValues: currentUser.scopeValues,
        canVerifyPenduduk: currentUser.canVerifyPenduduk,
        canManagePengumuman: currentUser.canManagePengumuman,
        canManageStruktur: currentUser.canManageStruktur,
        canExportLaporan: currentUser.canExportLaporan,
        canExportImportPenduduk: currentUser.canExportImportPenduduk,
        canEditPendudukMaster: currentUser.canEditPendudukMaster,
        canPisahKkMaster: currentUser.canPisahKkMaster,
        canDeletePersuratan: currentUser.canDeletePersuratan,
        canExportPersuratan: currentUser.canExportPersuratan
      }) !== JSON.stringify({
        role: nextUser.role,
        allowedMenus: nextUser.allowedMenus,
        pbbPermissions: nextUser.pbbPermissions,
        pbbScope: nextUser.pbbScope,
        scopeType: nextUser.scopeType,
        scopeValues: nextUser.scopeValues,
        canVerifyPenduduk: nextUser.canVerifyPenduduk,
        canManagePengumuman: nextUser.canManagePengumuman,
        canManageStruktur: nextUser.canManageStruktur,
        canExportLaporan: nextUser.canExportLaporan,
        canExportImportPenduduk: nextUser.canExportImportPenduduk,
        canEditPendudukMaster: nextUser.canEditPendudukMaster,
        canPisahKkMaster: nextUser.canPisahKkMaster,
        canDeletePersuratan: nextUser.canDeletePersuratan,
        canExportPersuratan: nextUser.canExportPersuratan
      });

      if (changed) {
        currentUser = nextUser;
        try { localStorage.setItem('simdesa_current_user', JSON.stringify(currentUser)); } catch (_) {}
        // Jika tab yang sedang dibuka baru saja dicabut aksesnya, alihkan ke beranda
        if (currentUser.role !== 'admin_lengkap' && typeof activeTab !== 'undefined' && activeTab !== 'beranda') {
          if (!currentUser.allowedMenus.includes(activeTab)) {
            activeTab = 'beranda';
          }
        }
        if (typeof showToast === 'function') {
          showToast('Hak akses akun Anda telah diperbarui oleh Admin.', 'info');
        }
      }
      return changed;
    }

    // Tahap 1: Muat hanya APP_CONFIG dan APP_USERS saat pertama kali web dibuka (sebelum login)
    async function loadBootstrapAuth(showFeedback = false) {
      if (appData?.config?.modeAplikasi === 'DEMO') return false;
      const gasUrl = appData?.config?.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL;
      if (!gasUrl) return false;

      updateSyncStatus('syncing', 'Memuat konfigurasi & akun...');
      try {
        const sep = gasUrl.includes('?') ? '&' : '?';
        const r = await fetch(`${gasUrl}${sep}action=getBootstrapAuth&t=${Date.now()}`);
        const res = await r.json();
        if (res && res.status === 'success' && res.data) {
          const d = res.data;
          if (d.config && typeof d.config === 'object') {
            appData.config = {
              ...getDefaultConfig(),
              ...appData.config,
              ...d.config,
              modeAplikasi: 'REAL'
            };
          }
          if (Array.isArray(d.users) && d.users.length > 0) {
            appData.users = d.users;
          }
          saveLocalCache();
          updateSyncStatus('online', 'Siap login');
          if (typeof renderApp === 'function') renderApp();
          return true;
        }
      } catch (err) {
        console.warn('Lazy load indeks foto Drive dilewati:', err);
      } finally {
        window.__isLoadingDriveIndex = false;
      }
    }

    // Helper: terapkan snapshot akun terbaru dari server (tanpa perlu logout jika hanya hak akses yang berubah)
    function applyCurrentUserSnapshotFromServer_(snapshot) {
      if (!currentUser || !snapshot || typeof snapshot !== 'object') return false;

      // Jika akun dihapus atau dinonaktifkan oleh admin
      if (snapshot.__deleted === true || snapshot.active === false || String(snapshot.status || '').toLowerCase() === 'nonaktif') {
        if (typeof showToast === 'function') {
          showToast('Akun Anda telah dinonaktifkan atau dihapus. Silakan login ulang.', 'error');
        }
        if (typeof handleLogout === 'function') handleLogout();
        else if (typeof logout === 'function') logout();
        return false;
      }

      // Jika password diubah di perangkat lain -> paksa logout
      const passLama = String(currentUser.password || '');
      const passBaru = String(snapshot.password || '');
      if (passLama && passBaru && passLama !== passBaru) {
        if (typeof showToast === 'function') {
          showToast('Password akun Anda telah diubah di perangkat lain. Silakan login ulang.', 'warning');
        }
        if (typeof handleLogout === 'function') handleLogout();
        else if (typeof logout === 'function') logout();
        return false;
      }

      // Normalisasi array allowedMenus agar perbandingan akurat
      const normMenus = (val) => Array.isArray(val)
        ? val
        : (typeof val === 'string' && val.trim() ? val.split(',').map(s => s.trim()).filter(Boolean) : []);

      const nextUser = {
        ...currentUser,
        ...snapshot,
        allowedMenus: normMenus(snapshot.allowedMenus !== undefined ? snapshot.allowedMenus : currentUser.allowedMenus),
        canVerifyPenduduk: snapshot.canVerifyPenduduk === true || String(snapshot.canVerifyPenduduk).toLowerCase() === 'true',
        canManagePengumuman: snapshot.canManagePengumuman === true || String(snapshot.canManagePengumuman).toLowerCase() === 'true',
        canManageStruktur: snapshot.canManageStruktur === true || String(snapshot.canManageStruktur).toLowerCase() === 'true',
        canExportLaporan: snapshot.canExportLaporan === true || String(snapshot.canExportLaporan).toLowerCase() === 'true',
        canExportImportPenduduk: snapshot.canExportImportPenduduk === true || String(snapshot.canExportImportPenduduk).toLowerCase() === 'true',
        canEditPendudukMaster: snapshot.canEditPendudukMaster === true || String(snapshot.canEditPendudukMaster).toLowerCase() === 'true',
        canPisahKkMaster: snapshot.canPisahKkMaster === true || String(snapshot.canPisahKkMaster).toLowerCase() === 'true',
        canAjukanPengantar: snapshot.canAjukanPengantar === true || String(snapshot.canAjukanPengantar).toLowerCase() === 'true',
        canKirimInfoRtRw: snapshot.canKirimInfoRtRw === true || String(snapshot.canKirimInfoRtRw).toLowerCase() === 'true',
        canDeletePersuratan: snapshot.canDeletePersuratan === true || String(snapshot.canDeletePersuratan).toLowerCase() === 'true',
        canExportPersuratan: snapshot.canExportPersuratan === true || String(snapshot.canExportPersuratan).toLowerCase() === 'true'
      };

      const changed = JSON.stringify({
        role: currentUser.role,
        allowedMenus: currentUser.allowedMenus,
        pbbPermissions: currentUser.pbbPermissions,
        pbbScope: currentUser.pbbScope,
        scopeType: currentUser.scopeType,
        scopeValues: currentUser.scopeValues,
        canVerifyPenduduk: currentUser.canVerifyPenduduk,
        canManagePengumuman: currentUser.canManagePengumuman,
        canManageStruktur: currentUser.canManageStruktur,
        canExportLaporan: currentUser.canExportLaporan,
        canExportImportPenduduk: currentUser.canExportImportPenduduk,
        canEditPendudukMaster: currentUser.canEditPendudukMaster,
        canPisahKkMaster: currentUser.canPisahKkMaster,
        canDeletePersuratan: currentUser.canDeletePersuratan,
        canExportPersuratan: currentUser.canExportPersuratan
      }) !== JSON.stringify({
        role: nextUser.role,
        allowedMenus: nextUser.allowedMenus,
        pbbPermissions: nextUser.pbbPermissions,
        pbbScope: nextUser.pbbScope,
        scopeType: nextUser.scopeType,
        scopeValues: nextUser.scopeValues,
        canVerifyPenduduk: nextUser.canVerifyPenduduk,
        canManagePengumuman: nextUser.canManagePengumuman,
        canManageStruktur: nextUser.canManageStruktur,
        canExportLaporan: nextUser.canExportLaporan,
        canExportImportPenduduk: nextUser.canExportImportPenduduk,
        canEditPendudukMaster: nextUser.canEditPendudukMaster,
        canPisahKkMaster: nextUser.canPisahKkMaster,
        canDeletePersuratan: nextUser.canDeletePersuratan,
        canExportPersuratan: nextUser.canExportPersuratan
      });

      if (changed) {
        currentUser = nextUser;
        try { localStorage.setItem('simdesa_current_user', JSON.stringify(currentUser)); } catch (_) {}
        // Jika tab yang sedang dibuka baru saja dicabut aksesnya, alihkan ke beranda
        if (currentUser.role !== 'admin_lengkap' && typeof activeTab !== 'undefined' && activeTab !== 'beranda') {
          if (!currentUser.allowedMenus.includes(activeTab)) {
            activeTab = 'beranda';
          }
        }
        if (typeof showToast === 'function') {
          showToast('Hak akses akun Anda telah diperbarui oleh Admin.', 'info');
        }
      }
      return changed;
    }

    // Tahap 1: Muat hanya APP_CONFIG dan APP_USERS saat pertama kali web dibuka (sebelum login)
    async function loadBootstrapAuth(showFeedback = false) {
      if (appData?.config?.modeAplikasi === 'DEMO') return false;
      const gasUrl = appData?.config?.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL;
      if (!gasUrl) return false;

      updateSyncStatus('syncing', 'Memuat konfigurasi & akun...');
      try {
        const sep = gasUrl.includes('?') ? '&' : '?';
        const r = await fetch(`${gasUrl}${sep}action=getBootstrapAuth&t=${Date.now()}`);
        const res = await r.json();
        if (res && res.status === 'success' && res.data) {
          const d = res.data;
          if (d.config && typeof d.config === 'object') {
            appData.config = {
              ...getDefaultConfig(),
              ...appData.config,
              ...d.config,
              modeAplikasi: 'REAL'
            };
          }
          if (Array.isArray(d.users) && d.users.length > 0) {
            appData.users = d.users;
          }
          saveLocalCache();
          updateSyncStatus('online', 'Siap login');
          if (typeof renderApp === 'function') renderApp();
          return true;
        }
      } catch (err) {
        console.warn('Bootstrap auth gagal, gunakan cache lokal:', err);
      }
      updateSyncStatus('offline', 'Menggunakan cache lokal');
      return false;
    }

    // Tahap 2: Setelah login, muat data HANYA sesuai hak akses akun (allowedMenus)
    async function loadDataByUserRole(user = currentUser) {
      if (!user || appData?.config?.modeAplikasi === 'DEMO') return;
      const isAdmin = user.role === 'admin_lengkap';
      const menus = Array.isArray(user.allowedMenus) ? user.allowedMenus : [];

      const butuhPenduduk = isAdmin || menus.some(m =>
        ['master_penduduk', 'input_penduduk', 'laporan_penduduk', 'verifikasi_penduduk', 'mutasi_penduduk'].includes(m)
      );
      const butuhPbb = isAdmin || menus.includes('pbb_desa');

      // Selalu jalankan quick sync ringan (termasuk cek snapshot hak akses akun)
      await quickSyncFromGasBackend(false);

      // Muat modul sesuai hak akses
      if (butuhPenduduk) {
        if (!Array.isArray(appData.pendudukAktif) || appData.pendudukAktif.length === 0) {
          // Cache kosong (perangkat baru): tarik langsung
          await loadFromGasBackend(false);
        } else {
          // Cache sudah ada (perangkat lama): tetap tampil cepat dari cache,
          // lalu segarkan data penduduk penuh di belakang layar agar selalu sama dengan Google Sheets
          setTimeout(() => {
            if (!document.hidden && typeof syncStatus !== 'undefined' && syncStatus.state !== 'syncing') {
              loadFromGasBackend(false);
            }
          }, 1500);
        }
      }
      if (butuhPbb && typeof pbbFetchCloud === 'function') {
        pbbFetchCloud().catch(() => {});
      }
    }

    async function quickSyncFromGasBackend(showFeedback = false) {
      if (appData?.config?.modeAplikasi === 'DEMO') return false;
      const gasUrl = appData?.config?.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL;
      if (!gasUrl) return false;

      if (typeof syncStatus !== 'undefined' && syncStatus.state === 'syncing') {
        return false;
      }

      if (typeof updateSyncStatus === 'function') {
        updateSyncStatus('syncing', 'Sinkronisasi cepat data operasional...');
      }

      const applyQuickPayload = (resObj) => {
        const d = resObj && resObj.data ? resObj.data : null;
        if (!d || typeof d !== 'object') return false;

        // Sinkronisasi langsung hak akses / deteksi ganti password akun aktif
        if (d.currentUserSnapshot) {
          applyCurrentUserSnapshotFromServer_(d.currentUserSnapshot);
        }

        if (Array.isArray(d.strukturDesa) && d.strukturDesa.length > 0) {
          appData.strukturDesa = d.strukturDesa;
        }
        if (d.config && Array.isArray(d.config.kategoriLembaga) && d.config.kategoriLembaga.length > 0) {
          if (!appData.config) appData.config = {};
          appData.config.kategoriLembaga = [...d.config.kategoriLembaga];
          appData.kategoriLembaga = [...d.config.kategoriLembaga];
          try {
            localStorage.setItem('simdesa_kategori_lembaga_v1', JSON.stringify(appData.kategoriLembaga));
          } catch (_) {}
        }
        if (Array.isArray(d.permohonanSurat)) appData.permohonanSurat = d.permohonanSurat;
        if (Array.isArray(d.permohonanKeRtRw)) appData.permohonanKeRtRw = d.permohonanKeRtRw;
        if (Array.isArray(d.antreanVerifikasiPenduduk)) appData.antreanVerifikasiPenduduk = d.antreanVerifikasiPenduduk;
        if (Array.isArray(d.arsipSurat)) appData.arsipSurat = d.arsipSurat;

        if (typeof saveLocalCache === 'function') saveLocalCache();
        if (typeof renderApp === 'function') renderApp();
        return true;
      };

      const unameParam = (currentUser && currentUser.username)
        ? `&username=${encodeURIComponent(currentUser.username)}`
        : '';

      try {
        const sep = gasUrl.includes('?') ? '&' : '?';
        const r = await fetch(`${gasUrl}${sep}action=getQuickSync${unameParam}&t=${Date.now()}`);
        const res = await r.json();
        if (res && res.status === 'success' && applyQuickPayload(res)) {
          if (typeof updateSyncStatus === 'function') {
            updateSyncStatus('online', 'Sinkronisasi cepat selesai');
          }
          if (showFeedback && typeof showToast === 'function') {
            showToast('Data operasional berhasil disinkronkan.', 'success');
          }
          return true;
        }
      } catch (e) {
        // Fallback JSONP bila fetch terblokir (misal dibuka via file://)
      }

      return await new Promise((resolve) => {
        const cbName = '__cbQuickSync_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
        const scriptEl = document.createElement('script');
        const cleanup = () => {
          try { delete window[cbName]; } catch (_) {}
          if (scriptEl && scriptEl.parentNode) scriptEl.parentNode.removeChild(scriptEl);
        };

        const timer = setTimeout(() => {
          cleanup();
          if (typeof updateSyncStatus === 'function') {
            updateSyncStatus('idle', 'Sinkronisasi cepat timeout');
          }
          resolve(false);
        }, 12000);

        window[cbName] = function (data) {
          clearTimeout(timer);
          cleanup();
          const ok = Boolean(data && data.status === 'success' && applyQuickPayload(data));
          if (typeof updateSyncStatus === 'function') {
            updateSyncStatus(
              ok ? 'online' : 'offline',
              ok ? 'Sinkronisasi cepat selesai' : 'Sinkronisasi cepat gagal'
            );
          }
          resolve(ok);
        };

        scriptEl.onerror = function () {
          clearTimeout(timer);
          cleanup();
          if (typeof updateSyncStatus === 'function') {
            updateSyncStatus('idle', 'Sinkronisasi cepat gagal');
          }
          resolve(false);
        };

        const sep = gasUrl.includes('?') ? '&' : '?';
        scriptEl.src = `${gasUrl}${sep}action=getQuickSync${unameParam}&callback=${cbName}&t=${Date.now()}`;
        document.body.appendChild(scriptEl);
      });
    }

    // Sinkronisasi tab aplikasi ke Code.gs
    async function syncAppStateTabs(tabsObj, silent = false) {
      return await sendToGasBackend({
        action: 'saveAppState',
        tabs: tabsObj
      }, silent);
    }

    // Sinkronisasi penuh penduduk aktif ke PENDATAAN 2023 (dengan proteksi anti-susut)
    async function fullSyncPendudukKeGas(silent = false) {
      if (!Array.isArray(appData.pendudukAktif) || appData.pendudukAktif.length === 0) {
        console.warn('Proteksi Anti-Susut Code.gs: fullSync dibatalkan karena pendudukAktif kosong.');
        saveLocalCache();
        return { status: 'aborted_empty_protection' };
      }
      // Pastikan kolom FOTO, FOTO RUMAH, dan FILE_PENDUKUNG ditulis dalam format path relatif standar
      const payloadPenduduk = appData.pendudukAktif.map((r, idx) => {
        const norm = normalizePendudukRow(r, idx + 1);
        const nikClean = String(norm['NIK'] || '').trim();
        const kkClean = String(norm['KK'] || '').trim();
        if (norm['FOTO']) {
          norm['FOTO'] = normalizeDriveRelativePath(norm['FOTO'], 'FOTO_INDIVIDU', nikClean);
          norm['FOTO INDIVIDU'] = norm['FOTO'];
        }
        if (norm['FOTO RUMAH']) {
          norm['FOTO RUMAH'] = normalizeDriveRelativePath(norm['FOTO RUMAH'], 'FOTO_RUMAH', kkClean);
        }
        return norm;
      });
      return await sendToGasBackend({
        action: 'fullSync',
        tabs: {
          [SHEET_DB_ACTIVE]: payloadPenduduk,
          APP_RIWAYAT_MUTASI: appData.riwayatMutasi,
          APP_VERIFIKASI_PENDUDUK: appData.antreanVerifikasiPenduduk
        }
      }, silent);
    }

    // Upload File/Foto ke Google Drive via Code.gs & kembalikan path standar untuk Spreadsheet
    async function uploadFileToDriveGas(folderType, fileName, base64Data, mimeType = 'image/jpeg') {
      const standardPath = `${folderType}/${fileName}`;
      if (appData.config.modeAplikasi === 'DEMO') {
        if (!String(mimeType).includes('pdf')) {
          registerDriveFileMapping(standardPath, base64Data);
        }
        return {
          status: 'success',
          relativePath: standardPath,
          url: base64Data
        };
      }

      const pureBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const res = await sendToGasBackend({
        action: 'uploadFile',
        folderType,
        fileName,
        base64Data: pureBase64,
        mimeType
      }, true);

      // Jangan simpan payload base64 file besar (seperti PDF) ke offlineQueue agar localStorage tidak QuotaExceeded
      if (Array.isArray(appData.offlineQueue) && appData.offlineQueue.length > 0) {
        appData.offlineQueue = appData.offlineQueue.filter(q => !(q && q.action === 'uploadFile' && q.fileName === fileName));
      }

      const finalRelPath = (res && res.relativePath && !String(res.relativePath).startsWith('http'))
        ? res.relativePath
        : standardPath;

      const previewUrl = (res && res.fileId)
        ? `https://drive.google.com/thumbnail?id=${res.fileId}&sz=w600`
        : ((res && res.url && res.url.startsWith('http')) ? resolveDriveImageUrl(res.url) : '');

      if (previewUrl) {
        registerDriveFileMapping(finalRelPath, previewUrl);
        registerDriveFileMapping(standardPath, previewUrl);
      }

      if (res && (res.relativePath || res.fileId || res.status === 'success')) {
        return {
          status: 'success',
          fileId: res.fileId || '',
          relativePath: finalRelPath,
          url: previewUrl || base64Data
        };
      }
      return {
        status: 'fallback',
        fileId: '',
        relativePath: standardPath,
        url: previewUrl
      };
    }

    // Kompresi gambar via HTML5 Canvas
    function compressImageFile(file, maxWidth = 800, quality = 0.78) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
          const img = new Image();
          img.onload = function () {
            const canvas = document.createElement('canvas');
            let w = img.width;
            let h = img.height;
            if (w > maxWidth) {
              h = Math.round((h * maxWidth) / w);
              w = maxWidth;
            }
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function renderSidebarSyncInner() {
      const isDemo = appData?.config?.modeAplikasi === 'DEMO';
      const stateNow = syncStatus?.state || 'offline';
      const totalWarga = Array.isArray(appData?.pendudukAktif) ? appData.pendudukAktif.length : 0;

      let qCount = 0;
      try {
        const q = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
        qCount = Array.isArray(q) ? q.length : 0;
      } catch (_) {}

      let statusLabel = 'Lokal / Offline';
      let statusDotClass = 'bg-rose-400';
      let statusTextClass = 'text-rose-300';
      let btnClass = 'bg-rose-600/20 hover:bg-rose-600/35 text-rose-200 border-rose-500/40';
      let iconClass = 'fa-rotate';
      let btnText = 'Sync';
      let isSyncing = false;

      if (isDemo) {
        statusLabel = 'Mode Demo Lokal';
        statusDotClass = 'bg-amber-400';
        statusTextClass = 'text-amber-300';
        btnClass = 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border-amber-400/40';
        iconClass = 'fa-rotate';
        btnText = 'Sync';
      } else if (stateNow === 'syncing') {
        statusLabel = 'Menyinkronkan...';
        statusDotClass = 'bg-sky-400 animate-ping';
        statusTextClass = 'text-sky-300';
        btnClass = 'bg-sky-600/25 text-sky-200 border-sky-400/40 cursor-wait opacity-90';
        iconClass = 'fa-rotate fa-spin';
        btnText = 'Syncing';
        isSyncing = true;
      } else if (stateNow === 'online') {
        statusLabel = syncStatus?.lastSync ? `Cloud (${syncStatus.lastSync})` : 'Cloud Terhubung';
        statusDotClass = 'bg-emerald-400';
        statusTextClass = 'text-emerald-300';
        btnClass = 'bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border-emerald-500/40';
        iconClass = 'fa-rotate';
        btnText = 'Sync';
      }

      return `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full shrink-0 ${statusDotClass}"></span>
            <span class="text-[11px] font-bold truncate ${statusTextClass}">${escapeHtml(statusLabel)}</span>
          </div>
          <button type="button"
            ${isSyncing ? 'disabled' : ''}
            onclick="if (!syncStatus || syncStatus.state !== 'syncing') { if (typeof manualSyncCurrentMenu === 'function') manualSyncCurrentMenu(); }"
            title="${isSyncing ? 'Sedang menyinkronkan...' : 'Sinkronisasi manual sesuai menu aktif'}"
            class="px-2.5 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1.5 transition shrink-0 ${btnClass}">
            <i class="fa-solid ${iconClass}"></i>
            <span>${btnText}</span>
          </button>
        </div>
        <div class="text-[11px] text-slate-400 mt-1 truncate">
          ${escapeHtml(syncStatus?.message || 'Siap')} • <strong>${totalWarga}</strong> Jiwa${qCount > 0 ? ` • <span class="text-rose-300">${qCount} antrean</span>` : ''}
        </div>
      `;
    }

    // Sinkronisasi Manual Cerdas (Sama untuk tombol Header & Sidebar)
    async function manualSyncCurrentMenu() {
      if (appData?.config?.modeAplikasi === 'DEMO') {
        if (typeof showToast === 'function') showToast('Mode Demo aktif (data tersimpan lokal).', 'info');
        return false;
      }
      if (typeof syncStatus !== 'undefined' && syncStatus.state === 'syncing') {
        return false;
      }

      const tab = typeof activeTab !== 'undefined' ? activeTab : 'beranda';

      // 1. Di Beranda -> tarik semua data sesuai hak akses & wilayah akun
      if (tab === 'beranda') {
        if (typeof loadDataByUserRole === 'function') {
          return await loadDataByUserRole(currentUser, true);
        }
        return await loadFromGasBackend(true);
      }

      // 2. Di PBB Desa -> tarik data PBB saja
      if (tab === 'pbb_desa') {
        if (typeof pbbQuickSyncIfNeeded === 'function') {
          updateSyncStatus('syncing', 'Menyinkronkan data PBB...');
          const ok = await pbbQuickSyncIfNeeded(true);
          updateSyncStatus(ok ? 'online' : 'offline', ok ? 'Data PBB tersinkron' : 'Gagal sinkron PBB');
          if (typeof showToast === 'function') {
            showToast(ok ? 'Data PBB berhasil disinkronkan!' : 'Gagal menyinkronkan data PBB.', ok ? 'success' : 'warning');
          }
          return ok;
        }
      }

      // 3. Di Master Penduduk / Input Penduduk -> tarik data penduduk sesuai wilayah akun
      if (tab === 'master_penduduk' || tab === 'input_penduduk') {
        return await loadFromGasBackend(true);
      }

      // 4. Di Persuratan / Register Arsip -> tarik tab surat yang sedang aktif
      if (tab === 'persuratan' && typeof syncArsipPersuratanDariSheet === 'function') {
        return await syncArsipPersuratanDariSheet(true);
      }
      if (tab === 'register_arsip' && typeof syncActiveRegisterFromSheet === 'function') {
        return await syncActiveRegisterFromSheet(true);
      }

      // 4b. Di Layanan Posyandu -> tarik data Posyandu saja sesuai allowedPosyandu akun
      if (tab === 'posyandu' && typeof loadPosyanduData === 'function') {
        return await loadPosyanduData(true);
      }
      
      // 4c. Di Aset Desa -> tarik 3 tab Aset Desa saja
      if (tab === 'aset_desa' && typeof loadAsetData === 'function') {
        return await loadAsetData(true);
      }

      // 5. Menu lainnya (Permohonan RT/RW, Verifikasi, Struktur, dll.) -> Quick Sync ringan + cek hak akses terbaru
      return await quickSyncFromGasBackend(true);
    }

    async function loadPosyanduData(showFeedback = false) {
      const baseUrl = (typeof getGasEndpointUrl === 'function' && getGasEndpointUrl())
        || (typeof appData !== 'undefined' && appData?.config?.gasWebAppUrl)
        || (typeof GAS_WEBAPP_URL !== 'undefined' ? GAS_WEBAPP_URL : '');

      if (!baseUrl) {
        if (showFeedback && typeof showToast === 'function') {
          showToast('URL Web App GAS belum dikonfigurasi.', 'warning');
        }
        return false;
      }

      if (showFeedback && typeof updateSyncStatus === 'function') {
        updateSyncStatus('syncing', 'Menyinkronkan data Posyandu...');
      }
      try {
        const uname = encodeURIComponent(String(currentUser?.username || '').trim());
        const sep = baseUrl.includes('?') ? '&' : '?';
        const url = `${baseUrl}${sep}action=posyandu_get_all&username=${uname}&_t=${Date.now()}`;
        const resp = await fetch(url);
        const text = await resp.text();
        let json = null;
        try {
          json = JSON.parse(text);
        } catch (parseErr) {
          console.warn('Respons Posyandu bukan JSON:', text.slice(0, 200));
        }

        if (json && json.status === 'success' && json.data) {
          if (typeof appData !== 'undefined') {
            appData.posyandu = json.data;
          }
          if (typeof saveLocalCache === 'function') saveLocalCache();
          if (typeof renderApp === 'function') renderApp();
          if (showFeedback) {
            if (typeof updateSyncStatus === 'function') updateSyncStatus('online', 'Data Posyandu tersinkron');
            if (typeof showToast === 'function') showToast('Data Layanan Posyandu berhasil disinkronkan!', 'success');
          }
          return true;
        }
        if (showFeedback && typeof showToast === 'function') {
          showToast((json && json.message) || 'Gagal membaca data Posyandu dari server.', 'warning');
        }
      } catch (err) {
        console.error('Gagal memuat data Posyandu:', err);
        if (showFeedback) {
          if (typeof updateSyncStatus === 'function') updateSyncStatus('offline', 'Gagal sinkron Posyandu');
          if (typeof showToast === 'function') showToast('Gagal menyinkronkan data Posyandu: ' + (err.message || err), 'warning');
        }
      }
      return false;
    }
    window.loadPosyanduData = loadPosyanduData;

    async function loadAsetData(showFeedback = false) {
      const baseUrl = (typeof getGasEndpointUrl === 'function' && getGasEndpointUrl())
        || (typeof appData !== 'undefined' && appData?.config?.gasWebAppUrl)
        || (typeof GAS_WEBAPP_URL !== 'undefined' ? GAS_WEBAPP_URL : '');
      if (!baseUrl) return false;

      if (showFeedback && typeof updateSyncStatus === 'function') {
        updateSyncStatus('syncing', 'Menyinkronkan data Aset Desa...');
      }
      try {
        const sep = baseUrl.includes('?') ? '&' : '?';
        const url = `${baseUrl}${sep}action=aset_get_all&_t=${Date.now()}`;
        const resp = await fetch(url);
        const text = await resp.text();
        let json = null;
        try {
          json = JSON.parse(text);
        } catch (parseErr) {
          console.warn('Respons Aset Desa bukan JSON:', text.slice(0, 200));
        }

        if (json && json.status === 'success' && json.data) {
          if (typeof appData !== 'undefined') appData.aset = json.data;
          if (typeof saveLocalCache === 'function') saveLocalCache();
          if (typeof renderApp === 'function') renderApp();
          if (showFeedback) {
            if (typeof updateSyncStatus === 'function') updateSyncStatus('online', 'Data Aset Desa tersinkron');
            if (typeof showToast === 'function') showToast('Data Aset Desa berhasil disinkronkan!', 'success');
          }
          return true;
        }
      } catch (err) {
        console.error('Gagal memuat data Aset Desa:', err);
        if (showFeedback) {
          if (typeof updateSyncStatus === 'function') updateSyncStatus('offline', 'Gagal sinkron Aset Desa');
          if (typeof showToast === 'function') showToast('Gagal sinkron Aset Desa: ' + (err.message || err), 'warning');
        }
      }
      return false;
    }
    window.loadAsetData = loadAsetData;

    function renderHeaderSyncBtnInner() {
      const isDemo = appData?.config?.modeAplikasi === 'DEMO';
      const stateNow = syncStatus?.state || 'offline';
      const isSyncing = !isDemo && stateNow === 'syncing';

      let iconClass = 'fa-rotate text-sm';
      let titleText = 'Sinkronisasi manual sekarang';

      if (isSyncing) {
        iconClass = 'fa-rotate text-sm fa-spin';
        titleText = 'Sedang menyinkronkan...';
      } else if (isDemo) {
        titleText = 'Mode Demo Lokal (tidak mengirim ke Cloud)';
      } else if (stateNow === 'online') {
        titleText = syncStatus?.lastSync
          ? `Cloud Terhubung (${syncStatus.lastSync}) • Klik untuk sinkronkan ulang`
          : 'Cloud Terhubung • Klik untuk sinkronkan ulang';
      } else {
        titleText = 'Cache Lokal / Offline • Klik untuk mencoba sinkronisasi';
      }

      return `<i class="fa-solid ${iconClass}" title="${escapeHtml(titleText)}"></i>`;
    }

    // =========================================================================
    // 5. INTEGRASI CLOUD & CACHE MODUL PBB (PBB_AKTIF & PBB_RIWAYAT)
    // =========================================================================
    window.pbbState = window.pbbState || {
      tahun: (appData && appData.config && appData.config.pbbTahunAktif) || String(new Date().getFullYear()),
      tahunList: [],
      objek: [],
      lastSync: null
    };

    async function pbbFetchCloud(tahun = '') {
      const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || DEFAULT_GAS_WEB_APP_URL;
      const th = String(tahun || window.pbbState.tahun || '').trim();
      const sep = gasUrl.includes('?') ? '&' : '?';
      const url = `${gasUrl}${sep}action=pbb_get${th ? '&tahun=' + encodeURIComponent(th) : ''}&t=${Date.now()}`;

      const r = await fetch(url, { method: 'GET' });
      const json = await r.json();
      if (!json || json.status !== 'success') {
        throw new Error((json && json.message) || 'Gagal memuat data PBB dari Cloud.');
      }

    window.pbbState = {
        tahun: th || (json.tahun && json.tahun !== 'ALL' ? json.tahun : String(new Date().getFullYear())),
        tahunList: Array.isArray(json.tahun_list) ? json.tahun_list : [],
        objek: Array.isArray(json.objek) ? json.objek : [],
        signature: json.signature || '',
        lastSync: new Date().toISOString()
      };
      try {
        localStorage.setItem('SIMDESA_PBB_CACHE_' + (th || 'AKTIF'), JSON.stringify(window.pbbState));
      } catch (e) {}
      return window.pbbState;
    }

    async function pbbQuickSyncIfNeeded(force = false) {
      if (window.__pbbAutoSyncing) return false;
      if (appData?.config?.modeAplikasi === 'DEMO') return false;
      const st = window.pbbState || {};
      const lastMs = st.lastSync ? new Date(st.lastSync).getTime() : 0;
      const tenMin = 10 * 60 * 1000;
      if (!force && lastMs && (Date.now() - lastMs) < tenMin && Array.isArray(st.objek) && st.objek.length > 0) {
        return false;
      }
      window.__pbbAutoSyncing = true;
      try {
        const prevSig = st.signature || '';
        const nextSt = await pbbFetchCloud(st.tahun || '');
        if (force || nextSt.signature !== prevSig) {
          if (typeof activeTab !== 'undefined' && activeTab === 'pbb_desa' && typeof renderApp === 'function') {
            renderApp();
          }
        }
        return true;
      } catch (err) {
        console.warn('Quick sync PBB dilewati:', err);
        return false;
      } finally {
        window.__pbbAutoSyncing = false;
      }
    }

    async function pbbFetchRiwayat(nop) {
      const cleanNop = String(nop || '').replace(/^'/, '').trim();
      if (!cleanNop) return [];
      const gasUrl = (appData && appData.config && appData.config.gasWebAppUrl) || DEFAULT_GAS_WEB_APP_URL;
      const sep = gasUrl.includes('?') ? '&' : '?';
      const url = `${gasUrl}${sep}action=pbb_get_riwayat&nop=${encodeURIComponent(cleanNop)}&t=${Date.now()}`;

      const r = await fetch(url, { method: 'GET' });
      const json = await r.json();
      if (!json || json.status !== 'success') {
        throw new Error((json && json.message) || 'Gagal memuat riwayat NOP.');
      }
      return Array.isArray(json.riwayat) ? json.riwayat : [];
    }

    function pbbLoadCache(tahun = '') {
      const th = String(tahun || window.pbbState.tahun || 'AKTIF').trim();
      try {
        const raw = localStorage.getItem('SIMDESA_PBB_CACHE_' + th);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          window.pbbState = parsed;
          return true;
        }
      } catch (e) {}
      return false;
    }

    async function pbbPostCloud(action, payload = {}) {
      // Import tahunan berisi ribuan baris — kirim langsung tanpa masuk offlineQueue localStorage
      const allowOfflineQueue = action !== 'pbb_import_tahunan';
      const res = await sendToGasBackend({ action, ...payload }, allowOfflineQueue);
      if (!res || (res.status !== 'success' && res.status !== 'demo_saved')) {
        throw new Error((res && res.message) || `Gagal menjalankan ${action}.`);
      }
      return res;
    }