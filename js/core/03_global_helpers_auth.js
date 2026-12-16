    /*************************************************************************
     * 3. HELPER UTILITIES, FOTO KOMPATIBILITAS, & CACHE / OFFLINE QUEUE
     *************************************************************************/
    function showToast(message, type = 'info') {
      const container = document.getElementById('toastContainer');
      if (!container) return;
      const colors = {
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-rose-600 text-white border-rose-500',
        warning: 'bg-amber-500 text-slate-950 border-amber-400',
        info: 'bg-slate-800 text-white border-slate-700'
      };
      const icons = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        warning: 'fa-triangle-exclamation',
        info: 'fa-circle-info'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium transition-all duration-300 ${colors[type] || colors.info}`;
      el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} mt-0.5 text-base"></i><div class="flex-1 leading-snug">${escapeHtml(message)}</div>`;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-8px)';
        setTimeout(() => el.remove(), 300);
      }, 4200);
    }

    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function generateUniqueNo8() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const existingNos = new Set([
        ...(appData.pendudukAktif || []).map(r => String(r['NO'] || '').trim().toUpperCase()),
        ...(appData.pendudukPindah || []).map(r => String(r['NO'] || '').trim().toUpperCase()),
        ...(appData.pendudukMeninggal || []).map(r => String(r['NO'] || '').trim().toUpperCase())
      ]);
      let res = '';
      do {
        res = '';
        for (let i = 0; i < 8; i++) {
          res += chars.charAt(Math.floor(Math.random() * chars.length));
        }
      } while (existingNos.has(res));
      return res;
    }

    function getNextNoUrut() {
      const allRows = [
        ...(appData.pendudukAktif || []),
        ...(appData.pendudukPindah || []),
        ...(appData.pendudukMeninggal || [])
      ];
      let maxUrut = 0;
      allRows.forEach(r => {
        const num = parseInt(String(r['No Urut'] || '').replace(/[^\d]/g, ''), 10);
        if (!isNaN(num) && num > maxUrut) {
          maxUrut = num;
        }
      });
      return maxUrut + 1;
    }

    function normalizeJenisKelamin(val) {
      const s = String(val || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (!s) return '';
      if (s === 'L' || s.startsWith('LAKI') || s === 'PRIA' || s === 'MALE' || s === 'LK') {
        return 'LAKI-LAKI';
      }
      if (s === 'P' || s.startsWith('PEREMPUAN') || s === 'WANITA' || s === 'FEMALE' || s === 'PR') {
        return 'PEREMPUAN';
      }
      return s;
    }

    function normalizeShdk(val) {
      const s = String(val || '').trim().toUpperCase().replace(/\s+/g, ' ');
      if (!s) return '';
      if (s === 'KK' || s === 'KEPALA KELUARGA' || s.startsWith('KEPALA')) return 'KEPALA KELUARGA';
      if (s === 'ISTRI' || s === 'ISTERI') return 'ISTRI';
      if (s === 'ANAK' || s.startsWith('ANAK')) return 'ANAK';
      if (s === 'MENANTU') return 'MENANTU';
      if (s === 'CUCU') return 'CUCU';
      if (s === 'ORANG TUA' || s === 'ORANGTUA') return 'ORANG TUA';
      if (s === 'MERTUA') return 'MERTUA';
      if (s.startsWith('FAMILI') || s.startsWith('FAMILY')) return 'FAMILI LAIN';
      return s;
    }

    function parseFlexibleDate(tglStr) {
      if (!tglStr) return null;
      if (tglStr instanceof Date && !isNaN(tglStr.getTime())) return tglStr;

      const s = String(tglStr).trim();
      if (!s) return null;

      // Cek serial number tanggal Excel/Google Sheets (misal: 32874)
      if (/^\d{4,6}$/.test(s)) {
        const serial = parseInt(s, 10);
        if (serial > 1000 && serial < 100000) {
          const utcDays = Math.floor(serial - 25569);
          const d = new Date(utcDays * 86400 * 1000);
          if (!isNaN(d.getTime())) return d;
        }
      }

      // Format YYYY-MM-DD atau YYYY/MM/DD (ambil 10 karakter pertama jika ISO datetime)
      const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      if (isoMatch) {
        const y = parseInt(isoMatch[1], 10);
        const m = parseInt(isoMatch[2], 10) - 1;
        const d = parseInt(isoMatch[3], 10);
        const dt = new Date(y, m, d);
        if (!isNaN(dt.getTime())) return dt;
      }

      // Format Indonesia DD-MM-YYYY atau DD/MM/YYYY
      const idMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
      if (idMatch) {
        const d = parseInt(idMatch[1], 10);
        const m = parseInt(idMatch[2], 10) - 1;
        const y = parseInt(idMatch[3], 10);
        const dt = new Date(y, m, d);
        if (!isNaN(dt.getTime())) return dt;
      }

      // Format nama bulan Indonesia/Inggris (misal: 12 Mei 1990 / 12-May-1990)
      const bulanMap = {
        januari: 0, jan: 0, februari: 1, feb: 1, maret: 2, mar: 2,
        april: 3, apr: 3, mei: 4, may: 4, juni: 5, jun: 5,
        juli: 6, jul: 6, agustus: 7, agu: 7, agt: 7, aug: 7,
        september: 8, sep: 8, oktober: 9, okt: 9, oct: 9,
        november: 10, nov: 10, desember: 11, des: 11, dec: 11
      };
      const textMatch = s.toLowerCase().match(/^(\d{1,2})[\s-]+([a-z]+)[\s-]+(\d{4})/);
      if (textMatch && bulanMap[textMatch[2]] !== undefined) {
        const d = parseInt(textMatch[1], 10);
        const m = bulanMap[textMatch[2]];
        const y = parseInt(textMatch[3], 10);
        const dt = new Date(y, m, d);
        if (!isNaN(dt.getTime())) return dt;
      }

      const fallback = new Date(s);
      return isNaN(fallback.getTime()) ? null : fallback;
    }

    function toIsoDateInput(tglStr) {
      const dt = parseFlexibleDate(tglStr);
      if (!dt) return String(tglStr || '').slice(0, 10);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function calculateAge(tglLahir) {
      if (!tglLahir) return null;
      const d = parseFlexibleDate(tglLahir);
      if (!d) return null;
      const now = new Date();
      let age = now.getFullYear() - d.getFullYear();
      const m = now.getMonth() - d.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < d.getDate())) {
        age--;
      }
      return Math.max(0, age);
    }

    function getEffectiveUmur(row) {
      if (!row) return 0;
      const fromTgl = calculateAge(row['TANGGAL LAHIR']);
      if (fromTgl !== null && !isNaN(fromTgl)) return fromTgl;
      const rawUmur = parseInt(String(row['Umur'] || '').replace(/[^\d]/g, ''), 10);
      return !isNaN(rawUmur) ? rawUmur : 0;
    }

    function formatTanggalIndo(isoDate) {
      if (!isoDate) return '-';
      const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const dt = parseFlexibleDate(isoDate);
      if (!dt) return String(isoDate);
      return `${dt.getDate()} ${bulan[dt.getMonth()]} ${dt.getFullYear()}`;
    }

    // Pemformatan angka ribuan (separator titik Indonesia) untuk tampilan & input
    function formatDigitSeparator(val) {
      if (val === null || val === undefined) return '';
      const raw = String(val).replace(/[^\d]/g, '');
      if (!raw) return '';
      return raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function unformatDigitSeparator(val) {
      if (val === null || val === undefined) return '';
      return String(val).replace(/[^\d]/g, '');
    }

    function handleNumericInputMask(el) {
      if (!el) return;
      el.value = formatDigitSeparator(el.value);
    }

    /*************************************************************************
     * 6. CAKUPAN WILAYAH USER (SCOPE FILTERING & SUMMARY)
     *************************************************************************/
    function formatUserScopeSummary(user) {
      if (!user) return '-';
      if (user.role === 'admin_lengkap' || user.scopeType === 'ALL' || (user.scopeValues && user.scopeValues.includes('ALL'))) {
        return `Seluruh Wilayah Desa ${appData.config.namaDesa} (Semua Dusun & RT/RW)`;
      }
      const vals = user.scopeValues || [];
      if (!vals.length) return 'Belum ada wilayah ditetapkan';
      const prefixLabel = user.scopeType === 'RW' ? ' RW ' : (user.scopeType === 'RTRW' ? ' RT/RW ' : ' ');
      return `${user.scopeType}: ${vals.map(v => v.replace('|', prefixLabel)).join(', ')}`;
    }

    function filterByUserScope(list, user = currentUser) {
      if (!Array.isArray(list)) return [];
      if (!user || user.role === 'admin_lengkap' || user.scopeType === 'ALL' || (user.scopeValues && user.scopeValues.includes('ALL'))) {
        return list;
      }
      const vals = user.scopeValues || [];
      if (!vals.length) return [];

      const normKode = (s) => {
        const clean = String(s || '').toUpperCase().trim();
        return /^\d+$/.test(clean) ? clean.padStart(3, '0') : clean;
      };

      return list.filter(item => {
        const dusun = String(item['DUSUN'] || item.dusun || '').toUpperCase().trim();
        const rtrw = String(item['RT/RW'] || item.rtrw || '').toUpperCase().trim();
        const rwRaw = rtrw.includes('/') ? rtrw.split('/')[1].trim() : String(item['RW'] || item.rw || '').trim();
        const rw = normKode(rwRaw);

        if (user.scopeType === 'DUSUN') {
          return vals.some(v => v.toUpperCase().trim() === dusun);
        }
        if (user.scopeType === 'RW') {
          return vals.some(v => {
            const [vd, vrw] = v.toUpperCase().split('|');
            return vd.trim() === dusun && normKode(vrw) === rw;
          });
        }
        if (user.scopeType === 'RTRW') {
          return vals.some(v => {
            const [vd, vrt] = v.toUpperCase().split('|');
            return vd.trim() === dusun && vrt.trim() === rtrw;
          });
        }
        return false;
      });
    }

    function canUserVerifyPenduduk(user = currentUser) {
      if (!user) return false;
      return user.role === 'admin_lengkap' || user.canVerifyPenduduk === true;
    }

    function canUserManagePengumuman(user = currentUser) {
      if (!user) return false;
      return user.role === 'admin_lengkap' || user.canManagePengumuman === true;
    }

    function canUserManageStruktur(user = currentUser) {
      if (!user) return false;
      return user.role === 'admin_lengkap' || user.canManageStruktur === true;
    }
    
    const DEFAULT_KATEGORI_LEMBAGA = [
      'Kepala Desa',
      'Perangkat Desa',
      'BPD',
      'PKK',
      'RT/RW',
      'LPMD',
      'Bidan Desa',
      'Babinsa/Bhabinkamtibmas',
      'Karang Taruna',
      'BUMDes'
    ];


    function canUserAksesInput55Kolom() {
      if (!currentUser) return false;
      if (currentUser.role === 'admin_lengkap') return true;
      const menus = Array.isArray(currentUser.allowedMenus) ? currentUser.allowedMenus : [];
      return menus.includes('input_penduduk');
    }


    function canUserHapusPermohonan() {
      if (typeof canUserVerifyPenduduk === 'function') {
        return !!canUserVerifyPenduduk(currentUser);
      }
      return Boolean(currentUser && (currentUser.role === 'admin_lengkap' || currentUser.canVerifyPenduduk === true));
    }

    function getRoleJenjangPermohonan() {
      const roleStr = String(
        currentUser?.role || currentUser?.jabatan || currentUser?.level || ''
      ).toLowerCase();
      if (roleStr.includes('rw') || roleStr.includes('kasun') || roleStr.includes('kepala dusun')) {
        return 'rw_kasun';
      }
      if (roleStr === 'rt' || roleStr === 'ketua_rt' || roleStr.startsWith('rt ') || roleStr.includes('ketua rt')) {
        return 'rt';
      }
      return 'pelayanan';
    }
    
    function getKategoriUnsurAkun(userObj) {
      const r = String(userObj?.role || userObj?.jabatan || userObj?.level || '').toLowerCase();
      if (r.includes('kasun') || r.includes('kepala dusun')) return 'kasun';
      if (r.includes('rw') || r === 'ketua_rw') return 'rw';
      if (r === 'ketua_rt' || r === 'rt' || r.startsWith('rt ') || r.includes('ketua rt')) return 'rt';
      return 'desa';
    }

    function getKategoriUnsurPengaju(item) {
      if (item?.pengajuRole || item?.pengajuJenjang) {
        const pr = String(item.pengajuRole || '').toLowerCase();
        if (pr.includes('kasun') || pr.includes('kepala dusun')) return 'kasun';
        if (pr.includes('rw') || pr === 'ketua_rw') return 'rw';
        if (pr === 'ketua_rt' || pr === 'rt' || pr.includes('ketua rt')) return 'rt';
        return 'desa';
      }
      // Fallback untuk data lama yang belum menyimpan pengajuRole:
      // Jika pengaju kosong/petugas desa dianggap 'desa', jika nama/pengaju menyebut RT/RW/Kasun disesuaikan
      const pj = String(item?.pengaju || '').toLowerCase();
      if (pj.includes('kasun')) return 'kasun';
      if (pj.includes('rw')) return 'rw';
      if (pj.includes('rt')) return 'rt';
      return 'desa';
    }

    function bolehTampilTombolMengetahui(item) {
      const unsurAkun = getKategoriUnsurAkun(currentUser);
      // Hanya akun RT, RW, atau Kasun yang memakai tombol Mengetahui
      if (!['rt', 'rw', 'kasun'].includes(unsurAkun)) return false;

      // Jangan tampilkan di akun yang sama persis mengajukan
      const namaAkun = String(currentUser?.nama || '').trim().toLowerCase();
      const userAkun = String(currentUser?.username || '').trim().toLowerCase();
      const namaPengaju = String(item?.pengaju || '').trim().toLowerCase();
      const userPengaju = String(item?.pengajuUsername || '').trim().toLowerCase();
      if ((namaAkun && namaAkun === namaPengaju) || (userAkun && userAkun === userPengaju)) {
        return false;
      }

      const unsurPengaju = getKategoriUnsurPengaju(item);
      // Jika diajukan RT -> hanya tampil di RW dan Kasun
      // Jika diajukan RW -> hanya tampil di RT dan Kasun
      // Jika diajukan Kasun -> hanya tampil di RT dan RW
      // Jika diajukan Petugas Desa / role lain ('desa') -> tampil di RT, RW, dan Kasun
      if (unsurPengaju === 'desa') return true;
      return unsurAkun !== unsurPengaju;
    }

    function sudahPernahMengetahuiItem(item) {
      const list = Array.isArray(item?.mengetahuiOleh) ? item.mengetahuiOleh : [];
      const kunciAkun = String(currentUser?.username || currentUser?.id || currentUser?.nama || '').trim().toLowerCase();
      if (!kunciAkun) return false;
      return list.some(m => String(m?.kunci || m?.username || m?.oleh || '').trim().toLowerCase() === kunciAkun);
    }
    
    function sudahTercatatRiwayatStatus(item, targetStatus) {
      const arr = normalisasiRiwayatPermohonan(item);
      const target = String(targetStatus || '').trim().toLowerCase();
      return arr.some(r => String(r?.status || '').trim().toLowerCase() === target);
    }


    function canUserAjukanPengantar(userObj = currentUser) {
      if (!userObj) return false;
      const role = String(userObj.role || '').toLowerCase();
      if (role === 'admin_lengkap' || role === 'superuser') return true;
      return userObj.canAjukanPengantar === true || String(userObj.canAjukanPengantar).toLowerCase() === 'true';
    }

    function canUserKirimInfoRtRw(userObj = currentUser) {
      if (!userObj) return false;
      const role = String(userObj.role || '').toLowerCase();
      if (role === 'admin_lengkap' || role === 'superuser') return true;
      return userObj.canKirimInfoRtRw === true || String(userObj.canKirimInfoRtRw).toLowerCase() === 'true';
    }

    /*************************************************************************
     * AUTO-SYNC CLOUD TIAP 10 MENIT SELAMA USER MASIH LOGIN
     *************************************************************************/

    /*************************************************************************
     * 5. GENERATOR DATA DEMO 50 KK LENGKAP (KHUSUS MODE DEMO)
     *************************************************************************/
    function generate50KKDemoPenduduk() {
      const namaDepanL = ['Ahmad', 'Budi', 'Slamet', 'Suparman', 'Hadi', 'Joko', 'Agus', 'Eko', 'Rudi', 'Dwi', 'Fajar', 'Rizki', 'Surya', 'Dimas', 'Bagus', 'Wahyu', 'Arif', 'Hendro', 'Bambang', 'Yusuf'];
      const namaDepanP = ['Siti', 'Sri', 'Nur', 'Ani', 'Dewi', 'Rina', 'Lestari', 'Endang', 'Yuni', 'Fitri', 'Ratna', 'Wati', 'Indah', 'Maya', 'Putri', 'Nadia', 'Ayu', 'kartika', 'Halimah', 'Fatimah'];
      const namaBelakang = ['Santoso', 'Wijaya', 'Saputra', 'Pratama', 'Hidayat', 'Kusuma', 'Nugroho', 'Setiawan', 'Rahmawati', 'Handayani', 'Susanto', 'Mulyono', 'Kurniawan', 'Utami', 'Sari'];
      const pekerjaanList = ['PETANI/PEKEBUN', 'WIRASWASTA', 'KARYAWAN SWASTA', 'PEDAGANG', 'BURUH HARIAN LEPAS', 'PEGAWAI NEGERI SIPIL', 'GURU / DOSEN'];
      const pendidikanList = ['TAMAT SD/SEDERAJAT', 'SLTP/SEDERAJAT', 'SLTA/SEDERAJAT', 'DIPLOMA IV/STRATA I', 'DIPLOMA I/II'];

      const wilayahList = appData.wilayah.length ? appData.wilayah : getDefaultWilayah();
      const generated = [];
      let urut = 1;

      for (let kkIdx = 1; kkIdx <= 50; kkIdx++) {
        const w = wilayahList[kkIdx % wilayahList.length];
        const rtrw = w.rtList[kkIdx % w.rtList.length];
        const noKK = `352311${String(1000000000 + kkIdx * 137).slice(0, 10)}`;
        const lat = (-7.065 + (Math.random() - 0.5) * 0.015).toFixed(6);
        const lng = (111.835 + (Math.random() - 0.5) * 0.015).toFixed(6);

        const ayahNama = `${namaDepanL[kkIdx % namaDepanL.length]} ${namaBelakang[(kkIdx * 3) % namaBelakang.length]}`.toUpperCase();
        const ibuNama = `${namaDepanP[(kkIdx * 2) % namaDepanP.length]} ${namaBelakang[(kkIdx * 5) % namaBelakang.length]}`.toUpperCase();

        // 1. Kepala Keluarga
        const nikKK = `352311${String(1001750000 + kkIdx * 17).slice(0, 10)}`;
        generated.push(normalizePendudukRow({
          'NO': generateUniqueNo8(),
          'DUSUN': w.dusun,
          'RT/RW': rtrw,
          'KK': noKK,
          'NIK': nikKK,
          'NAMA': ayahNama,
          'STATUS KEPENDUDUKAN': 'AKTIF',
          'CATATAN': `RT ${rtrw} ${w.dusun}, DESA BENDO`,
          'TEMPAT LAHIR': 'TUBAN',
          'TANGGAL LAHIR': `${1968 + (kkIdx % 25)}-${String((kkIdx % 12) + 1).padStart(2, '0')}-${String((kkIdx % 27) + 1).padStart(2, '0')}`,
          'JENIS KELAMIN': 'LAKI-LAKI',
          'SHDK': 'KEPALA KELUARGA',
          'AKTA KELAHIRAN': 'ADA',
          'GOLONGAN DARAH': ['A', 'B', 'O', 'AB'][kkIdx % 4],
          'AGAMA': 'ISLAM',
          'PENDIDIKAN AKHIR': pendidikanList[kkIdx % pendidikanList.length],
          'PEKERJAAN': pekerjaanList[kkIdx % pekerjaanList.length],
          'STATUS PERKAWINAN': 'KAWIN',
          'TANGGAL PERKAWINAN': '2004-06-15',
          'NAMA AYAH': 'SUTRISNO',
          'NAMA IBU': 'SUMIATI',
          'NO. HP': `0813${String(30000000 + kkIdx * 7919).slice(0, 8)}`,
          'JAMINAN KESEHATAN': kkIdx % 2 === 0 ? 'BPJS PBI (KIS)' : 'BPJS MANDIRI',
          'PENDAPATAN/BULAN': String((2 + (kkIdx % 5)) * 1000000),
          'USAHA/TERNAK/IKAN': kkIdx % 3 === 0 ? 'Sapi Potong; Padi Sawah' : 'Warung Sembako',
          'KAPASITAS/JUMLAH': kkIdx % 3 === 0 ? '3 Ekor; 2500 m2' : '1 Unit',
          'STATUS KEPEMILIKAN RUMAH': 'MILIK SENDIRI',
          'SUMBER AIR BERSIH': 'SUMUR BOR / POMPA',
          'KEPEMILIKAN JAMBAN': 'JAMBAN SENDIRI (SEPTIK TANK)',
          'LUAS KEPEMILIKAN TANAH PEKARANGAN (m2)': String(120 + (kkIdx % 8) * 25),
          'LUAS KEPEMILIKAN TANAH SAWAH (m2)': String((kkIdx % 4) * 1500),
          'KEPEMILIKAN KENDARAAN RODA 2/3': String(1 + (kkIdx % 2)),
          'KEPEMILIKAN KENDARAAN RODA 4/Lebih': kkIdx % 7 === 0 ? '1' : '0',
          'DAYA LISTRIK': kkIdx % 2 === 0 ? '900 VA' : '1300 VA',
          'STATUS LISTRIK': kkIdx % 2 === 0 ? 'SUBSIDI' : 'NON SUBSIDI',
          'NAMA PENDATA': 'Administrator Utama Desa Bendo',
          'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10),
          'No Urut': String(urut++),
          'ASAL_PENDUDUK': 'PENDUDUK ASLI DESA',
          'KOORDINAT_GPS': `${lat}, ${lng}`,
          'AKURASI_GPS_METER': '6'
        }, urut - 1));

        // 2. Istri
        const nikIstri = `352311${String(5205780000 + kkIdx * 19).slice(0, 10)}`;
        generated.push(normalizePendudukRow({
          'NO': generateUniqueNo8(),
          'DUSUN': w.dusun,
          'RT/RW': rtrw,
          'KK': noKK,
          'NIK': nikIstri,
          'NAMA': ibuNama,
          'STATUS KEPENDUDUKAN': 'AKTIF',
          'CATATAN': `RT ${rtrw} ${w.dusun}, DESA BENDO`,
          'TEMPAT LAHIR': 'TUBAN',
          'TANGGAL LAHIR': `${1971 + (kkIdx % 24)}-${String(((kkIdx + 3) % 12) + 1).padStart(2, '0')}-${String(((kkIdx + 5) % 27) + 1).padStart(2, '0')}`,
          'JENIS KELAMIN': 'PEREMPUAN',
          'SHDK': 'ISTRI',
          'AKTA KELAHIRAN': 'ADA',
          'GOLONGAN DARAH': ['O', 'A', 'B', 'AB'][kkIdx % 4],
          'AGAMA': 'ISLAM',
          'PENDIDIKAN AKHIR': pendidikanList[(kkIdx + 1) % pendidikanList.length],
          'PEKERJAAN': kkIdx % 3 === 0 ? 'PEDAGANG' : 'MENGURUS RUMAH TANGGA',
          'STATUS PERKAWINAN': 'KAWIN',
          'TANGGAL PERKAWINAN': '2004-06-15',
          'NAMA AYAH': 'KARTO',
          'NAMA IBU': 'PONIYEM',
          'JAMINAN KESEHATAN': kkIdx % 2 === 0 ? 'BPJS PBI (KIS)' : 'BPJS MANDIRI',
          'STATUS KEPEMILIKAN RUMAH': 'MILIK SENDIRI',
          'SUMBER AIR BERSIH': 'SUMUR BOR / POMPA',
          'KEPEMILIKAN JAMBAN': 'JAMBAN SENDIRI (SEPTIK TANK)',
          'DAYA LISTRIK': kkIdx % 2 === 0 ? '900 VA' : '1300 VA',
          'STATUS LISTRIK': kkIdx % 2 === 0 ? 'SUBSIDI' : 'NON SUBSIDI',
          'NAMA PENDATA': 'Administrator Utama Desa Bendo',
          'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10),
          'No Urut': String(urut++),
          'ASAL_PENDUDUK': 'PENDUDUK ASLI DESA',
          'KOORDINAT_GPS': `${lat}, ${lng}`,
          'AKURASI_GPS_METER': '6'
        }, urut - 1));

        // 3. Anak 1
        const isMaleChild = kkIdx % 2 === 1;
        const anakNama = `${isMaleChild ? namaDepanL[(kkIdx + 4) % namaDepanL.length] : namaDepanP[(kkIdx + 4) % namaDepanP.length]} ${namaBelakang[(kkIdx * 3) % namaBelakang.length]}`.toUpperCase();
        const thnAnak = 2005 + (kkIdx % 18);
        const nikAnak = `352311${String((isMaleChild ? 1204000000 : 5204000000) + kkIdx * 23).slice(0, 10)}`;
        generated.push(normalizePendudukRow({
          'NO': generateUniqueNo8(),
          'DUSUN': w.dusun,
          'RT/RW': rtrw,
          'KK': noKK,
          'NIK': nikAnak,
          'NAMA': anakNama,
          'STATUS KEPENDUDUKAN': 'AKTIF',
          'CATATAN': `RT ${rtrw} ${w.dusun}, DESA BENDO`,
          'TEMPAT LAHIR': 'TUBAN',
          'TANGGAL LAHIR': `${thnAnak}-${String(((kkIdx + 6) % 12) + 1).padStart(2, '0')}-12`,
          'JENIS KELAMIN': isMaleChild ? 'LAKI-LAKI' : 'PEREMPUAN',
          'SHDK': 'ANAK',
          'AKTA KELAHIRAN': 'ADA',
          'NOMOR AKTA': `3523-LT-1205${thnAnak}-${String(kkIdx).padStart(4, '0')}`,
          'GOLONGAN DARAH': 'O',
          'AGAMA': 'ISLAM',
          'PENDIDIKAN AKHIR': thnAnak > 2012 ? 'BELUM TAMAT SD/SEDERAJAT' : 'SLTA/SEDERAJAT',
          'PEKERJAAN': 'PELAJAR/MAHASISWA',
          'STATUS PERKAWINAN': 'BELUM KAWIN',
          'NAMA AYAH': ayahNama,
          'NAMA IBU': ibuNama,
          'JAMINAN KESEHATAN': kkIdx % 2 === 0 ? 'BPJS PBI (KIS)' : 'BPJS MANDIRI',
          'STATUS KEPEMILIKAN RUMAH': 'MILIK SENDIRI',
          'NAMA PENDATA': 'Administrator Utama Desa Bendo',
          'TANGGAL PENDATAAN': new Date().toISOString().slice(0, 10),
          'No Urut': String(urut++),
          'ASAL_PENDUDUK': 'PENDUDUK ASLI DESA',
          'KOORDINAT_GPS': `${lat}, ${lng}`,
          'AKURASI_GPS_METER': '6'
        }, urut - 1));
      }

      appData.pendudukAktif = generated;
      appData.pendudukPindah = [];
      appData.pendudukMeninggal = [];
      appData.riwayatMutasi = [];
      appData.antreanVerifikasiPenduduk = [];
      saveLocalCache();
    }

