'use strict';

const $ = (id) => document.getElementById(id);
let currentLang = localStorage.getItem('spk_lang') === 'en' ? 'en' : 'id';
let ahpMatrix = null;
let defaultAhpResult = null;
let ahpMode = 'default'; // 'default' | 'weights' | 'matrix'
let customAhpWeights = null;
let ahpCurrentResult = null;
let ahpWeightsTimer = null;
let lastAnalysisAction = null;
let lastStatusData = null;
let lastValidationResult = null;
let current = null;
let manualRows = [];
let uploadValidated = false;
let rfPage = 1, rankPage = 1, comparePage = 1;
const PAGE_SIZE = 25;
const COLS = {
  air: 'Air temperature [K]', process: 'Process temperature [K]',
  rpm: 'Rotational speed [rpm]', torque: 'Torque [Nm]', wear: 'Tool wear [min]'
};
const AHP_CRITERIA = [
  { code: 'C1', label: 'Air Temperature', short: 'Air temp.', dir: 'Benefit' },
  { code: 'C2', label: 'Process Temperature', short: 'Process temp.', dir: 'Benefit' },
  { code: 'C3', label: 'Rotational Speed', short: 'Rotational speed', dir: 'Cost' },
  { code: 'C4', label: 'Torque', short: 'Torque', dir: 'Benefit' },
  { code: 'C5', label: 'Tool Wear', short: 'Tool wear', dir: 'Benefit' }
];
const SAATY_VALUES = [
  { val: 9, label: '9' }, { val: 8, label: '8' }, { val: 7, label: '7' },
  { val: 6, label: '6' }, { val: 5, label: '5' }, { val: 4, label: '4' },
  { val: 3, label: '3' }, { val: 2, label: '2' }, { val: 1, label: '1' },
  { val: 1 / 2, label: '1/2' }, { val: 1 / 3, label: '1/3' }, { val: 1 / 4, label: '1/4' },
  { val: 1 / 5, label: '1/5' }, { val: 1 / 6, label: '1/6' }, { val: 1 / 7, label: '1/7' },
  { val: 1 / 8, label: '1/8' }, { val: 1 / 9, label: '1/9' }
];

const I18N = {
  id: {
    'pageTitle': 'SPK — Sistem Pendukung Keputusan Pemeliharaan Prediktif',
    'brand.title': 'Pemeliharaan Prediktif',
    'brand.sub': 'Sistem Pendukung Keputusan',
    'nav.group.analysis': 'Analisis',
    'nav.group.validation': 'Validasi',
    'nav.overview': 'Ringkasan',
    'nav.input': 'Input Data',
    'nav.compare': 'Verifikasi',
    'nav.evaluation': 'Evaluasi',
    'nav.method': 'Metode',
    'nav.export': 'Ekspor',
    'sidebar.collapse': 'Perkecil',
    'sidebar.toggleTitle': 'Perkecil atau perluas sidebar',
    'topbar.refreshTitle': 'Periksa kesiapan sistem',
    'status.checking': 'Memeriksa sistem…',
    'status.liveReady': 'Model live siap',
    'status.researchReady': 'Mode data penelitian siap',
    'status.notReady': 'Model belum siap',
    'status.offline': 'Layanan belum terhubung',
    'hero.eyebrow': 'SISTEM PENDUKUNG KEPUTUSAN',
    'hero.title': 'Sistem Pemeliharaan Prediktif<br>Mesin Industri',
    'hero.desc': 'Klasifikasi kegagalan mesin dan pemeringkatan prioritas pemeliharaan. Memproses data sensor, menyaring observasi yang diprediksi gagal, serta menyusun urutan prioritas pemeriksaan mesin industri.',
    'hero.modelStatusLabel': 'STATUS MODEL',
    'hero.activeModeLabel': 'MODE AKTIF',
    'hero.checking': 'Memeriksa…',
    'hero.noAnalysis': 'Belum ada analisis',
    'hero.versionPrefix': 'Versi',
    'hero.versionMetaFallback': 'tercatat pada metadata',
    'hero.savedRefsSuffix': 'prediksi referensi tersimpan',
    'hero.modeLiveInput': 'Model live untuk data baru',
    'hero.modeResearch': 'Data uji penelitian',
    'hero.modeWaiting': 'Menunggu artefak model',
    'alert.checking': 'Memeriksa kesiapan layanan dan sumber data…',
    'alert.liveReady': 'Pipeline model tersedia. Dashboard dapat memproses data penelitian maupun data sensor baru.',
    'alert.researchReady': 'Artefak model untuk data baru belum dipasang. Analisis data uji AI4I 2020 yang cocok persis dapat dijalankan menggunakan prediksi penelitian; data baru belum dapat diprediksi.',
    'alert.notReady': 'Artefak model dan output referensi belum tersedia.',
    'alert.analysisDone': 'Analisis selesai. Periksa mode model, sumber bobot AHP, dan batas interpretasi sebelum menggunakan hasil.',
    'alert.selectFileFirst': 'Pilih berkas CSV atau XLSX terlebih dahulu.',
    'alert.fileValid': 'Berkas valid dan pratinjau berhasil dibuat. Klik Jalankan Analisis untuk melanjutkan.',
    'alert.resetAhp': 'Bobot AHP dikembalikan ke Profil Dasar v1.0.',
    'overview.eyebrow': 'RINGKASAN',
    'overview.title': 'Ringkasan Hasil Analisis',
    'overview.desc': 'Statistik akan terisi secara otomatis setelah data diproses.',
    'metric.totalLabel': 'Total Observasi',
    'metric.totalSub': 'Observasi yang diproses',
    'metric.failLabel': 'Prediksi Gagal',
    'metric.failSub': 'Random Forest · kelas 1',
    'metric.normalLabel': 'Prediksi Normal',
    'metric.normalSub': 'Random Forest · kelas 0',
    'metric.candLabel': 'Alternatif TOPSIS',
    'metric.candSub': 'Hanya prediksi kelas 1',
    'metric.crSubDefault': 'Konsistensi pembobotan',
    'mode.liveResult': 'Prediksi model live',
    'mode.researchResult': 'Data penelitian terverifikasi',
    'step1.eyebrow': 'LANGKAH 01',
    'step1.title': 'Input Data Observasi Mesin',
    'step1.desc': 'Unggah berkas CSV/XLSX, input manual, atau jalankan data uji penelitian. Label aktual tidak wajib.',
    'step1.tag': 'Input Data',
    'input.tabUpload': 'Unggah File',
    'input.tabManual': 'Input Manual',
    'input.tabDemo': 'Data Uji Penelitian',
    'upload.title': 'Pilih berkas CSV atau Excel (XLSX)',
    'upload.sub': 'Maksimum 8 MB · XLSX memakai lembar pertama · Kolom Machine failure opsional',
    'upload.hint': '<strong>Kolom wajib:</strong> Type (L/M/H) · Air temperature [K] · Process temperature [K] · Rotational speed [rpm] · Torque [Nm] · Tool wear [min]. UDI/ID mesin opsional. Machine failure hanya untuk metrik evaluasi, bukan fitur prediksi.',
    'upload.validateBtn': 'Validasi & Pratinjau',
    'upload.analyzeBtn': 'Jalankan Analisis',
    'upload.templateLink': 'Unduh Template CSV',
    'upload.previewEmpty': 'Tidak ada baris pratinjau.',
    'upload.previewSuccess': 'Validasi berhasil',
    'upload.previewRows': 'baris',
    'upload.hasActual': 'Label aktual ditemukan',
    'upload.noActual': 'Tanpa label aktual',
    'upload.detectedCols': 'Kolom terbaca:',
    'manual.udi': 'UDI / ID Mesin',
    'manual.optional': 'Opsional',
    'manual.udiPlaceholder': 'Contoh: M001',
    'manual.addBtn': 'Tambahkan ke Daftar',
    'manual.clearBtn': 'Kosongkan Daftar',
    'manual.empty': 'Belum ada observasi ditambahkan.',
    'manual.analyzeBtn': 'Analisis Data Manual',
    'manual.hint': 'Masukkan minimal dua observasi yang diprediksi gagal agar TOPSIS dapat menyusun peringkat.',
    'manual.limitErr': 'Input manual dibatasi maksimal 500 observasi per pengiriman.',
    'manual.invalidErr': 'Isi kelima sensor dengan angka yang valid sebelum menambahkan baris.',
    'manual.removeBtn': 'Hapus',
    'manual.removeAria': 'Hapus baris',
    'demo.title': 'Data Uji AI4I 2020 · 2.000 Observasi',
    'demo.desc': 'Memakai pemisahan stratified 80:20 dengan random_state 42. Data ini digunakan untuk menguji ulang alur model dan membandingkan hasil dengan referensi Excel.',
    'demo.analyzeBtn': 'Analisis Data Uji',
    'progress.text': 'Memproses validasi, Random Forest, AHP, dan TOPSIS…',
    'step2.eyebrow': 'LANGKAH 02',
    'step2.title': 'Klasifikasi Random Forest',
    'step2.desc': 'Seluruh observasi ditampilkan. Pfailure merupakan informasi pendukung, bukan bobot TOPSIS.',
    'rf.tableTitle': 'Semua Hasil Prediksi',
    'rf.searchPlaceholder': 'Cari UDI / status…',
    'rf.filterAll': 'Semua prediksi',
    'rf.filterFail': 'Diprediksi gagal',
    'rf.filterNormal': 'Diprediksi normal',
    'rf.empty': 'Belum ada data diproses.',
    'rf.noMatch': 'Tidak ada baris yang cocok.',
    'rf.source': 'Sumber',
    'rf.pipelineModel': 'Pipeline model',
    'rf.notebookOut': 'Output notebook',
    'rf.labeledData': 'Data berlabel',
    'rf.notAvail': 'Tidak tersedia',
    'rf.predFail': 'Prediksi gagal',
    'rf.predNormal': 'Prediksi normal',
    'rf.statusFail': 'Diprediksi gagal',
    'rf.statusNormal': 'Diprediksi normal',
    'th.prediction': 'Prediksi',
    'th.actual': 'Aktual',
    'th.rank': 'Peringkat',
    'actual.fail': 'Gagal',
    'actual.normal': 'Normal',
    'step3.eyebrow': 'LANGKAH 03',
    'step3.title': 'Pembobotan Kriteria AHP',
    'step3.desc': 'Pilih profil dasar penelitian v1.0 atau atur bobot maupun matriks AHP secara manual.',
    'ahp.tabDefault': 'Profil Dasar v1.0 (Bawaan)',
    'ahp.tabWeights': 'Atur Bobot Langsung (%)',
    'ahp.tabMatrix': 'Atur Matriks Berpasangan (Saaty)',
    'ahp.weightsEditorTitle': 'Pengaturan Bobot Kriteria Manual',
    'ahp.equalBtn': 'Samakan Rata (20%)',
    'ahp.rawTotalLabel': 'Total Input:',
    'ahp.autoNormHint': 'Otomatis dinormalisasi ke 100% untuk perhitungan TOPSIS',
    'ahp.reapplyBtn': 'Terapkan & Hitung Ulang TOPSIS',
    'ahp.resetBtn': 'Kembalikan ke Profil Dasar v1.0',
    'ahp.priorityWeightsTitle': 'Bobot Prioritas Kriteria',
    'ahp.lambdaLabel': 'λ Maksimum',
    'ahp.detailsSummary': 'Lihat matriks normalisasi dan komponen AHP',
    'ahp.normMatrixTitle': 'Matriks Ternormalisasi',
    'ahp.lambdaEachTitle': 'A × w dan λ Masing-masing Kriteria',
    'ahp.matrixTitleEdit': 'Matriks Perbandingan Berpasangan · Mode Edit',
    'ahp.matrixTitleFixed': 'Matriks Perbandingan Berpasangan · Tetap',
    'ahp.matrixBadgeSaaty': 'Skala Saaty 1/9 – 9',
    'ahp.matrixBadgeFixed': 'Hanya baca',
    'ahp.matrixHintEdit': 'Ubah nilai pada segitiga atas (baris dibandingkan terhadap kolom). Segitiga bawah otomatis dihitung resiprokal (1/x).',
    'ahp.matrixHintFixed': 'Matriks ini dipakai sebagai profil dasar penelitian. Gunakan tab di atas untuk mengatur bobot atau matriks secara manual.',
    'ahp.bannerDefault': 'Profil AHP dasar v1.0 dikunci untuk menjaga konsistensi. Nilai perbandingan berpasangan merupakan penetapan peneliti yang diinformasikan oleh literatur, <strong>bukan bobot yang dikutip langsung dari satu jurnal</strong>. CR menguji konsistensi internal matriks.',
    'ahp.bannerWeights': '<strong>Mode Bobot Langsung:</strong> Atur bobot C1–C5 secara manual menggunakan slider atau angka. Nilai otomatis dinormalisasi agar berjumlah 100% dan langsung dipakai pada peringkat TOPSIS.',
    'ahp.bannerMatrix': '<strong>Mode Matriks Berpasangan:</strong> Atur nilai perbandingan Saaty (1/9 – 9). Pastikan nilai Consistency Ratio <strong>CR ≤ 0,10</strong> agar matriks valid untuk TOPSIS.',
    'ahp.statusLocked': 'Profil dasar terkunci',
    'ahp.statusManualWeights': 'Bobot manual aktif',
    'ahp.statusMatrixOk': 'Matriks kustom konsisten',
    'ahp.statusMatrixBad': 'Tidak konsisten (CR > 0,10)',
    'ahp.crDefaultOk': 'CR ≤ 0,10: matriks konsisten secara matematis. Nilai bobot adalah profil dasar penelitian dengan justifikasi literatur; bukan angka bobot yang disalin langsung dari satu jurnal dan belum dinilai langsung oleh pakar.',
    'ahp.crBad': 'CR > 0,10: matriks perbandingan belum konsisten! Sesuaikan nilai perbandingan sebelum menjalankan TOPSIS.',
    'ahp.crWeights': 'Bobot diatur manual langsung dan dinormalisasi (Σw = 1,0). Matriks rasio konsisten (CR = 0,0000).',
    'ahp.crMatrixOk': 'CR ≤ 0,10: matriks perbandingan kustom konsisten dan siap digunakan pada perhitungan TOPSIS.',
    'ahp.metricConsistentDefault': 'Konsisten · profil dasar v1.0',
    'ahp.metricConsistentWeights': 'Konsisten · bobot manual',
    'ahp.metricConsistentMatrix': 'Konsisten · matriks kustom',
    'ahp.metricInconsistent': 'Belum konsisten (CR > 0,10)',
    'ahp.inconsistentAlert': 'Matriks AHP belum konsisten (CR={cr} > 0,10). Perbaiki perbandingan di Langkah 03 terlebih dahulu.',
    'step4.eyebrow': 'LANGKAH 04',
    'step4.title': 'Peringkat Prioritas TOPSIS',
    'step4.desc': 'Memeringkat observasi yang diprediksi gagal oleh Random Forest.',
    'topsis.altUnit': 'alternatif',
    'topsis.note': '<strong>Catatan:</strong> Vi adalah indeks preferensi relatif di dalam kelompok data saat ini — bukan probabilitas kegagalan atau tingkat keparahan kerusakan.',
    'topsis.top10Title': '10 Prioritas Tertinggi',
    'topsis.byVi': 'Berdasarkan nilai Vi',
    'topsis.emptyChart': 'Belum ada hasil TOPSIS.',
    'topsis.noChart': 'Kurang dari dua alternatif prediksi gagal; pemeringkatan TOPSIS tidak dihitung.',
    'topsis.tableTitle': 'Seluruh Peringkat TOPSIS',
    'topsis.searchPlaceholder': 'Cari UDI…',
    'topsis.filterAll': 'Semua alternatif',
    'topsis.filterFail': 'Aktual gagal',
    'topsis.filterNormal': 'Aktual normal',
    'topsis.filterTitleOn': 'Filter berdasarkan label aktual',
    'topsis.filterTitleOff': 'Tidak tersedia karena data baru tidak menyertakan label aktual',
    'topsis.viewAll': 'Semua',
    'topsis.emptyTable': 'Belum ada alternatif yang diperingkatkan.',
    'topsis.noTableMatch': 'Belum ada alternatif yang dapat ditampilkan.',
    'topsis.detailsSummary': 'Detail perhitungan TOPSIS',
    'topsis.idealPosTitle': 'Solusi Ideal Positif (A+)',
    'topsis.idealNegTitle': 'Solusi Ideal Negatif (A−)',
    'topsis.normWeightedTitle': 'Normalisasi dan Pembobotan',
    'topsis.criteriaDirTitle': 'Arah Kriteria',
    'topsis.criteriaDirPre': 'C1 Air Temperature    — Benefit\nC2 Process Temp.      — Benefit\nC3 Rotational Speed   — Cost\nC4 Torque             — Benefit\nC5 Tool Wear          — Benefit\n\nPfailure tidak menjadi kriteria TOPSIS.',
    'topsis.detailNote': 'Ditampilkan 10 baris pertama; ekspor Excel berisi hasil peringkat lengkap.',
    'topsis.rankPrefix': 'Rank',
    'step5.eyebrow': 'LANGKAH 05',
    'step5.title': 'Perbandingan Manual & Sistem',
    'step5.desc': 'Hasil sistem dibandingkan dengan 111 alternatif referensi manual berdasarkan UDI.',
    'step5.tag': 'End-to-end · 111 vs 113',
    'compare.sameTitle': 'Uji Reproduksi TOPSIS — Input Identik',
    'compare.sameDesc': 'Membandingkan 111 alternatif Excel dan Python dengan masukan identik. Menguji kesesuaian rumus, bukan kinerja RF.',
    'compare.sameUnit': 'peringkat sama',
    'compare.sameDiffPrefix': 'Selisih Vi maksimum:',
    'compare.sameNotAvail': 'Belum tersedia',
    'compare.sameNotAvailDesc': 'Berkas validasi belum tersedia.',
    'compare.statusLabel': 'Status',
    'compare.waiting': 'Menunggu data uji penelitian',
    'compare.notAvailBatch': 'Belum tersedia untuk data ini',
    'compare.notAvailMsg': 'Perbandingan manual hanya ditampilkan untuk data uji penelitian.',
    'compare.defaultWarning': 'Bagian ini aktif pada data uji penelitian yang sama. Perbandingan antar-kumpulan data bukan ukuran akurasi.',
    'compare.backendWarning': 'Perbandingan 111 alternatif manual dan hasil RF terbaru adalah perbandingan end-to-end pada dua kumpulan alternatif. Rank absolut dan Vi dapat berubah ketika kumpulan alternatif berbeda; ukuran ini bukan akurasi klasifikasi. Uji rumus AHP/TOPSIS memakai 111 input yang sama ditampilkan terpisah.',
    'compare.tableTitle': 'Perbandingan Seluruh UDI',
    'compare.filterAll': 'Semua status',
    'compare.filterSame': 'Peringkat sama',
    'compare.filterDiff': 'Peringkat berbeda',
    'compare.filterManual': 'Tidak ada di sistem',
    'compare.filterSystem': 'Hanya ada di sistem',
    'compare.searchPlaceholder': 'Cari UDI…',
    'compare.empty': 'Jalankan analisis pada data uji penelitian.',
    'compare.emptyFilter': 'Tidak ada UDI pada filter ini.',
    'compare.emptyWait': 'Perbandingan belum tersedia.',
    'compare.top20Title': 'Irisan Top 20',
    'compare.bottom5Title': 'Irisan Bottom 5',
    'compare.statManual': 'Alternatif manual',
    'compare.statSystem': 'Alternatif sistem',
    'compare.statCommon': 'UDI yang sama',
    'compare.statAgree': 'Peringkat sama di irisan',
    'compare.statManualOnly': 'Hanya manual',
    'compare.statSystemOnly': 'Hanya sistem',
    'compare.statJaccard': 'Indeks Jaccard',
    'compare.overlapTop20': 'UDI yang sama pada Top 20:',
    'compare.overlapBot5': 'UDI yang sama pada Bottom 5:',
    'compare.of': 'dari',
    'compare.badgeSame': 'SESUAI PERINGKAT',
    'compare.badgeDiff': 'BERBEDA PERINGKAT',
    'compare.badgeManual': 'TIDAK ADA DI SISTEM',
    'compare.badgeSystem': 'HANYA ADA DI SISTEM',
    'th.rankManual': 'Peringkat Manual',
    'th.rankSystem': 'Peringkat Sistem',
    'th.viSystem': 'Vi Sistem',
    'th.rankDiff': 'Selisih Peringkat',
    'step6.eyebrow': 'LANGKAH 06',
    'step6.title': 'Evaluasi Klasifikasi & Pemeringkatan',
    'step6.desc': 'Metrik hanya ditampilkan ketika data memuat label aktual Machine failure.',
    'eval.empty': 'Belum ada evaluasi. Data tanpa label aktual tidak menghasilkan metrik kinerja.',
    'eval.noActual': 'Label aktual Machine failure tidak tersedia. Metrik klasifikasi serta Precision@K dan Recall@K tidak dihitung untuk data ini.',
    'eval.thFailTopK': 'Gagal aktual Top-K',
    'eval.thRecallAll': 'Recall@K · seluruh data',
    'eval.thRecallCand': 'Recall@K · kandidat',
    'eval.hint': 'Precision@K = kegagalan aktual di Top-K / K. Recall@K seluruh data memakai seluruh label gagal dalam data. Recall@K kandidat memakai kegagalan aktual yang lolos penyaringan RF.',
    'method.eyebrow': 'METODE',
    'method.title': 'Alur dan Dasar Perhitungan',
    'method.desc': 'Rangkaian analisis yang digunakan dalam sistem pendukung keputusan ini.',
    'method.flow1': 'Mengklasifikasikan status kegagalan dari Type dan lima parameter sensor. Prediksi kelas 1 menyaring kandidat alternatif TOPSIS.',
    'method.flow2': 'Menentukan bobot relatif lima kriteria melalui perbandingan berpasangan dan menguji konsistensi dengan Consistency Ratio (CR).',
    'method.flow3': 'Menghitung kedekatan setiap alternatif terhadap solusi ideal positif dan negatif, lalu mengurutkan nilai Vi tertinggi sebagai prioritas.',
    'method.varTitle': 'Variabel Random Forest',
    'method.varDesc': 'Type (L/M/H), Air temperature [K], Process temperature [K], Rotational speed [rpm], Torque [Nm], Tool wear [min]. UDI/Product ID bukan prediktor; Machine failure hanya label evaluasi.',
    'method.critTitle': 'Kriteria TOPSIS',
    'method.critDesc': 'C1 Air Temperature (Benefit), C2 Process Temperature (Benefit), C3 Rotational Speed (Cost), C4 Torque (Benefit), C5 Tool Wear (Benefit). Nilai sensor asli digunakan tanpa standardisasi tambahan.',
    'method.expTitle': 'Parameter Eksperimen',
    'method.expDesc': 'AI4I 2020: 10.000 observasi sintetis; pemisahan stratified 80:20; random_state 42; SMOTENC hanya pada data latih; threshold kelas 1 jika Pfailure > 0,50.',
    'method.limitTitle': 'Batas Interpretasi',
    'method.limitDesc': 'Model mengklasifikasikan status kegagalan, bukan Remaining Useful Life (RUL). Vi merupakan indeks prioritas relatif dalam data yang sedang dianalisis — bukan probabilitas gagal atau tingkat keparahan kerusakan.',
    'method.warning': 'Model RF dilatih menggunakan data AI4I 2020 yang bersifat sintetis. Hasil pada mesin nyata belum tervalidasi dan tidak menggantikan inspeksi teknisi atau prosedur keselamatan.',
    'export.title': 'Ekspor Hasil Analisis',
    'export.desc': 'Unduh berkas Excel lengkap atau data prediksi, peringkat, dan perbandingan dalam format CSV.',
    'export.xlsx': 'Excel Lengkap',
    'export.rankingCsv': 'Peringkat CSV',
    'export.predCsv': 'Prediksi CSV',
    'export.compareCsv': 'Perbandingan CSV',
    'footer.left': 'SPK Prioritas Pemeliharaan Prediktif · AI4I 2020',
    'footer.right': 'Prototipe penelitian · bukan sistem diagnosis mesin industri.',
    'unit.rows': 'baris',
    'page.label': 'Halaman',
    'page.of': 'dari',
    'err.requestFailed': 'Permintaan gagal diproses.'
  },
  en: {
    'pageTitle': 'DSS — Predictive Maintenance Decision Support System',
    'brand.title': 'Predictive Maintenance',
    'brand.sub': 'Decision Support System',
    'nav.group.analysis': 'Analysis',
    'nav.group.validation': 'Validation',
    'nav.overview': 'Overview',
    'nav.input': 'Input Data',
    'nav.compare': 'Verification',
    'nav.evaluation': 'Evaluation',
    'nav.method': 'Methodology',
    'nav.export': 'Export',
    'sidebar.collapse': 'Collapse',
    'sidebar.toggleTitle': 'Collapse or expand sidebar',
    'topbar.refreshTitle': 'Check system readiness',
    'status.checking': 'Checking system…',
    'status.liveReady': 'Live model ready',
    'status.researchReady': 'Research data mode ready',
    'status.notReady': 'Model not ready',
    'status.offline': 'Service disconnected',
    'hero.eyebrow': 'DECISION SUPPORT SYSTEM',
    'hero.title': 'Predictive Maintenance<br>Decision Support System',
    'hero.desc': 'Machine failure classification and maintenance priority ranking. Processes sensor observations, filters predicted failures, and ranks industrial machine inspection priorities.',
    'hero.modelStatusLabel': 'MODEL STATUS',
    'hero.activeModeLabel': 'ACTIVE MODE',
    'hero.checking': 'Checking…',
    'hero.noAnalysis': 'No analysis yet',
    'hero.versionPrefix': 'Version',
    'hero.versionMetaFallback': 'recorded in metadata',
    'hero.savedRefsSuffix': 'stored reference predictions',
    'hero.modeLiveInput': 'Live model for new data',
    'hero.modeResearch': 'Research test dataset',
    'hero.modeWaiting': 'Waiting for model artifacts',
    'alert.checking': 'Checking service readiness and data sources…',
    'alert.liveReady': 'Model pipeline is ready. The dashboard can process both the research dataset and new sensor observations.',
    'alert.researchReady': 'Model artifacts for new data are not installed. Exact AI4I 2020 test set analysis can run using stored research predictions; new rows cannot be predicted yet.',
    'alert.notReady': 'Model artifacts and reference outputs are not available yet.',
    'alert.analysisDone': 'Analysis complete. Review the model mode, AHP weight source, and interpretation limits before acting on the results.',
    'alert.selectFileFirst': 'Please select a CSV or XLSX file first.',
    'alert.fileValid': 'File is valid and preview generated. Click Run Analysis to proceed.',
    'alert.resetAhp': 'AHP weights have been reset to Baseline Profile v1.0.',
    'overview.eyebrow': 'OVERVIEW',
    'overview.title': 'Analysis Summary',
    'overview.desc': 'Metrics will populate automatically once data is processed.',
    'metric.totalLabel': 'Total Observations',
    'metric.totalSub': 'Processed observations',
    'metric.failLabel': 'Predicted Failure',
    'metric.failSub': 'Random Forest · class 1',
    'metric.normalLabel': 'Predicted Normal',
    'metric.normalSub': 'Random Forest · class 0',
    'metric.candLabel': 'TOPSIS Alternatives',
    'metric.candSub': 'Predicted class 1 only',
    'metric.crSubDefault': 'Weighting consistency',
    'mode.liveResult': 'Live model prediction',
    'mode.researchResult': 'Verified research dataset',
    'step1.eyebrow': 'STEP 01',
    'step1.title': 'Machine Observation Data Input',
    'step1.desc': 'Upload a CSV/XLSX file, enter data manually, or run the research test set. Actual labels are optional.',
    'step1.tag': 'Input Data',
    'input.tabUpload': 'Upload File',
    'input.tabManual': 'Manual Input',
    'input.tabDemo': 'Research Test Data',
    'upload.title': 'Select a CSV or Excel (XLSX) file',
    'upload.sub': 'Max 8 MB · XLSX uses the first sheet · Machine failure column is optional',
    'upload.hint': '<strong>Required columns:</strong> Type (L/M/H) · Air temperature [K] · Process temperature [K] · Rotational speed [rpm] · Torque [Nm] · Tool wear [min]. UDI/Asset ID is optional. Machine failure is only used for evaluation metrics, not as a prediction feature.',
    'upload.validateBtn': 'Validate & Preview',
    'upload.analyzeBtn': 'Run Analysis',
    'upload.templateLink': 'Download CSV Template',
    'upload.previewEmpty': 'No preview rows.',
    'upload.previewSuccess': 'Validation passed',
    'upload.previewRows': 'rows',
    'upload.hasActual': 'Actual label found',
    'upload.noActual': 'No actual label',
    'upload.detectedCols': 'Detected columns:',
    'manual.udi': 'UDI / Machine ID',
    'manual.optional': 'Optional',
    'manual.udiPlaceholder': 'Example: M001',
    'manual.addBtn': 'Add to List',
    'manual.clearBtn': 'Clear List',
    'manual.empty': 'No observations added yet.',
    'manual.analyzeBtn': 'Analyze Manual Batch',
    'manual.hint': 'Provide at least two observations predicted to fail so TOPSIS can compute priority rankings.',
    'manual.limitErr': 'Manual input is limited to 500 observations per batch.',
    'manual.invalidErr': 'Enter valid numeric values for all five sensors before adding a row.',
    'manual.removeBtn': 'Remove',
    'manual.removeAria': 'Remove row',
    'demo.title': 'AI4I 2020 Test Set · 2,000 Observations',
    'demo.desc': 'Uses a stratified 80:20 split with random_state 42. Used to re-test the model pipeline and compare results against the Excel reference.',
    'demo.analyzeBtn': 'Run Test Data Analysis',
    'progress.text': 'Processing validation, Random Forest, AHP, and TOPSIS…',
    'step2.eyebrow': 'STEP 02',
    'step2.title': 'Random Forest Classification',
    'step2.desc': 'All observations are displayed. Pfailure is supporting information only, not a TOPSIS criterion weight.',
    'rf.tableTitle': 'All Prediction Results',
    'rf.searchPlaceholder': 'Search UDI / status…',
    'rf.filterAll': 'All predictions',
    'rf.filterFail': 'Predicted failure',
    'rf.filterNormal': 'Predicted normal',
    'rf.empty': 'No data processed yet.',
    'rf.noMatch': 'No matching rows found.',
    'rf.source': 'Source',
    'rf.pipelineModel': 'Model pipeline',
    'rf.notebookOut': 'Notebook output',
    'rf.labeledData': 'Labeled data',
    'rf.notAvail': 'Not available',
    'rf.predFail': 'Predicted failure',
    'rf.predNormal': 'Predicted normal',
    'rf.statusFail': 'Predicted failure',
    'rf.statusNormal': 'Predicted normal',
    'th.prediction': 'Prediction',
    'th.actual': 'Actual',
    'th.rank': 'Rank',
    'actual.fail': 'Failure',
    'actual.normal': 'Normal',
    'step3.eyebrow': 'STEP 03',
    'step3.title': 'AHP Criteria Weighting',
    'step3.desc': 'Use the research Baseline Profile v1.0 or configure AHP weights and pairwise matrix manually.',
    'ahp.tabDefault': 'Baseline Profile v1.0 (Default)',
    'ahp.tabWeights': 'Set Direct Weights (%)',
    'ahp.tabMatrix': 'Set Pairwise Matrix (Saaty)',
    'ahp.weightsEditorTitle': 'Manual Criteria Weight Settings',
    'ahp.equalBtn': 'Equalize (20%)',
    'ahp.rawTotalLabel': 'Raw Total:',
    'ahp.autoNormHint': 'Automatically normalized to 100% for TOPSIS calculation',
    'ahp.reapplyBtn': 'Apply & Recalculate TOPSIS',
    'ahp.resetBtn': 'Reset to Baseline Profile v1.0',
    'ahp.priorityWeightsTitle': 'Criteria Priority Weights',
    'ahp.lambdaLabel': 'λ Max',
    'ahp.detailsSummary': 'View normalized matrix and AHP components',
    'ahp.normMatrixTitle': 'Normalized Matrix',
    'ahp.lambdaEachTitle': 'A × w and λ per Criterion',
    'ahp.matrixTitleEdit': 'Pairwise Comparison Matrix · Edit Mode',
    'ahp.matrixTitleFixed': 'Pairwise Comparison Matrix · Fixed',
    'ahp.matrixBadgeSaaty': 'Saaty Scale 1/9 – 9',
    'ahp.matrixBadgeFixed': 'Read-only',
    'ahp.matrixHintEdit': 'Modify the upper triangle values (row compared to column). The lower triangle updates automatically as reciprocals (1/x).',
    'ahp.matrixHintFixed': 'This matrix serves as the research baseline profile. Use the tabs above to customize weights or pairwise ratios manually.',
    'ahp.bannerDefault': 'AHP Baseline Profile v1.0 is locked for reproducibility. Pairwise judgments were defined by the researcher informed by literature, <strong>not copied verbatim from a single paper</strong>. CR validates internal matrix consistency.',
    'ahp.bannerWeights': '<strong>Direct Weights Mode:</strong> Adjust C1–C5 weights directly using sliders or numbers. Values automatically normalize to 100% for TOPSIS ranking.',
    'ahp.bannerMatrix': '<strong>Pairwise Matrix Mode:</strong> Adjust Saaty comparisons (1/9 – 9). Ensure Consistency Ratio <strong>CR ≤ 0.10</strong> for valid TOPSIS ranking.',
    'ahp.statusLocked': 'Baseline profile locked',
    'ahp.statusManualWeights': 'Custom direct weights',
    'ahp.statusMatrixOk': 'Custom matrix consistent',
    'ahp.statusMatrixBad': 'Inconsistent (CR > 0.10)',
    'ahp.crDefaultOk': 'CR ≤ 0.10: matrix is mathematically consistent. Weights represent the literature-informed research baseline profile rather than weights copied from one paper or expert elicitation.',
    'ahp.crBad': 'CR > 0.10: pairwise comparison matrix is inconsistent! Adjust comparisons before running TOPSIS.',
    'ahp.crWeights': 'Weights set directly and normalized (Σw = 1.0). Ratio matrix is perfectly consistent (CR = 0.0000).',
    'ahp.crMatrixOk': 'CR ≤ 0.10: custom pairwise matrix is consistent and ready for TOPSIS ranking.',
    'ahp.metricConsistentDefault': 'Consistent · baseline v1.0',
    'ahp.metricConsistentWeights': 'Consistent · direct weights',
    'ahp.metricConsistentMatrix': 'Consistent · custom matrix',
    'ahp.metricInconsistent': 'Inconsistent (CR > 0.10)',
    'ahp.inconsistentAlert': 'AHP matrix is inconsistent (CR={cr} > 0.10). Adjust comparisons in Step 03 first.',
    'step4.eyebrow': 'STEP 04',
    'step4.title': 'TOPSIS Priority Ranking',
    'step4.desc': 'Ranks observations predicted to fail by Random Forest.',
    'topsis.altUnit': 'alternatives',
    'topsis.note': '<strong>Note:</strong> Vi is a relative preference index within the current batch — not failure probability or damage severity.',
    'topsis.top10Title': 'Top 10 Highest Priorities',
    'topsis.byVi': 'Ordered by Vi score',
    'topsis.emptyChart': 'No TOPSIS results yet.',
    'topsis.noChart': 'Fewer than two predicted-failure alternatives; TOPSIS ranking was not computed.',
    'topsis.tableTitle': 'Full TOPSIS Ranking',
    'topsis.searchPlaceholder': 'Search UDI…',
    'topsis.filterAll': 'All alternatives',
    'topsis.filterFail': 'Actual failure',
    'topsis.filterNormal': 'Actual normal',
    'topsis.filterTitleOn': 'Filter by actual label',
    'topsis.filterTitleOff': 'Unavailable because new data has no actual label',
    'topsis.viewAll': 'All',
    'topsis.emptyTable': 'No ranked alternatives yet.',
    'topsis.noTableMatch': 'No matching alternatives to display.',
    'topsis.detailsSummary': 'TOPSIS calculation details',
    'topsis.idealPosTitle': 'Positive Ideal Solution (A+)',
    'topsis.idealNegTitle': 'Negative Ideal Solution (A−)',
    'topsis.normWeightedTitle': 'Normalized & Weighted Matrices',
    'topsis.criteriaDirTitle': 'Criteria Directions',
    'topsis.criteriaDirPre': 'C1 Air Temperature    — Benefit\nC2 Process Temp.      — Benefit\nC3 Rotational Speed   — Cost\nC4 Torque             — Benefit\nC5 Tool Wear          — Benefit\n\nPfailure is not a TOPSIS criterion.',
    'topsis.detailNote': 'Showing first 10 rows; Excel export contains the full ranking.',
    'topsis.rankPrefix': 'Rank',
    'step5.eyebrow': 'STEP 05',
    'step5.title': 'Manual vs System Verification',
    'step5.desc': 'Compares system results against 111 manual workbook alternatives by UDI.',
    'step5.tag': 'End-to-end · 111 vs 113',
    'compare.sameTitle': 'TOPSIS Reproduction Test — Identical Input',
    'compare.sameDesc': 'Compares 111 Excel and Python alternatives using identical input. Verifies formula equivalence, not RF performance.',
    'compare.sameUnit': 'matching ranks',
    'compare.sameDiffPrefix': 'Max Vi difference:',
    'compare.sameNotAvail': 'Not available yet',
    'compare.sameNotAvailDesc': 'Verification file not available.',
    'compare.statusLabel': 'Status',
    'compare.waiting': 'Waiting for research test data',
    'compare.notAvailBatch': 'Unavailable for this batch',
    'compare.notAvailMsg': 'Manual comparison is only displayed for the research test batch.',
    'compare.defaultWarning': 'Active only on the matching research test dataset. Cross-set comparison is not a classification accuracy metric.',
    'compare.backendWarning': 'Comparison between 111 manual alternatives and the latest RF output is an end-to-end comparison across two alternative sets. Absolute ranks and Vi can shift when candidate sets differ; this is not a classification accuracy metric. Exact AHP/TOPSIS formula equivalence is verified separately on identical inputs.',
    'compare.tableTitle': 'Full UDI Comparison',
    'compare.filterAll': 'All statuses',
    'compare.filterSame': 'Same rank',
    'compare.filterDiff': 'Different rank',
    'compare.filterManual': 'Manual only',
    'compare.filterSystem': 'System only',
    'compare.searchPlaceholder': 'Search UDI…',
    'compare.empty': 'Run analysis on the research test dataset.',
    'compare.emptyFilter': 'No UDI matches this filter.',
    'compare.emptyWait': 'Comparison not available yet.',
    'compare.top20Title': 'Top 20 Overlap',
    'compare.bottom5Title': 'Bottom 5 Overlap',
    'compare.statManual': 'Manual alternatives',
    'compare.statSystem': 'System alternatives',
    'compare.statCommon': 'Common UDI',
    'compare.statAgree': 'Exact rank match in overlap',
    'compare.statManualOnly': 'Manual only',
    'compare.statSystemOnly': 'System only',
    'compare.statJaccard': 'Jaccard similarity',
    'compare.overlapTop20': 'Common UDI in Top 20:',
    'compare.overlapBot5': 'Common UDI in Bottom 5:',
    'compare.of': 'of',
    'compare.badgeSame': 'RANK MATCH',
    'compare.badgeDiff': 'RANK DIFFERS',
    'compare.badgeManual': 'NOT IN SYSTEM',
    'compare.badgeSystem': 'SYSTEM ONLY',
    'th.rankManual': 'Manual Rank',
    'th.rankSystem': 'System Rank',
    'th.viSystem': 'System Vi',
    'th.rankDiff': 'Rank Diff',
    'step6.eyebrow': 'STEP 06',
    'step6.title': 'Classification & Ranking Evaluation',
    'step6.desc': 'Metrics are displayed only when the dataset includes actual Machine failure labels.',
    'eval.empty': 'No evaluation yet. Datasets without actual labels do not produce performance metrics.',
    'eval.noActual': 'Actual Machine failure labels are unavailable. Classification metrics and Precision@K/Recall@K are not computed for this batch.',
    'eval.thFailTopK': 'Actual failures Top-K',
    'eval.thRecallAll': 'Recall@K · all data',
    'eval.thRecallCand': 'Recall@K · candidates',
    'eval.hint': 'Precision@K = actual failures in Top-K / K. Overall Recall@K divides by all actual failures in the batch. Candidate Recall@K divides by actual failures that passed RF filtering.',
    'method.eyebrow': 'METHODOLOGY',
    'method.title': 'Pipeline & Calculation Basis',
    'method.desc': 'Analytical workflow implemented in this decision support system.',
    'method.flow1': 'Classifies machine failure status from Type and five sensor parameters. Class 1 predictions filter TOPSIS candidate alternatives.',
    'method.flow2': 'Determines relative criteria weights via pairwise comparisons and validates consistency using Consistency Ratio (CR).',
    'method.flow3': 'Computes distance of each alternative to positive and negative ideal solutions, ranking highest Vi scores as top maintenance priorities.',
    'method.varTitle': 'Random Forest Variables',
    'method.varDesc': 'Type (L/M/H), Air temperature [K], Process temperature [K], Rotational speed [rpm], Torque [Nm], Tool wear [min]. UDI/Product ID is not a predictor; Machine failure is only for evaluation.',
    'method.critTitle': 'TOPSIS Criteria',
    'method.critDesc': 'C1 Air Temperature (Benefit), C2 Process Temperature (Benefit), C3 Rotational Speed (Cost), C4 Torque (Benefit), C5 Tool Wear (Benefit). Raw sensor values are used without extra standardization.',
    'method.expTitle': 'Experiment Parameters',
    'method.expDesc': 'AI4I 2020: 10,000 synthetic observations; stratified 80:20 split; random_state 42; SMOTENC applied strictly on training data; class 1 threshold if Pfailure > 0.50.',
    'method.limitTitle': 'Interpretation Limits',
    'method.limitDesc': 'The model classifies failure status, not Remaining Useful Life (RUL). Vi is a relative priority index within the current batch — not failure probability or damage severity.',
    'method.warning': 'The RF model is trained on synthetic AI4I 2020 data. Performance on real industrial machinery is unvalidated and does not replace technician inspection or safety protocols.',
    'export.title': 'Export Analysis Results',
    'export.desc': 'Download the complete Excel workbook or predictions, rankings, and comparison tables in CSV format.',
    'export.xlsx': 'Full Excel',
    'export.rankingCsv': 'Ranking CSV',
    'export.predCsv': 'Predictions CSV',
    'export.compareCsv': 'Comparison CSV',
    'footer.left': 'SPK Predictive Maintenance Priority · AI4I 2020',
    'footer.right': 'Research prototype · not an industrial machine diagnostic system.',
    'unit.rows': 'rows',
    'page.label': 'Page',
    'page.of': 'of',
    'err.requestFailed': 'Request could not be processed.'
  }
};

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.id && I18N.id[key]) || key;
}

const esc = (v) => String(v ?? '—').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const localeTag = () => currentLang === 'en' ? 'en-US' : 'id-ID';
const fmt = (x, d = 4) => (x === null || x === undefined || !Number.isFinite(Number(x)))
  ? '—' : Number(x).toLocaleString(localeTag(), {minimumFractionDigits:d, maximumFractionDigits:d});
const num = (x) => Number(x ?? 0).toLocaleString(localeTag());
const pct = (x, d = 2) => x === null || x === undefined ? '—' : `${fmt(Number(x) * 100, d)}%`;

function showToast(message, kind = 'info') {
  const container = $('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${kind}`;
  const iconSvg = kind === 'success'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><polyline points="20 6 9 17 4 12"/></svg>`
    : kind === 'warning'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
  toast.innerHTML = `<span class="toast-icon">${iconSvg}</span><span>${esc(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function showAlert(message, kind = 'info', silentToast = false) {
  $('globalAlert').textContent = message;
  $('globalAlert').className = `alert alert-${kind}`;
  if (!silentToast) showToast(message, kind);
}

function setBusy(on) {
  $('progress').classList.toggle('hidden', !on);
  ['validateUpload', 'analyzeUpload', 'analyzeManual', 'analyzeDemo'].forEach((id) => {
    if ($(id)) $(id).disabled = on || (id === 'analyzeManual' && !manualRows.length);
  });
}

async function api(url, options = {}) {
  const response = await fetch(url, options);
  let body;
  try { body = await response.json(); } catch { body = {detail: await response.text()}; }
  if (!response.ok) throw new Error(body.detail || t('err.requestFailed'));
  return body;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.title = t('pageTitle');
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });
  if ($('criteriaDirections')) {
    $('criteriaDirections').textContent = t('topsis.criteriaDirPre');
  }
  const activeLink = document.querySelector('.sidebar-nav .nav-item.active');
  const breadcrumb = $('breadcrumbLabel');
  if (breadcrumb && activeLink) {
    const label = activeLink.querySelector('.nav-text')?.textContent?.trim();
    if (label) breadcrumb.textContent = label;
  }
}

function setLanguage(lang) {
  currentLang = lang === 'en' ? 'en' : 'id';
  localStorage.setItem('spk_lang', currentLang);
  applyTranslations();
  if (lastStatusData) renderStatusView(lastStatusData, true);
  if (ahpCurrentResult) renderAHP(ahpCurrentResult);
  if (ahpMode === 'weights' && customAhpWeights) renderWeightsEditor();
  renderManualBatch();
  if (lastValidationResult) renderUploadPreview(lastValidationResult);
  if (current) {
    renderResults(current, true);
  } else {
    $('topsisCount').textContent = `— ${t('topsis.altUnit')}`;
    if (lastStatusData) renderSameInput(lastStatusData.same_input_verification);
  }
}

function switchTabs() {
  document.querySelectorAll('.input-tabs:not(.ahp-mode-tabs) .tab').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.input-tabs:not(.ahp-mode-tabs) .tab').forEach((x) => x.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((x) => x.classList.remove('active'));
      button.classList.add('active');
      $(button.dataset.tab).classList.add('active');
    });
  });
}

function setupSidebar() {
  const sidebar = $('sidebar');
  const toggleBtn = $('sidebarToggle');
  const mobileBtn = $('mobileMenuBtn');

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
  }

  if (mobileBtn && sidebar) {
    let overlay = document.querySelector('.mobile-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'mobile-overlay hidden';
      document.body.appendChild(overlay);
    }
    const closeMobile = () => {
      sidebar.classList.remove('mobile-open');
      overlay.classList.add('hidden');
    };
    mobileBtn.addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
      overlay.classList.toggle('hidden', !sidebar.classList.contains('mobile-open'));
    });
    overlay.addEventListener('click', closeMobile);
    document.querySelectorAll('.sidebar-nav .nav-item').forEach((item) => {
      item.addEventListener('click', () => {
        if (window.innerWidth <= 900) closeMobile();
      });
    });
  }

  const sectionIds = ['overview-section', 'input-section', 'rf-section', 'ahp-section', 'topsis-section', 'compare-section', 'evaluation-section', 'method-section', 'export-section'];
  window.addEventListener('scroll', () => {
    let currentId = '';
    const scrollPos = window.scrollY + 140;
    sectionIds.forEach((id) => {
      const el = $(id);
      if (el && el.offsetTop <= scrollPos) {
        currentId = id;
      }
    });
    if (currentId) {
      document.querySelectorAll('.sidebar-nav .nav-item').forEach((link) => {
        const target = link.getAttribute('data-nav') || link.getAttribute('href')?.replace('#', '');
        link.classList.toggle('active', target === currentId);
      });
      const activeLink = document.querySelector('.sidebar-nav .nav-item.active');
      const breadcrumb = $('breadcrumbLabel');
      if (breadcrumb && activeLink) {
        const label = activeLink.querySelector('.nav-text')?.textContent?.trim() || '';
        if (label) breadcrumb.textContent = label;
      }
    }
  }, { passive: true });
}

function renderStatusView(status, silentToast = false) {
  const readyForResearch = status.research_reference_ready;
  const modelReady = status.model_ready;
  $('systemBadge').textContent = modelReady
    ? t('status.liveReady')
    : (readyForResearch ? t('status.researchReady') : t('status.notReady'));
  $('systemBadge').className = `status-pill ${modelReady ? 'good' : (readyForResearch ? 'warning' : 'bad')}`;
  $('modelName').textContent = status.model_name || 'RF-SMOTENC';
  $('modelVersion').textContent = modelReady
    ? `${t('hero.versionPrefix')} ${status.model_version || t('hero.versionMetaFallback')}`
    : `${num(status.research_reference_rows)} ${t('hero.savedRefsSuffix')}`;

  if (modelReady) {
    if (!current) $('activeMode').textContent = t('hero.modeLiveInput');
    showAlert(t('alert.liveReady'), 'success', silentToast);
  } else if (readyForResearch) {
    if (!current) $('activeMode').textContent = t('hero.modeResearch');
    showAlert(t('alert.researchReady'), 'warning', silentToast);
  } else {
    if (!current) $('activeMode').textContent = t('hero.modeWaiting');
    showAlert(status.model_error || t('alert.notReady'), 'warning', silentToast);
  }
}

async function refreshStatus() {
  try {
    const status = await api('/api/health');
    lastStatusData = status;
    renderStatusView(status, false);
    const ahp = await api('/api/ahp/default');
    defaultAhpResult = ahp;
    if (ahpMode === 'default' || !ahpMatrix) {
      ahpMatrix = ahp.matrix.map((row) => [...row]);
      renderAHP(ahp);
    }
    renderSameInput(status.same_input_verification);
  } catch (error) {
    $('systemBadge').textContent = t('status.offline');
    $('systemBadge').className = 'status-pill bad';
    showAlert(error.message, 'warning');
  }
}

function fmtSaaty(v) {
  const rounded = Math.round(v);
  if (rounded >= 1 && Math.abs(v - rounded) < 1e-6) return String(rounded);
  for (let k = 2; k <= 9; k++) {
    if (Math.abs(v - (1 / k)) < 1e-6) return `1/${k}`;
  }
  return fmt(v, 3);
}

function setAhpMode(mode) {
  ahpMode = mode;
  document.querySelectorAll('.ahp-mode-tabs .tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.ahpMode === mode);
  });
  if (mode === 'default') {
    customAhpWeights = null;
    if (defaultAhpResult) {
      ahpMatrix = defaultAhpResult.matrix.map((row) => [...row]);
      renderAHP(defaultAhpResult);
    }
  } else if (mode === 'weights') {
    const baseWeights = (ahpCurrentResult?.weights || defaultAhpResult?.weights || [0.0815, 0.0815, 0.1491, 0.2499, 0.4379]);
    if (!customAhpWeights) {
      customAhpWeights = baseWeights.map((w) => Number((w * 100).toFixed(2)));
    }
    renderWeightsEditor();
    recalcFromWeights();
  } else if (mode === 'matrix') {
    customAhpWeights = null;
    if (ahpMatrix) {
      recalcFromMatrix();
    }
  }
  updateAhpUIState();
}

function updateAhpUIState() {
  const isDefault = ahpMode === 'default';
  const isWeights = ahpMode === 'weights';
  const isMatrix = ahpMode === 'matrix';

  if ($('ahpMatrixContainer')) $('ahpMatrixContainer').classList.toggle('hidden', isWeights);
  if ($('ahpWeightsContainer')) $('ahpWeightsContainer').classList.toggle('hidden', !isWeights);
  if ($('resetAhpBtn')) $('resetAhpBtn').classList.toggle('hidden', isDefault);
  if ($('reapplyAhpBtn')) {
    $('reapplyAhpBtn').classList.toggle('hidden', !lastAnalysisAction);
    $('reapplyAhpBtn').disabled = !lastAnalysisAction || (ahpCurrentResult && !ahpCurrentResult.consistent);
  }

  if ($('ahpMatrixTitle')) {
    $('ahpMatrixTitle').textContent = isMatrix ? t('ahp.matrixTitleEdit') : t('ahp.matrixTitleFixed');
  }
  if ($('ahpMatrixBadge')) {
    $('ahpMatrixBadge').textContent = isMatrix ? t('ahp.matrixBadgeSaaty') : t('ahp.matrixBadgeFixed');
  }
  if ($('ahpMatrixHint')) {
    $('ahpMatrixHint').textContent = isMatrix ? t('ahp.matrixHintEdit') : t('ahp.matrixHintFixed');
  }
  if ($('ahpBanner')) {
    if (isDefault) {
      $('ahpBanner').className = 'alert alert-warning compact';
      $('ahpBanner').innerHTML = t('ahp.bannerDefault');
    } else if (isWeights) {
      $('ahpBanner').className = 'alert alert-info compact';
      $('ahpBanner').innerHTML = t('ahp.bannerWeights');
    } else {
      $('ahpBanner').className = 'alert alert-info compact';
      $('ahpBanner').innerHTML = t('ahp.bannerMatrix');
    }
  }
}

function renderWeightsEditor() {
  const editor = $('ahpWeightsEditor');
  if (!editor || !customAhpWeights) return;
  const total = customAhpWeights.reduce((a, b) => a + (Number(b) > 0 ? Number(b) : 0), 0);
  editor.innerHTML = AHP_CRITERIA.map((c, i) => {
    const val = customAhpWeights[i];
    const normPct = total > 0 ? (val / total) * 100 : 20;
    return `
      <div class="ahp-w-row">
        <div class="ahp-w-head">
          <strong>${c.code} · ${esc(c.label)}</strong>
          <span class="ahp-w-dir">${esc(c.dir)}</span>
        </div>
        <div class="ahp-w-controls">
          <input type="range" min="1" max="100" step="0.5" value="${Math.min(100, Math.max(1, val))}" data-w-idx="${i}" data-w-type="range" aria-label="${c.code}" />
          <input type="number" min="0.1" max="1000" step="0.1" value="${val}" data-w-idx="${i}" data-w-type="num" aria-label="${c.code}" />
          <span class="ahp-w-norm" id="ahpNormPct_${i}">${fmt(normPct, 2)}%</span>
        </div>
      </div>`;
  }).join('');

  if ($('ahpRawTotal')) {
    $('ahpRawTotal').textContent = `${fmt(total, 1)}%`;
  }

  editor.querySelectorAll('input').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.wIdx);
      const raw = parseFloat(e.target.value);
      if (!Number.isFinite(raw) || raw <= 0) return;
      customAhpWeights[idx] = raw;
      const siblingType = e.target.dataset.wType === 'range' ? 'num' : 'range';
      const sibling = editor.querySelector(`input[data-w-idx="${idx}"][data-w-type="${siblingType}"]`);
      if (sibling) sibling.value = siblingType === 'range' ? Math.min(100, Math.max(1, raw)) : raw;

      const curTotal = customAhpWeights.reduce((a, b) => a + (Number(b) > 0 ? Number(b) : 0), 0);
      if ($('ahpRawTotal')) $('ahpRawTotal').textContent = `${fmt(curTotal, 1)}%`;
      AHP_CRITERIA.forEach((_, k) => {
        const el = $(`ahpNormPct_${k}`);
        if (el && curTotal > 0) el.textContent = `${fmt((customAhpWeights[k] / curTotal) * 100, 2)}%`;
      });

      clearTimeout(ahpWeightsTimer);
      ahpWeightsTimer = setTimeout(() => recalcFromWeights(), 120);
    });
  });
}

async function recalcFromMatrix() {
  try {
    const res = await api('/api/ahp/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matrix: ahpMatrix })
    });
    renderAHP(res);
  } catch (error) {
    showAlert(error.message, 'warning');
  }
}

async function recalcFromWeights() {
  if (!customAhpWeights || customAhpWeights.some((w) => !Number.isFinite(w) || w <= 0)) return;
  try {
    const res = await api('/api/ahp/weights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weights: customAhpWeights })
    });
    renderAHP(res);
  } catch (error) {
    showAlert(error.message, 'warning');
  }
}

function renderAHP(result) {
  ahpCurrentResult = result;
  ahpMatrix = result.matrix ? result.matrix.map((r) => [...r]) : ahpMatrix;
  const codes = ['C1', 'C2', 'C3', 'C4', 'C5'];
  const labels = ['Air temp.', 'Process temp.', 'Rotational speed', 'Torque', 'Tool wear'];
  const isEditableMatrix = ahpMode === 'matrix';

  let html = '<table class="matrix"><thead><tr><th></th>' + codes.map((x) => `<th>${x}</th>`).join('') + '</tr></thead><tbody>';
  for (let i = 0; i < 5; i++) {
    html += `<tr><th>${codes[i]}</th>`;
    for (let j = 0; j < 5; j++) {
      if (i === j) {
        html += '<td class="diag">1</td>';
      } else if (isEditableMatrix && i < j) {
        const cur = Number(ahpMatrix[i][j]);
        const hasExact = SAATY_VALUES.some((opt) => Math.abs(opt.val - cur) < 1e-6);
        const optionsHtml = (hasExact ? SAATY_VALUES : [{ val: cur, label: fmt(cur, 3) }, ...SAATY_VALUES])
          .map((opt) => `<option value="${opt.val}" ${Math.abs(opt.val - cur) < 1e-6 ? 'selected' : ''}>${opt.label}</option>`)
          .join('');
        html += `<td><select data-i="${i}" data-j="${j}" aria-label="${codes[i]} vs ${codes[j]}">${optionsHtml}</select></td>`;
      } else {
        const cls = i > j ? 'recip' : '';
        html += `<td class="${cls}">${isEditableMatrix ? fmtSaaty(ahpMatrix[i][j]) : fmt(ahpMatrix[i][j], 4)}</td>`;
      }
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  $('ahpMatrix').innerHTML = html;

  if (isEditableMatrix) {
    $('ahpMatrix').querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const i = Number(e.target.dataset.i);
        const j = Number(e.target.dataset.j);
        const val = parseFloat(e.target.value);
        if (!Number.isFinite(val) || val <= 0) return;
        ahpMatrix[i][j] = val;
        ahpMatrix[j][i] = 1 / val;
        recalcFromMatrix();
      });
    });
  }

  const weights = result.weights || [];
  const maxWeight = Math.max(...weights, 1);
  $('weightBars').innerHTML = weights.map((weight, i) => `
    <div class="weight-row"><span title="${labels[i]}">${codes[i]}</span>
      <div class="weight-track"><div class="weight-fill" style="width:${Math.max(0, Math.min(100, weight * 100 / maxWeight))}%"></div></div>
      <strong>${pct(weight, 2)}</strong></div>`).join('');
  $('lambdaValue').textContent = fmt(result.lambda_max, 6);
  $('ciValue').textContent = fmt(result.ci, 6);
  $('riValue').textContent = fmt(result.ri, 2);
  $('crValue').textContent = fmt(result.cr, 6);

  if (ahpMode === 'default') {
    $('ahpStatus').textContent = t('ahp.statusLocked');
    $('ahpStatus').className = `status-pill ${result.consistent ? 'warning' : 'bad'}`;
    $('crNotice').textContent = result.consistent ? t('ahp.crDefaultOk') : t('ahp.crBad');
  } else if (ahpMode === 'weights') {
    $('ahpStatus').textContent = t('ahp.statusManualWeights');
    $('ahpStatus').className = 'status-pill good';
    $('crNotice').textContent = t('ahp.crWeights');
  } else {
    $('ahpStatus').textContent = result.consistent ? t('ahp.statusMatrixOk') : t('ahp.statusMatrixBad');
    $('ahpStatus').className = `status-pill ${result.consistent ? 'good' : 'bad'}`;
    $('crNotice').textContent = result.consistent ? t('ahp.crMatrixOk') : t('ahp.crBad');
  }

  $('crNotice').className = `alert compact ${result.consistent ? 'alert-info' : 'alert-warning'}`;
  $('ahpNormalized').textContent = JSON.stringify(result.normalized_matrix || [], null, 2);
  $('ahpLambda').textContent = JSON.stringify({A_times_w: result.aw, lambda_each: result.lambdas, lambda_max: result.lambda_max, CI: result.ci, RI: result.ri, CR: result.cr}, null, 2);
  $('metricCR').textContent = fmt(result.cr, 4);
  $('metricCRCaption').textContent = !result.consistent
    ? t('ahp.metricInconsistent')
    : (ahpMode === 'default'
      ? t('ahp.metricConsistentDefault')
      : (ahpMode === 'weights' ? t('ahp.metricConsistentWeights') : t('ahp.metricConsistentMatrix')));
  updateAhpUIState();
}

function renderUploadPreview(result) {
  const rows = result.preview || [];
  const cols = Object.keys(rows[0] || {});
  const previewTable = rows.length
    ? `<div class="table-wrap preview-table"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${cols.map((c) => `<td>${esc(row[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="muted">${t('upload.previewEmpty')}</p>`;
  $('uploadPreview').innerHTML = `<div class="preview-summary"><strong>${t('upload.previewSuccess')} · ${num(result.rows)} ${t('upload.previewRows')}</strong><span>${result.has_actual_label ? t('upload.hasActual') : t('upload.noActual')}</span></div>${previewTable}<p class="hint">${t('upload.detectedCols')} ${cols.map(esc).join(', ')}</p>`;
  $('uploadPreview').classList.remove('hidden');
}

async function validateUpload() {
  const file = $('fileInput').files[0];
  if (!file) { showAlert(t('alert.selectFileFirst'), 'warning'); return; }
  const form = new FormData(); form.append('file', file);
  $('validateUpload').disabled = true;
  try {
    const result = await api('/api/validate', {method:'POST', body:form});
    lastValidationResult = result;
    uploadValidated = true;
    $('analyzeUpload').disabled = false;
    renderUploadPreview(result);
    showAlert(t('alert.fileValid'), 'success');
  } catch (error) {
    lastValidationResult = null;
    uploadValidated = false;
    $('analyzeUpload').disabled = true;
    $('uploadPreview').classList.add('hidden');
    showAlert(error.message, 'warning');
  } finally { $('validateUpload').disabled = false; }
}

function ensureAhpConsistent() {
  if (ahpCurrentResult && !ahpCurrentResult.consistent) {
    showAlert(t('ahp.inconsistentAlert').replace('{cr}', fmt(ahpCurrentResult.cr, 4)), 'warning');
    $('ahp-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return false;
  }
  return true;
}

async function runUpload(scrollTarget = '#overview-section') {
  const file = $('fileInput').files[0];
  if (!file) { showAlert(t('alert.selectFileFirst'), 'warning'); return; }
  if (!ensureAhpConsistent()) return;
  if (!uploadValidated) {
    await validateUpload();
    if (!uploadValidated) return;
  }
  lastAnalysisAction = 'upload';
  const form = new FormData();
  form.append('file', file);
  if (ahpMode === 'weights' && customAhpWeights) {
    form.append('ahp_weights', JSON.stringify(customAhpWeights));
  } else {
    form.append('ahp_matrix', JSON.stringify(ahpMatrix));
  }
  await runRequest('/api/analyze/upload', form, false, scrollTarget);
}

async function runDemo(scrollTarget = '#overview-section') {
  if (!ensureAhpConsistent()) return;
  lastAnalysisAction = 'demo';
  const form = new FormData();
  if (ahpMode === 'weights' && customAhpWeights) {
    form.append('ahp_weights', JSON.stringify(customAhpWeights));
  } else {
    form.append('ahp_matrix', JSON.stringify(ahpMatrix));
  }
  await runRequest('/api/analyze/demo', form, false, scrollTarget);
}

async function runManual(scrollTarget = '#overview-section') {
  if (!ensureAhpConsistent()) return;
  lastAnalysisAction = 'manual';
  const payload = { rows: manualRows };
  if (ahpMode === 'weights' && customAhpWeights) {
    payload.ahp_weights = customAhpWeights;
  } else {
    payload.ahp_matrix = ahpMatrix;
  }
  await runRequest('/api/analyze/manual', payload, true, scrollTarget);
}

async function runRequest(url, body, isJson = false, scrollTarget = '#overview-section') {
  setBusy(true);
  try {
    const options = isJson
      ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}
      : {method:'POST', body};
    current = await api(url, options);
    renderResults(current);
    const targetEl = document.querySelector(scrollTarget);
    if (targetEl) targetEl.scrollIntoView({behavior:'smooth', block:'start'});
    showAlert(t('alert.analysisDone'), 'success');
  } catch (error) {
    showAlert(error.message, 'warning');
  } finally { setBusy(false); }
}

function renderResults(result, skipScroll = false) {
  const summary = result.summary;
  $('metricTotal').textContent = num(summary.input_rows);
  $('metricFail').textContent = num(summary.predicted_failed);
  $('metricNormal').textContent = num(summary.predicted_normal);
  $('metricCandidates').textContent = num(summary.candidate_count);
  const modeLabel = result.mode === 'MODEL_LIVE' ? t('mode.liveResult') : t('mode.researchResult');
  $('activeMode').textContent = modeLabel;
  $('analysisModeTag').textContent = modeLabel;
  $('metricCR').textContent = fmt(result.ahp.cr, 4);
  $('metricCRCaption').textContent = !result.ahp.consistent
    ? t('ahp.metricInconsistent')
    : (ahpMode === 'default'
      ? t('ahp.metricConsistentDefault')
      : (ahpMode === 'weights' ? t('ahp.metricConsistentWeights') : t('ahp.metricConsistentMatrix')));
  renderRF(result);
  renderAHP(result.ahp);
  renderRanking(result);
  renderComparison(result.comparison);
  renderSameInput(result.same_input_verification);
  renderEvaluation(result.evaluation);
  $('exportXlsx').disabled = false;
  $('exportRankingCsv').disabled = false;
  $('exportPredCsv').disabled = false;
  $('exportCompareCsv').disabled = !(result.comparison && result.comparison.available);
  $('exportXlsx').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.xlsx`; };
  $('exportRankingCsv').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.csv?kind=ranking`; };
  $('exportPredCsv').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.csv?kind=predictions`; };
  $('exportCompareCsv').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.csv?kind=comparison`; };
  if (!skipScroll) {
    $('export-section').scrollIntoView({behavior:'auto', block:'nearest'});
  }
}

function renderRF(result) {
  const evals = result.evaluation;
  const metrics = evals
    ? [
        ['Accuracy', pct(evals.accuracy)],
        ['Precision', pct(evals.precision)],
        ['Recall', pct(evals.recall)],
        ['F1-score', pct(evals.f1)],
        ['Balanced Accuracy', pct(evals.balanced_accuracy)]
      ]
    : [
        [t('rf.source'), result.mode === 'MODEL_LIVE' ? t('rf.pipelineModel') : t('rf.notebookOut')],
        ['Threshold', fmt(result.summary.threshold, 2)],
        [t('rf.labeledData'), t('rf.notAvail')],
        [t('rf.predFail'), num(result.summary.predicted_failed)],
        [t('rf.predNormal'), num(result.summary.predicted_normal)]
      ];
  $('rfMetrics').innerHTML = metrics.map(([key, value]) => `<div class="rf-mini"><span>${esc(key)}</span><strong>${esc(value)}</strong></div>`).join('');
  rfPage = 1; renderRFTable(result.predictions);
}

function renderRFTable(rows) {
  const query = $('rfSearch').value.trim().toLowerCase();
  const filter = $('rfFilter').value;
  const filtered = rows.filter((row) => {
    const dispStatus = row.Prediksi_RF === 1 ? t('rf.statusFail') : t('rf.statusNormal');
    const searchMatch = [row.UDI, row.Status_RF, dispStatus, row.Type].some((v) => String(v ?? '').toLowerCase().includes(query));
    return searchMatch && (filter === 'all' || String(row.Prediksi_RF) === filter);
  });
  $('rfCount').textContent = `${num(filtered.length)} ${t('unit.rows')}`;
  const page = pageItems(filtered, rfPage);
  $('rfTable').innerHTML = page.items.map((row) => {
    const dispStatus = row.Prediksi_RF === 1 ? t('rf.statusFail') : t('rf.statusNormal');
    const actualText = row['Machine failure'] === undefined
      ? '—'
      : (Number(row['Machine failure']) === 1 ? t('actual.fail') : t('actual.normal'));
    return `<tr>
      <td>${esc(row.UDI)}</td><td>${esc(row.Type)}</td><td>${fmt(row[COLS.air],1)}</td><td>${fmt(row[COLS.process],1)}</td>
      <td>${fmt(row[COLS.rpm],0)}</td><td>${fmt(row[COLS.torque],1)}</td><td>${fmt(row[COLS.wear],0)}</td>
      <td><span class="badge ${row.Prediksi_RF === 1 ? 'fail' : 'normal'}">${esc(dispStatus)}</span></td>
      <td>${pct(row.Pfailure)}</td><td>${actualText}</td></tr>`;
  }).join('') || `<tr><td colspan="10" class="empty-cell">${t('rf.noMatch')}</td></tr>`;
  renderPagination('rfPagination', filtered.length, rfPage, (p) => { rfPage = p; renderRFTable(rows); });
}

function pageItems(rows, page) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.max(1, Math.min(page, pages));
  const start = (safePage - 1) * PAGE_SIZE;
  return {items: rows.slice(start, start + PAGE_SIZE), pages, page: safePage};
}

function renderPagination(id, total, page, callback) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.max(1, Math.min(page, pages));
  $(id).innerHTML = `<span>${t('page.label')} ${safePage} ${t('page.of')} ${pages}</span><button type="button" ${safePage <= 1 ? 'disabled' : ''} data-page="${safePage-1}" aria-label="Prev">‹</button><button type="button" ${safePage >= pages ? 'disabled' : ''} data-page="${safePage+1}" aria-label="Next">›</button>`;
  $(id).querySelectorAll('button').forEach((button) => button.addEventListener('click', () => callback(Number(button.dataset.page))));
}

function formatRank(rank) {
  const r = Number(rank);
  if (r === 1) return `<span class="rank-badge rank-1" title="Top 1">1</span>`;
  if (r === 2) return `<span class="rank-badge rank-2" title="Top 2">2</span>`;
  if (r === 3) return `<span class="rank-badge rank-3" title="Top 3">3</span>`;
  return esc(rank);
}

function renderRanking(result) {
  const rows = result.ranking || [];
  const hasActual = rows.some((row) => row['Machine failure'] !== undefined && row['Machine failure'] !== null);
  $('rankFilter').disabled = !hasActual;
  if (!hasActual) $('rankFilter').value = 'all';
  $('rankFilter').title = hasActual ? t('topsis.filterTitleOn') : t('topsis.filterTitleOff');
  $('topsisCount').textContent = `${num(rows.length)} ${t('topsis.altUnit')}`;
  $('idealPos').textContent = JSON.stringify(result.topsis_summary.ideal_positive || [], null, 2);
  $('idealNeg').textContent = JSON.stringify(result.topsis_summary.ideal_negative || [], null, 2);
  const top = rows.slice(0, 10);
  $('topChart').innerHTML = top.map((row) => `<div class="bar-row"><span>${t('topsis.rankPrefix')} ${row.Rank}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(0,Math.min(100,Number(row.Vi)*100))}%"></div></div><strong>${fmt(row.Vi,4)}</strong></div>`).join('') || `<p class="muted">${t('topsis.noChart')}</p>`;
  const normalized = (result.topsis_summary.normalized_matrix || []).slice(0, 10);
  const weighted = (result.topsis_summary.weighted_matrix || []).slice(0, 10);
  $('matrixDetail').textContent = JSON.stringify({normalized_first_10:normalized, weighted_first_10:weighted, note:t('topsis.detailNote')}, null, 2);
  rankPage = 1; renderRankTable(rows);
}

function renderRankTable(rows) {
  const query = $('rankSearch').value.trim().toLowerCase();
  const filter = $('rankFilter').value;
  const view = $('rankView').value;
  let base = rows;
  if (view === 'top10') base = rows.slice(0, 10);
  if (view === 'top20') base = rows.slice(0, 20);
  if (view === 'bottom5') base = rows.slice(-5);
  const filtered = base.filter((row) => String(row.UDI).toLowerCase().includes(query) && (filter === 'all' || String(row['Machine failure']) === filter));
  $('rankCount').textContent = `${num(filtered.length)} ${t('unit.rows')}`;
  const page = pageItems(filtered, rankPage);
  $('rankTable').innerHTML = page.items.map((row) => {
    const actualText = row['Machine failure'] === undefined
      ? '—'
      : (Number(row['Machine failure']) === 1 ? t('actual.fail') : t('actual.normal'));
    return `<tr>
      <td>${formatRank(row.Rank)}</td><td>${esc(row.UDI)}</td><td>${esc(row.Type)}</td><td>${fmt(row[COLS.air],1)}</td><td>${fmt(row[COLS.process],1)}</td>
      <td>${fmt(row[COLS.rpm],0)}</td><td>${fmt(row[COLS.torque],1)}</td><td>${fmt(row[COLS.wear],0)}</td><td>${pct(row.Pfailure)}</td>
      <td>${fmt(row.D_plus,6)}</td><td>${fmt(row.D_minus,6)}</td><td><strong>${fmt(row.Vi,6)}</strong></td>
      <td>${actualText}</td></tr>`;
  }).join('') || `<tr><td colspan="13" class="empty-cell">${t('topsis.noTableMatch')}</td></tr>`;
  renderPagination('rankPagination', filtered.length, rankPage, (p) => { rankPage = p; renderRankTable(rows); });
}

function renderSameInput(result) {
  if (!result || !result.available) {
    $('sameInputRank').textContent = t('compare.sameNotAvail');
    $('sameInputDiff').textContent = result?.message || t('compare.sameNotAvailDesc');
    return;
  }
  $('sameInputRank').textContent = `${num(result.rank_same)}/${num(result.rank_total)}`;
  $('sameInputDiff').textContent = `${t('compare.sameDiffPrefix')} ${Number(result.max_vi_difference).toExponential(3)}`;
}

function renderComparison(comparison) {
  if (!comparison || !comparison.available) {
    $('compareStats').innerHTML = `<div class="compare-stat"><span>${t('compare.statusLabel')}</span><strong>${t('compare.notAvailBatch')}</strong></div>`;
    $('compareWarning').textContent = (currentLang === 'en' || !comparison?.message) ? t('compare.notAvailMsg') : comparison.message;
    $('compareTable').innerHTML = `<tr><td colspan="7" class="empty-cell">${t('compare.emptyWait')}</td></tr>`;
    $('topOverlap').textContent = '—'; $('bottomOverlap').textContent = '—'; $('compareCount').textContent = '';
    $('comparePagination').innerHTML = '';
    return;
  }
  const stats = [
    [t('compare.statManual'), num(comparison.manual_count)], [t('compare.statSystem'), num(comparison.system_count)],
    [t('compare.statCommon'), num(comparison.common_udi)], [t('compare.statAgree'), `${num(comparison.same_absolute_rank)} (${fmt(comparison.rank_agreement_pct,2)}%)`],
    [t('compare.statManualOnly'), num(comparison.manual_only)], [t('compare.statSystemOnly'), num(comparison.system_only)],
    [t('compare.statJaccard'), pct(comparison.jaccard_pct / 100)], ['Spearman', fmt(comparison.spearman,6)],
    ['Kendall τ', fmt(comparison.kendall,6)]
  ];
  $('compareStats').innerHTML = stats.map(([key,value]) => `<div class="compare-stat"><span>${esc(key)}</span><strong>${esc(value)}</strong></div>`).join('');
  $('compareWarning').textContent = currentLang === 'en' ? t('compare.backendWarning') : comparison.warning;
  $('topOverlap').innerHTML = `<p>${t('compare.overlapTop20')} <strong>${num(comparison.top20_overlap)} ${t('compare.of')} 20</strong></p>`;
  $('bottomOverlap').innerHTML = `<p>${t('compare.overlapBot5')} <strong>${num(comparison.bottom5_overlap)} ${t('compare.of')} 5</strong></p>`;
  comparePage = 1; renderCompareTable(comparison.table || []);
}

function translateCompareStatus(status) {
  if (!status) return '—';
  if (status.includes('SESUAI')) return t('compare.badgeSame');
  if (status.includes('BERBEDA')) return t('compare.badgeDiff');
  if (status.includes('TIDAK ADA DI SISTEM')) return t('compare.badgeManual');
  if (status.includes('HANYA ADA DI SISTEM')) return t('compare.badgeSystem');
  return status;
}

function renderCompareTable(rows) {
  const query = $('compareSearch').value.trim().toLowerCase();
  const filter = $('compareFilter').value;
  const filtered = rows.filter((row) => {
    const status = row.Status_Kesesuaian || '';
    const matchText = String(row.UDI).toLowerCase().includes(query);
    const matchFilter = filter === 'all' || (filter === 'same' && status.includes('SESUAI')) ||
      (filter === 'diff' && status.includes('BERBEDA')) || (filter === 'manual' && status.includes('TIDAK ADA DI SISTEM')) ||
      (filter === 'system' && status.includes('HANYA ADA DI SISTEM'));
    return matchText && matchFilter;
  });
  $('compareCount').textContent = `${num(filtered.length)} UDI`;
  const page = pageItems(filtered, comparePage);
  $('compareTable').innerHTML = page.items.map((row) => {
    const cls = row.Status_Kesesuaian?.includes('SESUAI') ? 'same' : row.Status_Kesesuaian?.includes('BERBEDA') ? 'diff' : 'missing';
    const rankDelta = row.Rank_Manual == null || row.Rank_Sistem == null ? '—' : fmt(Math.abs(row.Rank_Manual - row.Rank_Sistem),0);
    return `<tr><td>${esc(row.UDI)}</td><td>${esc(row.Rank_Manual ?? '—')}</td><td>${esc(row.Rank_Sistem ?? '—')}</td>
      <td>${fmt(row.Vi_Manual,6)}</td><td>${fmt(row.Vi_Sistem,6)}</td><td>${rankDelta}</td>
      <td><span class="badge ${cls}">${esc(translateCompareStatus(row.Status_Kesesuaian))}</span></td></tr>`;
  }).join('') || `<tr><td colspan="7" class="empty-cell">${t('compare.emptyFilter')}</td></tr>`;
  renderPagination('comparePagination', filtered.length, comparePage, (p) => { comparePage = p; renderCompareTable(rows); });
}

function renderEvaluation(evaluation) {
  if (!evaluation) {
    $('evaluationContent').innerHTML = `<div class="empty-state">${t('eval.noActual')}</div>`;
    return;
  }
  const values = [
    ['True Positive (TP)', evaluation.tp], ['False Positive (FP)', evaluation.fp], ['False Negative (FN)', evaluation.fn], ['True Negative (TN)', evaluation.tn],
    ['Accuracy', pct(evaluation.accuracy)], ['Precision', pct(evaluation.precision)], ['Recall', pct(evaluation.recall)], ['F1-score', pct(evaluation.f1)]
  ];
  const atK = evaluation.at_k || [];
  $('evaluationContent').innerHTML = `
    <div class="evaluation-grid">${values.map(([key,value]) => `<div><span>${esc(key)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>
    <div class="table-wrap at-k-table"><table><thead><tr><th>K</th><th>${t('eval.thFailTopK')}</th><th>Precision@K</th><th>${t('eval.thRecallAll')} (n=${num(evaluation.actual_failures_test)})</th><th>${t('eval.thRecallCand')} (n=${num(evaluation.actual_failures_candidates ?? 0)})</th></tr></thead>
    <tbody>${atK.map((row) => `<tr><td>${num(row.K)}</td><td>${num(row.actual_failures_top_k)}</td><td>${pct(row.precision_at_k)}</td><td>${pct(row.recall_at_k_all_test)}</td><td>${pct(row.recall_at_k_candidates)}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">${t('eval.hint')}</p>`;
}

function addManual() {
  if (manualRows.length >= 500) { showAlert(t('manual.limitErr'), 'warning'); return; }
  const row = {
    UDI: $('mUdi').value.trim() || `MANUAL-${String(manualRows.length + 1).padStart(4,'0')}`,
    Type: $('mType').value,
    [COLS.air]: Number($('mAir').value), [COLS.process]: Number($('mProcess').value),
    [COLS.rpm]: Number($('mRpm').value), [COLS.torque]: Number($('mTorque').value), [COLS.wear]: Number($('mWear').value)
  };
  const numbers = [row[COLS.air], row[COLS.process], row[COLS.rpm], row[COLS.torque], row[COLS.wear]];
  if (numbers.some((value) => !Number.isFinite(value)) || !['L','M','H'].includes(row.Type)) {
    showAlert(t('manual.invalidErr'), 'warning'); return;
  }
  manualRows.push(row); renderManualBatch();
  ['mUdi','mAir','mProcess','mRpm','mTorque','mWear'].forEach((id) => { $(id).value = ''; });
}

function renderManualBatch() {
  $('manualBatch').classList.toggle('empty', manualRows.length === 0);
  $('manualBatch').innerHTML = manualRows.length ? manualRows.map((row,index) => `
    <div class="batch-row"><span>${index+1}. ${esc(row.UDI)} · Type ${esc(row.Type)} · Air ${fmt(row[COLS.air],1)} K · Wear ${fmt(row[COLS.wear],0)} min</span>
      <button type="button" data-index="${index}" aria-label="${t('manual.removeAria')} ${index+1}">${t('manual.removeBtn')}</button></div>`).join('') : t('manual.empty');
  $('manualBatch').querySelectorAll('button').forEach((button) => button.addEventListener('click', () => {
    manualRows.splice(Number(button.dataset.index),1); renderManualBatch();
  }));
  $('analyzeManual').disabled = manualRows.length === 0;
}

$('refreshStatus').addEventListener('click', refreshStatus);
$('validateUpload').addEventListener('click', validateUpload);
$('analyzeUpload').addEventListener('click', () => runUpload('#overview-section'));
$('analyzeDemo').addEventListener('click', () => runDemo('#overview-section'));
$('analyzeManual').addEventListener('click', () => runManual('#overview-section'));
$('addManual').addEventListener('click', addManual);
$('clearManual').addEventListener('click', () => { manualRows = []; renderManualBatch(); });
document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
});
document.querySelectorAll('.ahp-mode-tabs .tab').forEach((btn) => {
  btn.addEventListener('click', () => setAhpMode(btn.dataset.ahpMode));
});
if ($('resetAhpBtn')) {
  $('resetAhpBtn').addEventListener('click', () => {
    setAhpMode('default');
    showAlert(t('alert.resetAhp'), 'info');
  });
}
if ($('equalWeightsBtn')) {
  $('equalWeightsBtn').addEventListener('click', () => {
    customAhpWeights = [20, 20, 20, 20, 20];
    renderWeightsEditor();
    recalcFromWeights();
  });
}
if ($('reapplyAhpBtn')) {
  $('reapplyAhpBtn').addEventListener('click', () => {
    if (!lastAnalysisAction) return;
    if (lastAnalysisAction === 'demo') runDemo('#topsis-section');
    else if (lastAnalysisAction === 'upload') runUpload('#topsis-section');
    else if (lastAnalysisAction === 'manual') runManual('#topsis-section');
  });
}
$('fileInput').addEventListener('change', () => { uploadValidated = false; lastValidationResult = null; $('analyzeUpload').disabled = true; $('uploadPreview').classList.add('hidden'); });
$('rfSearch').addEventListener('input', () => { rfPage = 1; if (current) renderRFTable(current.predictions); });
$('rfFilter').addEventListener('change', () => { rfPage = 1; if (current) renderRFTable(current.predictions); });
$('rankSearch').addEventListener('input', () => { rankPage = 1; if (current) renderRankTable(current.ranking); });
$('rankFilter').addEventListener('change', () => { rankPage = 1; if (current) renderRankTable(current.ranking); });
$('rankView').addEventListener('change', () => { rankPage = 1; if (current) renderRankTable(current.ranking); });
$('compareSearch').addEventListener('input', () => { comparePage = 1; if (current?.comparison?.available) renderCompareTable(current.comparison.table); });
$('compareFilter').addEventListener('change', () => { comparePage = 1; if (current?.comparison?.available) renderCompareTable(current.comparison.table); });

applyTranslations();
switchTabs();
setupSidebar();
refreshStatus();
