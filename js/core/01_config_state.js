    /*************************************************************************
     * 1. KONSTANTA & KONTRAK BACKEND TERKUNCI 100% SESUAI Code.gs
     *************************************************************************/
    const DEFAULT_GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxxSXBBV8xwBNZHGWkVPPCAO-x6DIeF6C8akKO9uiUwdcu7AiXacgc3UW_bpS1dtJ9Z4g/exec';
    const DEFAULT_DRIVE_MAIN_FOLDER_ID = '1-ATBfyw8i4j7MR4sEmTGzvA6kw7q5-Zh';
    const SHEET_DB_ACTIVE = 'PENDATAAN 2023';
    const LOCAL_STORAGE_KEY = 'SIMDESA_BENDO_CLOUD_CACHE_V1';
    const OFFLINE_QUEUE_KEY = 'SIMDESA_BENDO_OFFLINE_QUEUE_V1';
    const SESSION_STORAGE_KEY = 'SIMDESA_BENDO_AUTH_SESSION_V1';
    const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 x 24 Jam (604.800.000 ms)
    let lastActivityWriteTs = 0;

    function saveUserSession(userObj) {
      if (!userObj) return;
      try {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
          userId: userObj.id || userObj.username,
          username: userObj.username,
          userSnapshot: userObj,
          lastActivity: Date.now()
        }));
      } catch (e) {
        console.warn('Gagal menyimpan sesi login:', e);
      }
    }

    function refreshUserSessionActivity() {
      if (!currentUser) return;
      const now = Date.now();
      // Batasi penulisan ke localStorage maksimal 1x setiap 30 detik agar performa tetap ringan
      if (now - lastActivityWriteTs < 30000) return;
      lastActivityWriteTs = now;
      saveUserSession(currentUser);
    }

    function restoreUserSessionIfValid() {
      try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.lastActivity) return null;

        const elapsed = Date.now() - Number(parsed.lastActivity);
        if (elapsed > SESSION_MAX_AGE_MS) {
          // Sesi sudah kedaluwarsa (> 7x24 jam tanpa aktivitas)
          localStorage.removeItem(SESSION_STORAGE_KEY);
          return null;
        }

        // Cocokkan dengan data user terbaru dari appData.users jika ada
        const matchedUser = (appData.users || []).find(u =>
          (parsed.userId && String(u.id) === String(parsed.userId)) ||
          (parsed.username && String(u.username).toLowerCase() === String(parsed.username).toLowerCase())
        ) || parsed.userSnapshot;

        if (matchedUser) {
          saveUserSession(matchedUser); // Perbarui stempel waktu aktivitas terakhir
          return matchedUser;
        }
      } catch (e) {
        console.warn('Gagal memulihkan sesi:', e);
      }
      return null;
    }

    function clearUserSession() {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }

    // Pantau aktivitas pengguna (klik, sentuh, ketik) untuk memperpanjang masa aktif 7x24 jam
    ['click', 'keydown', 'touchstart', 'scroll'].forEach(evtName => {
      window.addEventListener(evtName, refreshUserSessionActivity, { passive: true });
    });

    // 55 KOLOM PERSIS URUTAN A - BC SESUAI Code.gs
    // Kolom H (ke-8) = ASAL PENDUDUK | Kolom AZ (ke-52) = STATUS PENDUDUK
    const KOLOM_55_PENDUDUK = [
      'NO',
      'DUSUN',
      'RT/RW',
      'FOTO',
      'KK',
      'NIK',
      'NAMA',
      'ASAL PENDUDUK',
      'TANGGAL MASUK',
      'ALAMAT LENGKAP ASAL',
      'CATATAN',
      'TEMPAT LAHIR',
      'TANGGAL LAHIR',
      'JENIS KELAMIN',
      'SHDK',
      'AKTA KELAHIRAN',
      'NOMOR AKTA',
      'GOLONGAN DARAH',
      'AGAMA',
      'PENDIDIKAN AKHIR',
      'PEKERJAAN',
      'KETERANGAN PEKERJAAN',
      'STATUS PERKAWINAN',
      'TANGGAL PERKAWINAN',
      'TANGGAL CERAI',
      'NOMOR AKTA NIKAH/CERAI',
      'NAMA AYAH',
      'NAMA IBU',
      'NO. HP',
      'JAMINAN KESEHATAN',
      'JAMSOSTEK',
      'BANTUAN YANG PERNAH DI DAPAT',
      'TAHUN',
      'PENDAPATAN/BULAN',
      'DISABILITAS',
      'USAHA/TERNAK/IKAN',
      'KAPASITAS/JUMLAH',
      'STATUS KEPEMILIKAN RUMAH',
      'FOTO RUMAH',
      'SUMBER AIR BERSIH',
      'KEPEMILIKAN JAMBAN',
      'LUAS KEPEMILIKAN TANAH PEKARANGAN (m2)',
      'LUAS KEPEMILIKAN TANAH SAWAH (m2)',
      'KEPEMILIKAN KENDARAAN RODA 2/3',
      'KEPEMILIKAN KENDARAAN RODA 4/Lebih',
      'DAYA LISTRIK',
      'STATUS LISTRIK',
      'NAMA PENDATA',
      'TANGGAL PENDATAAN',
      'No Urut',
      'Umur',
      'STATUS PENDUDUK',
      'KOORDINAT_GPS',
      'AKURASI_GPS_METER',
      'FILE_PENDUKUNG'
    ];

    // 36 Variabel Mail-Merge untuk Persuratan
    const MAIL_MERGE_VARIABLES = [
      '{{NAMA}}', '{{NIK}}', '{{NO_KK}}', '{{TEMPAT_LAHIR}}', '{{TANGGAL_LAHIR}}', '{{TTL}}',
      '{{JENIS_KELAMIN}}', '{{UMUR}}', '{{AGAMA}}', '{{STATUS_PERKAWINAN}}', '{{PEKERJAAN}}',
      '{{PENDIDIKAN}}', '{{GOLONGAN_DARAH}}', '{{SHDK}}', '{{NAMA_AYAH}}', '{{NAMA_IBU}}',
      '{{DUSUN}}', '{{RT_RW}}', '{{ALAMAT_DOMISILI}}', '{{NO_HP}}', '{{STATUS_KEPENDUDUKAN}}',
      '{{NOMOR_SURAT}}', '{{TANGGAL_SURAT}}', '{{TAHUN_SURAT}}', '{{KEPERLUAN}}', '{{KETERANGAN}}',
      '{{NAMA_DESA}}', '{{KECAMATAN}}', '{{KABUPATEN}}', '{{KODE_KEMENDAGRI}}',
      '{{NAMA_KADES}}', '{{NIP_KADES}}', '{{JABATAN_TTD}}',
      '{{CALON_NAMA}}', '{{CALON_NIK}}', '{{CALON_TTL}}', '{{CALON_AGAMA}}', '{{CALON_PEKERJAAN}}', '{{CALON_ALAMAT}}'
    ];

    // Pilihan Master Dropdown Bawaan + Ekstensi Dinamis
    const DEFAULT_MASTER_OPTIONS = {
      ASAL_PENDUDUK: ['Penduduk Asli', 'Penduduk Pendatang', 'Penduduk Asli di Luar Wilayah', 'Kelahiran Baru'],
      STATUS_PENDUDUK: ['Aktif', 'Meninggal', 'Pindah'],
      STATUS_KEPENDUDUKAN: ['Penduduk Asli', 'Penduduk Pendatang', 'Penduduk Asli di Luar Wilayah', 'Kelahiran Baru'],
      JENIS_KELAMIN: ['LAKI-LAKI', 'PEREMPUAN'],
      SHDK: ['KEPALA KELUARGA', 'ISTRI', 'ANAK', 'MENANTU', 'CUCU', 'ORANG TUA', 'MERTUA', 'FAMILI LAIN', 'LAINNYA'],
      AKTA_KELAHIRAN: ['ADA', 'TIDAK ADA', 'DALAM PROSES'],
      GOLONGAN_DARAH: ['A', 'B', 'AB', 'O', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'TIDAK TAHU'],
      AGAMA: ['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU', 'KEPERCAYAAN'],
      PENDIDIKAN_AKHIR: ['TIDAK/BELUM SEKOLAH', 'BELUM TAMAT SD/SEDERAJAT', 'TAMAT SD/SEDERAJAT', 'SLTP/SEDERAJAT', 'SLTA/SEDERAJAT', 'DIPLOMA I/II', 'AKADEMI/DIPLOMA III', 'DIPLOMA IV/STRATA I', 'STRATA II', 'STRATA III'],
      PEKERJAAN: ['BELUM/TIDAK BEKERJA', 'MENGURUS RUMAH TANGGA', 'PELAJAR/MAHASISWA', 'PENSIUNAN', 'PEGAWAI NEGERI SIPIL', 'TNI / POLRI', 'PETANI/PEKEBUN', 'PETERNAK', 'NELAYAN/PERIKANAN', 'KARYAWAN SWASTA', 'BURUH HARIAN LEPAS', 'WIRASWASTA', 'PEDAGANG', 'PERANGKAT DESA', 'GURU / DOSEN', 'TENAGA KESEHATAN'],
      STATUS_PERKAWINAN: ['BELUM KAWIN', 'KAWIN', 'CERAI HIDUP', 'CERAI MATI'],
      JAMINAN_KESEHATAN: ['BPJS PBI (KIS)', 'BPJS MANDIRI', 'BPJS KETENAGAKERJAAN', 'ASURANSI SWASTA', 'TIDAK MEMILIKI'],
      JAMSOSTEK: ['TERDAFTAR AKTIF', 'TIDAK AKTIF', 'TIDAK MEMILIKI'],
      DISABILITAS: ['TIDAK ADA', 'TUNA NETRA', 'TUNA RUNGU', 'TUNA WICARA', 'TUNA DAKSA', 'TUNA GRAHITA', 'DISABILITAS GANDA', 'DISABILITAS MENTAL'],
      STATUS_KEPEMILIKAN_RUMAH: ['MILIK SENDIRI', 'KONTRAK / SEWA', 'BEBAS SEWA / NUMPANG', 'DINAS', 'LAINNYA'],
      SUMBER_AIR_BERSIH: ['SUMUR GALI', 'SUMUR BOR / POMPA', 'PDAM / PAMSIMAS', 'MATA AIR', 'AIR HUJAN'],
      KEPEMILIKAN_JAMBAN: ['JAMBAN SENDIRI (SEPTIK TANK)', 'JAMBAN SENDIRI (TANPA SEPTIK)', 'JAMBAN BERSAMA / MCK UMUM', 'TIDAK ADA'],
      DAYA_LISTRIK: ['450 VA', '900 VA', '1300 VA', '2200 VA', '3500 VA KE ATAS', 'NON PLN / TIDAK ADA'],
      STATUS_LISTRIK: ['SUBSIDI', 'NON SUBSIDI', 'MENYALUR / NUMPANG', 'TIDAK ADA']
    };

    const OPTION_TO_DB_COLUMN_MAP = {
      ASAL_PENDUDUK: 'ASAL PENDUDUK',
      STATUS_PENDUDUK: 'STATUS PENDUDUK',
      STATUS_KEPENDUDUKAN: 'ASAL PENDUDUK',
      SHDK: 'SHDK',
      STATUS_PERKAWINAN: 'STATUS PERKAWINAN',
      GOLONGAN_DARAH: 'GOLONGAN DARAH',
      AGAMA: 'AGAMA',
      PENDIDIKAN_AKHIR: 'PENDIDIKAN AKHIR',
      PEKERJAAN: 'PEKERJAAN',
      JAMINAN_KESEHATAN: 'JAMINAN KESEHATAN',
      JAMSOSTEK: 'JAMSOSTEK',
      DISABILITAS: 'DISABILITAS',
      STATUS_KEPEMILIKAN_RUMAH: 'STATUS KEPEMILIKAN RUMAH',
      SUMBER_AIR_BERSIH: 'SUMBER AIR BERSIH',
      KEPEMILIKAN_JAMBAN: 'KEPEMILIKAN JAMBAN',
      DAYA_LISTRIK: 'DAYA LISTRIK',
      STATUS_LISTRIK: 'STATUS LISTRIK'
    };

    const STRUKTUR_CATEGORIES = [
      'Kepala Desa', 'Perangkat Desa', 'BPD', 'PKK', 'RT/RW',
      'LPMD', 'Bidan Desa', 'Babinsa/Bhabinkamtibmas', 'Karang Taruna', 'BUMDes'
    ];

    const ALL_MENU_ITEMS = [
      { id: 'beranda', label: 'Beranda', icon: 'fa-house' },
      { id: 'master_penduduk', label: 'Master Penduduk', icon: 'fa-users' },
      { id: 'input_penduduk', label: 'Input/Update Penduduk', icon: 'fa-user-plus' },
      { id: 'verifikasi_penduduk', label: 'Antrean Verifikasi', icon: 'fa-clipboard-check' },
      { id: 'mutasi_penduduk', label: 'Mutasi Penduduk', icon: 'fa-right-left' },
      { id: 'laporan_penduduk', label: 'Laporan Rekap', icon: 'fa-chart-pie' },
      { id: 'persuratan', label: 'Persuratan Desa', icon: 'fa-file-signature' },
      { id: 'register_arsip', label: 'Register Surat & Arsip', icon: 'fa-book-bookmark' },
      { id: 'permohonan_rtrw', label: 'Permohonan RT/RW', icon: 'fa-envelope-open-text' },
      { id: 'pbb_desa', label: 'PBB Desa', icon: 'fa-file-invoice-dollar' },
      { id: 'posyandu', label: 'Layanan Posyandu', icon: 'fa-heart-pulse' },
      { id: 'aset_desa', label: 'Aset Desa', icon: 'fa-boxes-stacked' },
      { id: 'struktur_desa', label: 'Struktur Desa', icon: 'fa-sitemap' },
      { id: 'profil_saya', label: 'Profil Saya', icon: 'fa-id-badge' },
      { id: 'pengaturan', label: 'Pengaturan Desa', icon: 'fa-sliders' }
    ];

    /*************************************************************************
     * 2. STATE APLIKASI UTAMA (CLOUD-FIRST + CACHE + OFFLINE QUEUE)
     *************************************************************************/
    let currentUser = null;
    let activeTab = 'beranda';
    let autoSyncIntervalId = null;
    let deferredInstallPrompt = null;
    let driveFileIndexMap = {}; // Peta relativePath -> fileId / thumbnailUrl dari GAS Drive
    const AUTO_SYNC_INTERVAL_MS = 10 * 60 * 1000; // 10 menit
    let syncStatus = {
      state: 'idle', // 'idle' | 'syncing' | 'online' | 'offline' | 'error'
      message: 'Menyiapkan koneksi Cloud...',
      lastSync: null
    };

    /*************************************************************************
     * 2B. PWA INSTALLABLE SUPPORT (DYNAMIC MANIFEST & SERVICE WORKER)
     *************************************************************************/
    function initPwaInstallSupport() {
      try {
        const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#059669"/><path fill="#ffffff" d="M256 96L96 192v32h320v-32L256 96zm-112 160v128h48V256h-48zm88 0v128h48V256h-48zm88 0v128h48V256h-48zM80 416v32h352v-32H80z"/></svg>`;
        const iconDataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSvg);

        const appleIcon = document.createElement('link');
        appleIcon.rel = 'apple-touch-icon';
        appleIcon.href = iconDataUri;
        document.head.appendChild(appleIcon);

        const manifestObj = {
          name: 'SIMDESA - Sistem Informasi Pelayanan Kantor Desa Bendo',
          short_name: 'SIMDESA Bendo',
          description: 'Sistem Informasi Pelayanan Kependudukan & Persuratan Desa Bendo',
          start_url: window.location.href,
          scope: './',
          display: 'standalone',
          background_color: '#f8fafc',
          theme_color: '#059669',
          icons: [
            { src: iconDataUri, sizes: '192x192', type: 'image/svg+xml', purpose: 'any maskable' },
            { src: iconDataUri, sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' }
          ]
        };
        const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
        const manifestLink = document.createElement('link');
        manifestLink.rel = 'manifest';
        manifestLink.href = URL.createObjectURL(manifestBlob);
        document.head.appendChild(manifestLink);

        if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
          const swCode = `
            self.addEventListener('install', (e) => { self.skipWaiting(); });
            self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
            self.addEventListener('fetch', (e) => {
              if (e.request.method !== 'GET') return;
              e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
            });
          `;
          const swBlob = new Blob([swCode], { type: 'application/javascript' });
          navigator.serviceWorker.register(URL.createObjectURL(swBlob)).catch(() => {});
        }
      } catch (err) {
        console.warn('Inisialisasi PWA manifest/SW dilewati:', err);
      }
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      renderApp();
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      showToast('Aplikasi SIMDESA Bendo berhasil diinstal ke perangkat Anda!', 'success');
      renderApp();
    });

    async function triggerInstallPwaApp() {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          deferredInstallPrompt = null;
        }
        renderApp();
        return;
      }
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const html = `
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-slate-900"><i class="fa-solid fa-mobile-screen-button text-emerald-600 mr-1.5"></i> Cara Instal Aplikasi SIMDESA Bendo</h3>
          <button type="button" onclick="closeGlobalModal()" class="p-2 rounded-xl text-slate-400 hover:bg-slate-100"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
          ${isIos ? `
            <p class="font-bold text-slate-900">Untuk Pengguna iPhone / iPad (Safari):</p>
            <ol class="list-decimal pl-5 space-y-1.5">
              <li>Buka aplikasi ini langsung melalui browser <strong>Safari</strong> (bukan di dalam frame preview).</li>
              <li>Ketuk tombol <strong>Bagikan / Share</strong> (ikon kotak dengan panah ke atas) di bagian bawah layar.</li>
              <li>Gulir ke bawah dan pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.</li>
            </ol>
          ` : `
            <p class="font-bold text-slate-900">Untuk Pengguna Android / Windows / Mac (Chrome / Edge):</p>
            <ol class="list-decimal pl-5 space-y-1.5">
              <li>Pastikan aplikasi dibuka pada tab browser utama (<strong>HTTPS</strong>).</li>
              <li>Ketuk menu browser (ikon <strong>titik tiga ⋮</strong> di pojok kanan atas).</li>
              <li>Pilih <strong>Instal aplikasi (Install app)</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
            </ol>
          `}
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            <strong>Catatan:</strong> Jika Anda sedang membuka halaman ini di dalam jendela pratinjau/iframe editor, buka tautan langsung aplikasi terlebih dahulu agar tombol instalasi otomatis aktif.
          </div>
          <div class="pt-2 flex justify-end">
            <button type="button" onclick="closeGlobalModal()" class="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">Mengerti</button>
          </div>
        </div>
      `;
      openGlobalModal(html);
    }

    // State UI sementara per modul
    let uiState = {
      masterSubTab: 'aktif', // 'aktif' | 'pindah' | 'meninggal'
      masterSearch: '',
      masterFilterDusun: '',
      masterFilterRtRw: '',
      masterFilterJk: '',
      masterFilterAsal: '',
      masterSortField: 'No Urut',
      masterSortAsc: true,
      masterPage: 1,
      masterPerPage: 25,

      inputMode: 'individu', // 'individu' | 'kk'
      editingNik: null,
      editingKkMemberIdx: null,
      kkMembersDraft: [],
      gpsWatchId: null,
      currentGps: { lat: '', lng: '', acc: '' },

      mutasiSubTab: 'masuk', // 'masuk' | 'lahir' | 'keluar' | 'meninggal'
      laporanFilter: {
        bulan: '',
        tahun: '',
        asal: '',
        dusun: '',
        rtrw: ''
      },
      ageRanges: [
        { label: '0 - 4 Tahun (Balita)', min: 0, max: 4 },
        { label: '5 - 12 Tahun (Anak)', min: 5, max: 12 },
        { label: '13 - 17 Tahun (Remaja)', min: 13, max: 17 },
        { label: '18 - 25 Tahun (Pemuda)', min: 18, max: 25 },
        { label: '26 - 45 Tahun (Produktif Awal)', min: 26, max: 45 },
        { label: '46 - 59 Tahun (Pra Lansia)', min: 46, max: 59 },
        { label: '60+ Tahun (Lansia)', min: 60, max: 150 }
      ],

      suratSubTab: 'terbitkan', // 'terbitkan' | 'arsip' | 'kertas'
      suratDraft: {
        templateId: '',
        pemohonNik: '',
        nomorSurat: '',
        tanggalSurat: new Date().toISOString().slice(0, 10),
        keperluan: '',
        keterangan: '',
        permohonanId: '',
        calonNama: '',
        calonNik: '',
        calonTtl: '',
        calonAgama: 'ISLAM',
        calonPekerjaan: '',
        calonAlamat: ''
      },
      arsipSearch: '',
      arsipFilterJenis: '',

      rtrwSubTab: 'daftar', // 'daftar' | 'ajukan' | 'info_rtrw'
      strukturFilterKat: 'SEMUA',
      pengaturanSubTab: 'mode_cloud', // 'mode_cloud' | 'identitas_login' | 'wilayah' | 'template_surat' | 'akun_akses'
      editingTemplateId: null,
      editingUserId: null
    };

    function getDefaultConfig() {
      return {
        modeAplikasi: 'REAL', // DEFAULT TERKUNCI KE MODE REAL CLOUD-FIRST
        gasWebAppUrl: DEFAULT_GAS_WEB_APP_URL,
        driveMainFolderId: DEFAULT_DRIVE_MAIN_FOLDER_ID,
        namaDesa: 'BENDO',
        kecamatan: 'PARE',
        kabupaten: 'KEDIRI',
        kodeKemendagri: '35.06.17.2006',
        alamatKantor: 'Jl. Raya Soekarno Hatta No. 102 Desa Bendo, Kec. Pare, Kab. Kediri, Jawa Timur',
        jamLayanan: 'Senin - Kamis: 08.00 - 14.00 WIB | Jumat: 08.00 - 11.30 WIB',
        deskripsiDesa: 'Portal Terpadu Kependudukan Desa Bendo.',
        logoDesa: '',
        navMode: 'sidebar', // 'sidebar' | 'topbar'
        verifikasiPendudukAktif: false,
        nomorSuratTerakhir: 1,
        verifikasiPendudukAktif: false,
        nomorSuratTerakhir: 1,
        pbbTahunAktif: '2026',
        pbbJatuhTempo: '2026-09-30',
        pbbPermissions: {
          inputObjek: ['admin_lengkap', 'operator_pelayanan'],
          splitNop: ['admin_lengkap'],
          laporBayar: ['admin_lengkap', 'operator_pelayanan', 'ketua_rt'],
          lihatRekap: ['admin_lengkap', 'operator_pelayanan', 'ketua_rt']
        },
        kertasSurat: {
          ukuran: 'A4', // 'A4' | 'F4' | 'Legal' | 'Letter'
          marginTop: 15,
          marginBottom: 15,
          marginLeft: 20,
          marginRight: 15
        },
        customOptions: JSON.parse(JSON.stringify(DEFAULT_MASTER_OPTIONS)),
        loginTheme: {
          gradientClass: 'from-emerald-900 via-teal-800 to-slate-900',
          accentColor: '#059669',
          welcomeTitle: 'Selamat Datang di SIMDESA Bendo',
          welcomeSubtitle: 'Sistem Informasi Kependudukan Desa Bendo.',
          bannerImage: '',
          footerNote: ''
        },
        pengumumanDesa: [
          {
            id: 'INF-' + Date.now(),
            judul: 'Pemutakhiran Data Kependudukan & Foto Rumah',
            kategori: 'Kependudukan',
            tanggal: new Date().toISOString().slice(0, 10),
            pinned: true,
            isi: 'Dihimbau kepada seluruh Ketua RT/RW dan Kader Pendata Desa Bendo untuk melengkapi foto individu, foto rumah berkoordinat GPS, serta data ekonomi keluarga pada menu Input/Update Penduduk.',
            gambar: '',
            penulis: 'Administrator Desa'
          }
        ]
      };
    }

    function getDefaultWilayah() {
      return [
        { dusun: 'DUSUN BENDO', rw: '001', rtList: ['001/001', '002/001', '003/001'] },
        { dusun: 'DUSUN KRAJAN', rw: '002', rtList: ['001/002', '002/002', '003/002'] },
        { dusun: 'DUSUN SUMBER', rw: '003', rtList: ['001/003', '002/003'] }
      ];
    }

    function getDefaultUsers() {
      return [
        {
          id: 'USR-ADMIN-01',
          username: 'admin',
          password: '123',
          nama: 'Administrator Utama Desa Bendo',
          nik: '3523110101850001',
          jabatan: 'Kepala Urusan Tata Usaha & Umum',
          role: 'admin_lengkap',
          scopeType: 'ALL', // 'ALL' | 'DUSUN' | 'RW' | 'RTRW'
          scopeValues: ['ALL'],
          allowedMenus: ALL_MENU_ITEMS.map(m => m.id),
          canVerifyPenduduk: true,
          canManagePengumuman: true,
          canManageStruktur: true,
          foto: ''
        },
        {
          id: 'USR-PELAYANAN-01',
          username: 'pelayanan',
          password: '123',
          nama: 'Siti Aminah, S.AP',
          nik: '3523114506920002',
          jabatan: 'Kasi Pelayanan Desa Bendo',
          role: 'operator_pelayanan',
          scopeType: 'ALL',
          scopeValues: ['ALL'],
          allowedMenus: ['beranda', 'master_penduduk', 'input_penduduk', 'verifikasi_penduduk', 'mutasi_penduduk', 'laporan_penduduk', 'persuratan', 'permohonan_rtrw', 'struktur_desa', 'profil_saya'],
          canVerifyPenduduk: true,
          canManagePengumuman: true,
          canManageStruktur: true,
          foto: ''
        },
        {
          id: 'USR-RT01-01',
          username: 'rt01',
          password: '123',
          nama: 'Budi Santoso',
          nik: '3523111203800003',
          jabatan: 'Ketua RT 001/001 Dusun Bendo',
          role: 'ketua_rt',
          scopeType: 'RTRW',
          scopeValues: ['DUSUN BENDO|001/001'],
          allowedMenus: ['beranda', 'master_penduduk', 'input_penduduk', 'permohonan_rtrw', 'profil_saya'],
          canVerifyPenduduk: false,
          canManagePengumuman: false,
          canManageStruktur: false,
          foto: ''
        }
      ];
    }

    function getDefaultTemplates() {
      return [
        {
          id: 'TPL-SKU-01',
          nama: 'Surat Keterangan Usaha (SKU)',
          kodeKlasifikasi: '503',
          aktif: true,
          isNikah: false,
          kopMode: 'otomatis', // 'otomatis' | 'gambar'
          kopGambarUrl: '',
          fontFamily: 'Times New Roman',
          fontSizePt: 12,
          lineHeight: 1.5,
          textAlign: 'justify',
          firstLineIndentCm: 1.25,
          hangingIndentCm: 0,
          ttdLayout: 'single', // 'single' | 'double'
          pejabat1Jabatan: 'Kepala Desa Bendo',
          pejabat1Nama: 'H. SUPARMAN, S.Sos',
          pejabat1Nip: '',
          pejabat2Jabatan: 'Pemohon',
          pejabat2Nama: '{{NAMA}}',
          pejabat2Nip: '',
          isiHtml: `<p style="text-align:center; font-weight:bold; text-decoration:underline; margin-bottom:2px;">SURAT KETERANGAN USAHA</p>
<p style="text-align:center; margin-top:0; margin-bottom:14px;">Nomor : {{NOMOR_SURAT}}</p>
<p>Yang bertanda tangan di bawah ini Kepala Desa {{NAMA_DESA}}, Kecamatan {{KECAMATAN}}, Kabupaten {{KABUPATEN}}, menerangkan dengan sebenarnya bahwa :</p>
<table style="width:100%; margin: 8px 0 8px 20px; border-collapse:collapse;">
  <tr><td style="width:180px;">Nama Lengkap</td><td style="width:15px;">:</td><td><strong>{{NAMA}}</strong></td></tr>
  <tr><td>NIK</td><td>:</td><td>{{NIK}}</td></tr>
  <tr><td>Tempat / Tgl. Lahir</td><td>:</td><td>{{TTL}}</td></tr>
  <tr><td>Jenis Kelamin</td><td>:</td><td>{{JENIS_KELAMIN}}</td></tr>
  <tr><td>Agama</td><td>:</td><td>{{AGAMA}}</td></tr>
  <tr><td>Pekerjaan</td><td>:</td><td>{{PEKERJAAN}}</td></tr>
  <tr><td>Alamat</td><td>:</td><td>{{ALAMAT_DOMISILI}}</td></tr>
</table>
<p>Berdasarkan pengamatan kami dan surat pengantar dari Ketua RT/RW setempat, nama tersebut di atas adalah benar penduduk Desa {{NAMA_DESA}} yang memiliki usaha di bidang <strong>{{KEPERLUAN}}</strong>.</p>
<p>{{KETERANGAN}}</p>
<p>Demikian Surat Keterangan Usaha ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>`
        },
        {
          id: 'TPL-SKTM-01',
          nama: 'Surat Keterangan Tidak Mampu (SKTM)',
          kodeKlasifikasi: '401',
          aktif: true,
          isNikah: false,
          kopMode: 'otomatis',
          kopGambarUrl: '',
          fontFamily: 'Times New Roman',
          fontSizePt: 12,
          lineHeight: 1.5,
          textAlign: 'justify',
          firstLineIndentCm: 1.25,
          hangingIndentCm: 0,
          ttdLayout: 'single',
          pejabat1Jabatan: 'Kepala Desa Bendo',
          pejabat1Nama: 'H. SUPARMAN, S.Sos',
          pejabat1Nip: '',
          pejabat2Jabatan: '',
          pejabat2Nama: '',
          pejabat2Nip: '',
          isiHtml: `<p style="text-align:center; font-weight:bold; text-decoration:underline; margin-bottom:2px;">SURAT KETERANGAN TIDAK MAMPU</p>
<p style="text-align:center; margin-top:0; margin-bottom:14px;">Nomor : {{NOMOR_SURAT}}</p>
<p>Yang bertanda tangan di bawah ini Kepala Desa {{NAMA_DESA}}, Kecamatan {{KECAMATAN}}, Kabupaten {{KABUPATEN}}, menerangkan dengan sesungguhnya bahwa :</p>
<table style="width:100%; margin: 8px 0 8px 20px; border-collapse:collapse;">
  <tr><td style="width:180px;">Nama Lengkap</td><td style="width:15px;">:</td><td><strong>{{NAMA}}</strong></td></tr>
  <tr><td>NIK / No. KK</td><td>:</td><td>{{NIK}} / {{NO_KK}}</td></tr>
  <tr><td>Tempat / Tgl. Lahir</td><td>:</td><td>{{TTL}}</td></tr>
  <tr><td>Pekerjaan</td><td>:</td><td>{{PEKERJAAN}}</td></tr>
  <tr><td>Alamat</td><td>:</td><td>{{ALAMAT_DOMISILI}}</td></tr>
</table>
<p>Adalah benar warga Desa {{NAMA_DESA}} yang tergolong keluarga kurang mampu / pra-sejahtera. Surat keterangan ini diberikan untuk keperluan : <strong>{{KEPERLUAN}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat agar pihak yang berkepentingan menjadi maklum dan dapat membantu seperlunya.</p>`
        },
        {
          id: 'TPL-N1-01',
          nama: 'Formulir N1 - Pengantar Nikah',
          kodeKlasifikasi: '474.2',
          aktif: true,
          isNikah: true,
          kopMode: 'otomatis',
          kopGambarUrl: '',
          fontFamily: 'Times New Roman',
          fontSizePt: 11,
          lineHeight: 1.4,
          textAlign: 'justify',
          firstLineIndentCm: 1.0,
          hangingIndentCm: 0,
          ttdLayout: 'single',
          pejabat1Jabatan: 'Kepala Desa Bendo',
          pejabat1Nama: 'H. SUPARMAN, S.Sos',
          pejabat1Nip: '',
          pejabat2Jabatan: '',
          pejabat2Nama: '',
          pejabat2Nip: '',
          isiHtml: `<p style="text-align:right; font-size:10pt; margin:0;">Model N1</p>
<p style="text-align:center; font-weight:bold; text-decoration:underline; margin-bottom:2px;">PENGANTAR NIKAH</p>
<p style="text-align:center; margin-top:0; margin-bottom:10px;">Nomor : {{NOMOR_SURAT}}</p>
<p>Yang bertanda tangan di bawah ini menerangkan dengan sesungguhnya bahwa :</p>
<table style="width:100%; margin: 6px 0 6px 15px; border-collapse:collapse;">
  <tr><td style="width:190px;">1. Nama Lengkap</td><td style="width:12px;">:</td><td><strong>{{NAMA}}</strong></td></tr>
  <tr><td>2. Nomor Induk Kependudukan</td><td>:</td><td>{{NIK}}</td></tr>
  <tr><td>3. Jenis Kelamin</td><td>:</td><td>{{JENIS_KELAMIN}}</td></tr>
  <tr><td>4. Tempat dan Tanggal Lahir</td><td>:</td><td>{{TTL}}</td></tr>
  <tr><td>5. Agama</td><td>:</td><td>{{AGAMA}}</td></tr>
  <tr><td>6. Pekerjaan</td><td>:</td><td>{{PEKERJAAN}}</td></tr>
  <tr><td>7. Alamat</td><td>:</td><td>{{ALAMAT_DOMISILI}}</td></tr>
  <tr><td>8. Status Perkawinan</td><td>:</td><td>{{STATUS_PERKAWINAN}}</td></tr>
</table>
<p>Adalah benar anak dari perkawinan seorang pria bernama <strong>{{NAMA_AYAH}}</strong> dengan seorang wanita bernama <strong>{{NAMA_IBU}}</strong>, dan bermaksud melangsungkan pernikahan dengan calon pasangan :</p>
<table style="width:100%; margin: 6px 0 6px 15px; border-collapse:collapse;">
  <tr><td style="width:190px;">Nama Calon Pasangan</td><td style="width:12px;">:</td><td><strong>{{CALON_NAMA}}</strong></td></tr>
  <tr><td>NIK Calon</td><td>:</td><td>{{CALON_NIK}}</td></tr>
  <tr><td>Tempat / Tgl. Lahir</td><td>:</td><td>{{CALON_TTL}}</td></tr>
  <tr><td>Agama / Pekerjaan</td><td>:</td><td>{{CALON_AGAMA}} / {{CALON_PEKERJAAN}}</td></tr>
  <tr><td>Alamat Calon</td><td>:</td><td>{{CALON_ALAMAT}}</td></tr>
</table>
<p>Demikian surat pengantar ini dibuat dengan mengingat sumpah jabatan dan untuk dipergunakan sebagaimana mestinya.</p>`
        }
      ];
    }

    function getDefaultStruktur() {
      return [
        { id: 'STR-01', kategori: 'Kepala Desa', nama: 'H. SUPARMAN, S.Sos', nik: '3523110101750001', jabatan: 'Kepala Desa Bendo', noHp: '081234567890', periode: '2022 - 2028', foto: '' },
        { id: 'STR-02', kategori: 'Perangkat Desa', nama: 'DRS. BAMBANG WIJANARKO', nik: '3523110504780002', jabatan: 'Sekretaris Desa', noHp: '081234567891', periode: 'Aktif', foto: '' },
        { id: 'STR-03', kategori: 'Perangkat Desa', nama: 'SITI AMINAH, S.AP', nik: '3523114506920002', jabatan: 'Kasi Pelayanan', noHp: '081234567892', periode: 'Aktif', foto: '' },
        { id: 'STR-04', kategori: 'BPD', nama: 'H. AHMAD FAUZI', nik: '3523111010700004', jabatan: 'Ketua BPD Desa Bendo', noHp: '081234567893', periode: '2022 - 2028', foto: '' }
      ];
    }

    let appData = {
      pendudukAktif: [],
      pendudukPindah: [],
      pendudukMeninggal: [],
      arsipSurat: [],
      permohonanSurat: [],
      permohonanKeRtRw: [],
      riwayatMutasi: [],
      antreanVerifikasiPenduduk: [],
      strukturDesa: getDefaultStruktur(),
      templateSurat: getDefaultTemplates(),
      users: getDefaultUsers(),
      wilayah: getDefaultWilayah(),
      config: getDefaultConfig()
    };

    function canAccessPbb_(actionKey) {
      const u = currentUser || {};
      const r = String(u.role || '').toLowerCase().trim();
      if (r === 'admin_lengkap' || r === 'admin') return true;
      const cfg = (appData && appData.config && appData.config.pbbPermissions) || getDefaultConfig().pbbPermissions;
      const allowed = Array.isArray(cfg[actionKey]) ? cfg[actionKey].map(x => String(x).toLowerCase()) : [];
      return allowed.includes(r);
    }


