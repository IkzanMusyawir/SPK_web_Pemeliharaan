# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## Dashboard Satu Halaman Sistem Pendukung Keputusan Prioritas Pemeliharaan Prediktif Mesin Industri

**Metode penelitian:** Random Forest (RF), SMOTENC, Analytical Hierarchy Process (AHP), dan Technique for Order Preference by Similarity to Ideal Solution (TOPSIS)  
**Versi PRD:** 3.1 — Single source of truth eksperimen, artikel, dan dashboard  
**Bahasa antarmuka:** Bahasa Indonesia  
**Platform:** Website satu halaman (single-page dashboard)  
**Backend:** Python + FastAPI  
**Frontend:** HTML5 + CSS3 + JavaScript vanilla  
**Deployment target:** Ubuntu Server dengan Docker Compose dan Nginx

---

# 0. KEPUTUSAN PROYEK YANG DIKUNCI

Dokumen ini adalah acuan utama coding agent. Jangan menggunakan PRD lama yang mengarahkan ke Streamlit atau React untuk MVP ini.

1. **Notebook induk/final yang digunakan bersama oleh artikel dan sistem:** `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb`. Notebook ini menggabungkan training RF sesuai revisi metode dan validasi AHP/TOPSIS dari kerangka notebook teman. Hasil yang dijadikan sumber artikel dan dashboard harus berasal dari satu kali eksekusi notebook induk ini pada environment final.
2. **Notebook RF peneliti:** `RF_SMOTENC_REVISI(1).ipynb` menjadi sumber rujukan kode training/preprocessing/validasi RF yang digabungkan ke notebook induk.
3. **Notebook teman:** `SPK_Python_vs_Excel.ipynb` menjadi sumber rujukan struktur verifikasi hitungan Python terhadap Excel. Probabilitas RF lama dari workbook hanya digunakan sebagai pembanding historis, bukan prediksi final.
4. **Workbook manual pembanding:** `HITUNG MANUAL SPK.xlsx`. Sheet utama: `RF`, `AHP`, `TOPSIS`, `DATA_LATIH`, dan `PEMBAGIAN`.
5. **Artikel kerja:** `SPK KLP 8.md`. Angka artikel harus diperbarui dari output notebook induk final, bukan disalin dari hasil RF historis teman.
6. **Satu alur analisis operasional:** Input data → Random Forest → penyaringan prediksi kelas 1 → AHP → TOPSIS → peringkat prioritas.
7. **Label aktual `Machine failure` tidak wajib untuk data baru.** Kolom ini opsional dan hanya digunakan untuk evaluasi ketika memang tersedia, bukan sebagai fitur RF atau penyaring alternatif.
8. **Dashboard hanya satu halaman utama.** Bagian-bagian dashboard berupa section, tab, accordion, dan tabel dalam satu halaman, bukan aplikasi dengan banyak halaman navigasi.
9. **Perbandingan manual dan sistem harus dipisahkan menjadi dua pengujian:** (a) uji kesamaan rumus dengan input TOPSIS yang sama persis; (b) perbandingan end-to-end hasil Excel 111 alternatif dengan hasil pipeline RF terbaru yang menghasilkan 113 alternatif pada test set.
10. **Tidak boleh mengklaim bahwa 113/111 atau 107/111 adalah akurasi.** Jumlah alternatif, overlap UDI, kesesuaian peringkat, dan metrik klasifikasi adalah ukuran yang berbeda.
11. **Matriks AHP dari workbook dikunci sebagai Profil AHP Dasar v1.0; nilai perbandingan merupakan penetapan peneliti yang diinformasikan oleh literatur, bukan bobot numerik yang disalin langsung dari satu artikel.** Jangan menyebutnya sebagai penilaian pakar. Sistem boleh menyediakan profil tersebut untuk mereproduksi workbook, tetapi artikel final harus menggunakan penilaian pakar yang benar-benar diperoleh atau metodologi yang sudah disetujui dosen.

Jika file atau nilai sumber berbeda dari uraian ini, coding agent wajib berhenti pada fase audit, menunjukkan perbedaannya, dan meminta keputusan peneliti. Jangan mengubah angka secara diam-diam.

---

# 1. RINGKASAN PRODUK

Website merupakan alat bantu analisis untuk mengolah data kondisi operasional mesin. Sistem memprediksi status kegagalan pada setiap observasi dengan model Random Forest yang sudah dilatih, menyajikan probabilitas kegagalan sebagai informasi tambahan, memilih observasi dengan prediksi kelas 1, menghitung bobot lima kriteria melalui AHP, kemudian memeringkat kandidat menggunakan TOPSIS.

Website harus dapat dipakai untuk dua kebutuhan dalam satu antarmuka:

- **Kebutuhan penelitian:** memproses data uji AI4I 2020 yang memiliki label aktual, menampilkan metrik klasifikasi dan evaluasi ranking, mereproduksi perhitungan Excel, serta membandingkan hasil manual dan sistem.
- **Kebutuhan operasional/prototipe:** menerima data sensor baru melalui formulir atau unggahan CSV/Excel. Untuk data baru, label aktual tidak diperlukan; sistem tetap dapat menghasilkan prediksi RF dan ranking TOPSIS. Evaluasi berbasis label hanya ditampilkan ketika kolom aktual memang tersedia.

## 1.1 Batas interpretasi

- AI4I 2020 adalah dataset sintetis. Hasil penelitian bukan bukti bahwa model telah tervalidasi pada mesin industri nyata.
- RF mengklasifikasikan status kegagalan pada observasi; penelitian ini tidak memprediksi waktu menuju kegagalan atau Remaining Useful Life (RUL).
- TOPSIS menghasilkan indeks prioritas relatif di dalam kumpulan alternatif yang dianalisis. Nilai Vi bukan probabilitas kegagalan dan bukan ukuran tingkat keparahan kerusakan yang telah divalidasi.
- Sistem memberikan **saran urutan prioritas pemeriksaan**, bukan diagnosis komponen dan bukan perintah perbaikan otomatis.
- Probabilitas `Pfailure` dari RF hanya informasi pendukung; tidak menjadi kriteria keenam TOPSIS.

## 1.2 Sasaran MVP

- Dashboard berjalan sebagai website melalui browser.
- Input data dapat dilakukan dengan unggah CSV/XLSX atau input manual banyak baris.
- Seluruh hasil RF ditampilkan, baik prediksi normal maupun gagal.
- AHP menampilkan matriks, normalisasi, bobot, λmaks, CI, RI, dan CR.
- TOPSIS menampilkan semua alternatif, semua nilai Vi, dan peringkat.
- Hasil manual dan hasil sistem dapat dibandingkan berdasarkan UDI/ID alternatif.
- Pengguna dapat melihat top 10/top 20, bottom 5, dan seluruh baris.
- Hasil dapat diekspor ke Excel dan CSV.
- Sistem memiliki halaman/section verifikasi dalam dashboard yang sama.

---

# 2. PENGGUNA DAN HAK AKSES

Website menggunakan autentikasi sederhana karena akan di-hosting. Tidak ada pendaftaran publik.

| Peran | Kebutuhan | Hak akses |
|---|---|---|
| Admin/Peneliti | Menjalankan eksperimen/demo, mengatur profil AHP, memeriksa hasil, melakukan verifikasi manual-sistem | Unggah/input data, jalankan analisis, kelola profil AHP, buka verifikasi, ekspor laporan, kelola akun |
| Operator/Teknisi | Memasukkan kondisi mesin dan membaca prioritas pemeriksaan | Unggah/input data, jalankan analisis dengan model dan profil AHP yang disetujui, lihat hasil, ekspor laporan |
| Penguji/Viewer | Memeriksa alur, hasil, dan bukti perhitungan | Hanya membaca hasil dan section metode/verifikasi; tidak mengubah data, model, atau AHP |

### Aturan akun

- Admin pertama dibuat melalui environment variable saat deployment.
- Tidak ada registrasi publik.
- Password disimpan dalam bentuk hash, bukan teks biasa.
- Hak akses diperiksa di backend, bukan hanya menyembunyikan tombol pada frontend.
- Untuk demo lokal, dapat disediakan mode development tanpa login melalui konfigurasi eksplisit. Mode tanpa login tidak boleh aktif secara default pada server publik.

---

# 3. SUMBER DATA DAN SUMBER KEBENARAN

## 3.1 Berkas sumber wajib

| Berkas | Fungsi | Prioritas |
|---|---|---|
| `ai4i2020.csv` | Dataset resmi 10.000 observasi untuk training/test dan contoh data | Wajib |
| `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb` | Notebook induk tunggal untuk training RF, AHP, TOPSIS, validasi Excel, dan perbandingan ranking | Wajib |
| `RF_SMOTENC_REVISI(1).ipynb` | Notebook sumber/jejak kode training RF revisi yang sudah digabung ke notebook induk | Referensi |
| `HITUNG MANUAL SPK.xlsx` | Referensi hitungan manual 111 alternatif dan perhitungan AHP/TOPSIS | Wajib |
| `SPK_Python_vs_Excel.ipynb` | Notebook sumber/jejak pendekatan validasi Python vs Excel yang sudah digabung ke notebook induk | Referensi |
| `HASIL_EKSPERIMEN_FINAL_TERPADU.xlsx` | Output notebook induk setelah dijalankan pada environment final | Wajib untuk audit hasil |
| `HASIL_EKSPERIMEN_RF_SMOTENC_REVISI.xlsx` | Ringkasan output training RF sebelumnya, sebagai referensi audit | Referensi |
| `SPK KLP 8.md` | Draft artikel yang perlu diperbarui | Referensi |
| `model_artifacts/selected_model.joblib` | Pipeline RF terpilih yang sudah dilatih | Wajib untuk inferensi data baru |
| `model_artifacts/model_metadata.json` | Versi, fitur, parameter, threshold, fingerprint dataset, dan metrik model | Wajib untuk inferensi dan audit |

### Berkas model yang belum tentu ada di paket

`selected_model.joblib` dan `model_metadata.json` dibuat oleh notebook induk di folder `outputs_spk_final_terpadu/model_artifacts/`. Keduanya harus disalin dari komputer peneliti ke folder paket `model_artifacts/` pada root proyek. Backend kemudian membaca dari path tersebut melalui konfigurasi `MODEL_DIR` (agent boleh memindahkan ke folder internal backend selama path dan README diperbarui). Jangan membuat file tiruan atau mengisi metadatanya dengan angka karangan.

## 3.2 Dataset dan variabel

Dataset AI4I 2020 berisi 10.000 observasi:

- Normal (`Machine failure = 0`): 9.661.
- Gagal (`Machine failure = 1`): 339.

Kolom masukan model:

| Kolom | Peran | Keterangan |
|---|---|---|
| `Type` | Fitur RF kategorikal | L, M, H |
| `Air temperature [K]` | Fitur RF dan kriteria C1 | Suhu udara |
| `Process temperature [K]` | Fitur RF dan kriteria C2 | Suhu proses |
| `Rotational speed [rpm]` | Fitur RF dan kriteria C3 | Kecepatan rotasi |
| `Torque [Nm]` | Fitur RF dan kriteria C4 | Torsi |
| `Tool wear [min]` | Fitur RF dan kriteria C5 | Keausan pahat |
| `UDI` | Identitas/pencocokan hasil | Bukan prediktor |
| `Product ID` | Identitas | Bukan prediktor |
| `Machine failure` | Label aktual opsional | Hanya evaluasi, bukan prediktor |
| `TWF`, `HDF`, `PWF`, `OSF`, `RNF` | Label mode kegagalan | Dikeluarkan dari prediktor untuk menghindari target leakage |

## 3.3 Pembagian dataset eksperimen

Konfigurasi pada notebook final:

- `test_size = 0.20`
- `stratify = Machine failure`
- `random_state = 42`

Jumlah yang diharapkan:

| Bagian | Jumlah | Normal | Gagal |
|---|---:|---:|---:|
| Data latih | 8.000 | 7.729 | 271 |
| Data uji | 2.000 | 1.932 | 68 |
| Total | 10.000 | 9.661 | 339 |

Backend tidak boleh melakukan split ulang untuk batch data pengguna. Split ini hanya untuk eksperimen penelitian dan evaluasi model.

---

# 4. EKSPERIMEN RANDOM FOREST FINAL

## 4.1 Sumber final

Semua spesifikasi RF final harus berasal dari bagian training pada `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb`, yang menggabungkan prosedur dari `RF_SMOTENC_REVISI(1).ipynb`. Notebook teman hanya sumber rujukan verifikasi manual-Python; probabilitas RF historis tidak boleh menjadi sumber prediksi final.

## 4.2 Fitur dan pencegahan kebocoran data

Prediktor RF tepat enam kolom: `Type` dan lima kolom sensor. Kolom identitas, target, dan label mode kegagalan tidak boleh masuk ke model.

## 4.3 RF Baseline

- Type di-one-hot encode dengan kategori tetap `H`, `L`, `M`.
- Lima sensor numerik distandardisasi memakai `StandardScaler`.
- Model dilatih pada data latih asli.

## 4.4 RF-SMOTENC

- Type diubah sementara ke encoding kategorikal ordinal untuk keperluan SMOTENC, tanpa menganggap urutan kategorinya memiliki arti numerik.
- Lima fitur numerik distandardisasi.
- SMOTENC hanya diterapkan di data training.
- Setelah resampling, Type di-one-hot encode sebelum Random Forest.
- Tidak boleh melakukan resampling pada validation fold atau test set.

Parameter dari notebook:

```python
RF_PARAMS = {
    "n_estimators": 100,
    "max_depth": 16,
    "max_features": "sqrt",
    "random_state": 42,
    "n_jobs": 1,
}

SMOTENC_PARAMS = {
    "categorical_features": [0],
    "sampling_strategy": "auto",
    "random_state": 42,
    "k_neighbors": 5,
}
```

## 4.5 Validasi silang dan pemilihan model

- `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)` pada data latih.
- Scaler dan SMOTENC di-fit hanya dalam fold training.
- Model dipilih berdasarkan Recall rata-rata tertinggi pada kelas 1; tie-break F1; tie-break Precision.
- Model yang terpilih setelah CV di-fit pada seluruh 8.000 data latih dan diuji satu kali pada 2.000 data uji.
- Data uji tidak boleh digunakan untuk memilih model, tuning parameter, atau mengubah threshold.

## 4.6 Hasil eksperimen yang sudah tercatat

Hasil berikut merupakan output training RF yang sudah tercatat di `RF_SMOTENC_REVISI(1).ipynb` dan dimasukkan ke notebook induk `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb`. Agent wajib menjalankan ulang notebook induk pada environment final dan memverifikasi hasilnya; jangan menghardcode tabel berikut sebagai pengganti perhitungan.

### Validasi silang 5-Fold

| Model | Recall mean | Precision mean | F1 mean | Balanced Accuracy mean |
|---|---:|---:|---:|---:|
| RF Baseline | 0,472458 | 0,899011 | 0,617623 | 0,735259 |
| RF-SMOTENC | 0,730572 | 0,495649 | 0,589837 | 0,852218 |

Model terpilih: **RF-SMOTENC**.

### Test set 2.000 baris

| Model | TP | FP | FN | TN | Accuracy | Precision kelas 1 | Recall kelas 1 | F1 kelas 1 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| RF Baseline | 36 | 3 | 32 | 1.929 | 0,9825 | 0,923077 | 0,529412 | 0,672897 |
| RF-SMOTENC | 51 | 62 | 17 | 1.870 | 0,9605 | 0,451327 | 0,750000 | 0,563536 |

Model RF-SMOTENC menghasilkan **113 observasi prediksi kelas 1** dari 2.000 data uji:

- 51 true positive.
- 62 false positive.
- 17 false negative yang tidak masuk alternatif TOPSIS.
- Total kegagalan aktual dalam test set: 68.

### Threshold

Prediksi kelas 1 jika `Pfailure > 0.50`. Nilai tepat 0.50 masuk kelas 0, sesuai notebook. Backend harus membaca threshold dari `model_metadata.json`, bukan menulis angka berbeda di banyak lokasi.

## 4.7 Artefak model

Notebook induk menghasilkan sekurang-kurangnya di folder `outputs_spk_final_terpadu/`:

- `model_artifacts/selected_model.joblib`
- `model_artifacts/model_metadata.json`
- `HASIL_EKSPERIMEN_FINAL_TERPADU.xlsx`
- `Prediksi_RF_2000.csv`
- `Ranking_TOPSIS_Sistem.csv`
- `Perbandingan_Manual_vs_Sistem.csv`
- `Validasi_TOPSIS_111_Input_Sama.csv`

Workbook hasil juga memuat split, CV, metrik test, seluruh prediksi 2.000 baris, AHP, TOPSIS manual 111 input, TOPSIS sistem terbaru, perbandingan ranking, Top 20, Bottom 5, evaluasi @K, dan metadata.

Backend harus memuat **pipeline lengkap** melalui joblib. Jangan melakukan StandardScaler atau encoding ulang di backend karena tahap tersebut sudah berada di dalam pipeline.

## 4.8 Versi lingkungan

**Catatan penting:** salinan contoh notebook yang disiapkan untuk paket ini pernah diuji di lingkungan pemeriksaan Python 3.13.5, NumPy 2.3.5, Pandas 2.2.3, scikit-learn 1.8.0, dan imbalanced-learn 0.14.1. Itu bukan pengganti environment penelitian pengguna. Output dan artefak model yang akan dipakai untuk artikel/hosting wajib dibuat dengan menjalankan notebook induk pada environment final pengguna, lalu mengikuti versi yang tercatat di metadata hasil run tersebut.

Notebook RF revisi asal mencatat Python 3.14.7, NumPy 2.5.5, Pandas 3.1.1, scikit-learn 1.9.1, dan imbalanced-learn 0.14.2. Namun, untuk deployment, **versi yang berwenang adalah versi aktual di `model_metadata.json` yang dihasilkan oleh eksekusi notebook induk**. Jangan menyalin versi dari catatan lama bila environment aktual berbeda.

Coding agent harus membaca metadata aktual untuk versi lain seperti joblib dan mengunci dependensi yang cocok. Jika versi library tidak kompatibel dengan artefak model, hentikan pemuatan model dan laporkan, jangan memaksa load.

---

# 5. AHP: BOBOT LIMA KRITERIA

## 5.1 Kriteria dan arah TOPSIS

| Kode | Kriteria | Kolom | Arah |
|---|---|---|---|
| C1 | Air Temperature | `Air temperature [K]` | Benefit |
| C2 | Process Temperature | `Process temperature [K]` | Benefit |
| C3 | Rotational Speed | `Rotational speed [rpm]` | Cost |
| C4 | Torque | `Torque [Nm]` | Benefit |
| C5 | Tool Wear | `Tool wear [min]` | Benefit |

Arah Benefit/Cost adalah definisi operasional indeks urgensi sebagaimana dicantumkan pada artikel/proposal. Jangan mengubah arah tanpa keputusan peneliti dan dosen.

## 5.2 Status matriks AHP pada workbook

Sheet `AHP` pada `HITUNG MANUAL SPK.xlsx` memuat matriks berikut:

```text
       C1    C2    C3    C4    C5
C1     1     1    1/2   1/3   1/5
C2     1     1    1/2   1/3   1/5
C3     2     2     1    1/2   1/3
C4     3     3     2     1    1/2
C5     5     5     3     2     1
```

Workbook secara eksplisit mencatat bahwa 10 nilai perbandingan tersebut adalah **asumsi peneliti dan belum merupakan penilaian langsung pakar**. Karena itu:

- Sistem boleh memuatnya sebagai profil `Referensi Excel — Asumsi Peneliti (sementara)` untuk reproduksi dan demo.
- UI wajib menampilkan label/status tersebut.
- Dilarang menulis `Penilaian Pakar` untuk matriks itu.
- PRD menyediakan input 10 perbandingan dari pakar dan opsi beberapa pakar.
- Jika beberapa pakar digunakan, agregasi per pasangan menggunakan rata-rata geometrik.
- Artikel final harus disesuaikan setelah ada penilaian pakar asli atau persetujuan dosen untuk pendekatan lain.

## 5.3 Algoritma AHP

1. Susun matriks berpasangan 5×5 dengan diagonal 1 dan sifat resiprokal `a_ji = 1/a_ij`.
2. Hitung jumlah tiap kolom.
3. Normalisasi setiap elemen terhadap jumlah kolomnya.
4. Bobot adalah rata-rata baris matriks ternormalisasi.
5. Hitung `A × w`.
6. Hitung λᵢ = `(A × w)ᵢ / wᵢ`.
7. Hitung `λmaks` sebagai rata-rata λᵢ.
8. `CI = (λmaks - n) / (n - 1)`.
9. Untuk n=5, RI=1,12.
10. `CR = CI / RI`; konsisten jika `CR <= 0,10`.

Bobot historis workbook yang menjadi referensi reproduksi:

| Kriteria | Bobot |
|---|---:|
| C1 | 0,08152949538024165 |
| C2 | 0,08152949538024165 |
| C3 | 0,14908884150675195 |
| C4 | 0,24991897654584222 |
| C5 | 0,43793319118692253 |

Nilai referensi: λmaks=5,015293046378654; CI=0,0038232615946633963; RI=1,12; CR=0,0034136264238066034.

## 5.4 UI AHP

- Tampilkan matriks 5×5.
- Pengguna yang berhak dapat mengubah 10 sel independen menggunakan skala Saaty 1–9 beserta nilai resiprokalnya.
- Tampilkan jumlah kolom, matriks normalisasi, bobot, λmaks, CI, RI, CR dan status.
- Sediakan tombol `Gunakan Referensi Excel (Asumsi Peneliti)` dan `Buat Profil AHP Baru`.
- Simpan sumber bobot, waktu perubahan, dan identitas pengguna pengubah.
- Jika CR > 0,10, beri peringatan dan jangan jalankan TOPSIS dengan profil tersebut, kecuali pengguna Admin secara eksplisit menjalankan mode demonstrasi yang diberi label tidak konsisten. Default produksi harus memblokir.

---

# 6. TOPSIS

## 6.1 Alternatif

Dalam alur utama, alternatif TOPSIS adalah observasi asli yang diprediksi kelas 1 oleh model RF terpilih. Baris sintetis hasil SMOTENC tidak pernah menjadi alternatif TOPSIS.

Untuk eksperimen final test set, jumlah alternatif yang tercatat adalah 113. TOPSIS harus menggunakan lima nilai sensor asli, bukan nilai sensor yang distandardisasi.

## 6.2 Rumus

1. Bentuk matriks keputusan X berukuran m×5.
2. Normalisasi vektor: `r_ij = x_ij / sqrt(sum_i x_ij^2)`.
3. Normalisasi terbobot: `v_ij = r_ij × w_j`.
4. Tentukan solusi ideal positif dan negatif sesuai Benefit/Cost.
5. `D_i+ = sqrt(sum_j (v_ij - A_j+)^2)`.
6. `D_i- = sqrt(sum_j (v_ij - A_j-)^2)`.
7. `Vi = D_i- / (D_i+ + D_i-)`.
8. Urutkan Vi secara menurun. Terapkan metode tie yang konsisten dengan Excel (rank minimum untuk nilai sama); simpan presisi float64 penuh.

## 6.3 Informasi hasil

Tabel ranking wajib menampilkan:

- Peringkat.
- ID/UDI.
- Type.
- Lima nilai sensor.
- Prediksi RF.
- Pfailure.
- D+.
- D-.
- Vi.
- Machine failure aktual, hanya jika tersedia, pada tampilan evaluasi/penelitian.

## 6.4 Batas interpretasi

- Vi lebih tinggi berarti prioritas relatif lebih tinggi dalam kumpulan yang sedang dihitung.
- Vi bukan probabilitas kegagalan.
- Nilai Vi dari batch yang berbeda tidak langsung dibandingkan sebagai skor absolut karena ideal TOPSIS bergantung pada kumpulan alternatif.
- Output rekomendasi dibatasi pada `Prioritaskan pemeriksaan` atau `Urutan pemeriksaan`. Jangan mengeluarkan diagnosis komponen seperti `ganti bearing` atau `ganti motor` tanpa modul diagnosis tervalidasi.
- Jangan memberi label Aman/Waspada/Kritis berdasarkan ambang Vi yang belum tervalidasi.

---

# 7. EVALUASI DAN PERBANDINGAN MANUAL VS SISTEM

Bagian ini sangat penting untuk artikel dan sidang. Dashboard harus memisahkan tiga pengujian berikut.

## 7.1 Evaluasi klasifikasi RF

Jika label aktual tersedia, tampilkan confusion matrix dan Accuracy, Precision, Recall, serta F1 untuk kelas 1. Untuk data test AI4I, gunakan 2.000 observasi berlabel. Jika label aktual tidak ada (data baru), tampilkan prediksi dan probabilitas tanpa metrik evaluasi.

## 7.2 Verifikasi rumus TOPSIS dengan input yang sama (uji reproduksi manual)

Tujuan: membuktikan implementasi Python menghitung AHP/TOPSIS secara benar terhadap Excel.

- Ambil tepat 111 alternatif yang tercatat pada sheet `TOPSIS` workbook manual.
- Gunakan bobot AHP yang sama dengan workbook untuk uji reproduksi historis.
- Jalankan ulang kalkulasi TOPSIS Python menggunakan 111 baris dan lima kriteria yang sama.
- Bandingkan Vi dan rank per UDI dengan hasil Excel.
- Target penerimaan: 111/111 rank identik dan selisih maksimum Vi ≤ 1e-9, dengan catatan hasil aktual diverifikasi dari berkas yang disertakan.
- Uji ini **tidak** melatih RF dan bukan evaluasi model RF terbaru. Uji ini hanya memverifikasi hitungan AHP/TOPSIS pada input yang sama.

## 7.3 Perbandingan end-to-end hasil manual 111 vs RF terbaru 113

Tujuan: menunjukkan perbedaan daftar alternatif akibat prediksi RF berbeda, serta membandingkan urutan observasi yang sama.

Sumber:

- Manual: 111 alternatif pada workbook `HITUNG MANUAL SPK.xlsx`.
- Sistem terbaru: 113 alternatif dari bagian training/prediksi pada `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb` setelah dijalankan di environment final.

Langkah:

1. Cocokkan baris menggunakan UDI, bukan nomor urut A001/A002.
2. Buat outer join seluruh UDI manual dan sistem.
3. Tampilkan jumlah alternatif manual, sistem, UDI irisan, hanya-manual, dan hanya-sistem.
4. Untuk UDI irisan, tampilkan rank manual, rank sistem, Vi manual, Vi sistem, dan selisih rank.
5. Status baris:
   - `SESUAI PERINGKAT` jika UDI ada pada kedua hasil dan rank absolutnya sama.
   - `BERBEDA PERINGKAT` jika UDI ada pada keduanya tetapi rank berbeda.
   - `TIDAK ADA DI SISTEM` jika hanya ada pada manual.
   - `HANYA ADA DI SISTEM` jika hanya ada pada sistem.
6. Ringkasan `kesesuaian peringkat` = jumlah UDI irisan dengan rank sama / jumlah UDI irisan × 100%.
7. Tampilkan coverage manual, coverage sistem, dan Jaccard untuk kesesuaian himpunan.
8. Tampilkan Spearman/Kendall pada UDI irisan sebagai ukuran hubungan urutan, bukan akurasi.
9. Jangan menyebut rasio jumlah alternatif, misalnya 113/111 atau 107/111, sebagai akurasi.
10. Berikan keterangan bahwa rank dan Vi dari dua himpunan alternatif berbeda adalah hasil pemeringkatan pada kumpulan yang berbeda; perbandingan ini bersifat deskriptif. Uji 7.2 tetap menjadi bukti kesesuaian rumus dengan input sama.

Nilai awal yang pernah teramati pada perbandingan sebelumnya (harus dihitung ulang dari file final, jangan di-hardcode): 111 alternatif manual, 113 alternatif sistem, serta 105 UDI irisan, 6 manual-only, dan 8 system-only. Jika nilai aktual yang dihitung dari berkas sumber berbeda, tampilkan hasil hitung aktual dan catat penyebabnya.

## 7.4 Definisi Precision@K dan Recall@K

Ada dua definisi Recall@K yang muncul dalam dokumen penelitian yang tersedia. Untuk mencegah pencampuran, backend wajib menyediakan kedua ukuran dengan label dan penyebut yang jelas:

- `Precision@K = kegagalan aktual pada Top-K / K`.
- `Recall@K-kandidat = kegagalan aktual pada Top-K / jumlah kegagalan aktual di antara kandidat RF`. Ini mengikuti tabel pada draft artikel yang menggunakan 51 kegagalan aktual dalam 113 atau 111 kandidat (sesuai skenario).
- `Recall@K-seluruh-test = kegagalan aktual pada Top-K / jumlah semua kegagalan aktual pada test set (68)`. Ini mengikuti versi revisi proposal yang memakai seluruh kegagalan aktual di test set, termasuk false negative yang tidak lolos RF.

Dashboard harus menampilkan kedua definisi Recall tersebut dengan tooltips/rumus. **Untuk naskah artikel final, peneliti harus menetapkan definisi yang telah disetujui dosen; jangan menyajikan dua kolom dengan nama Recall@K yang sama tanpa pembeda.** Default pelaporan utama di dashboard: Recall@K-seluruh-test untuk mengevaluasi seluruh pipeline RF→TOPSIS, dengan Recall@K-kandidat sebagai metrik tambahan untuk tahap ranking.

K yang digunakan mengikuti metode artikel (mis. 5, 10, 20, 30, 50 dan jumlah alternatif) dengan K tidak boleh melebihi jumlah kandidat.

---

# 8. KEBUTUHAN FUNGSIONAL WEBSITE

## FR-01 — Satu halaman utama

- Setelah login, pengguna melihat satu halaman dashboard dengan header sticky dan navigasi anchor/scroll ke section.
- Jangan membuat menu yang berpindah ke halaman aplikasi terpisah untuk setiap modul.
- Section: Ringkasan, Input Data, RF, AHP, TOPSIS, Perbandingan Manual–Sistem, Evaluasi, Detail Perhitungan, dan Ekspor.
- Section detail dapat menggunakan tab atau accordion.

## FR-02 — Input data

Dua cara input:

**Unggah file**
- CSV dan XLSX.
- Ukuran file default maksimum 8 MB, dapat diatur dari environment.
- XLSX dapat memilih sheet.
- Tampilkan preview 10 baris, mapping kolom, dan validasi sebelum proses.

**Input manual batch**
- Form satu baris berisi Type dan lima sensor.
- Tombol `Tambah ke Tabel` untuk mengumpulkan banyak baris.
- Dapat mengedit dan menghapus baris sebelum analisis.
- Sediakan paste data tabel dari Excel jika memungkinkan.
- Sistem memberi ID lokal jika UDI tidak disediakan.
- Tombol `Proses Analisis`.

Kolom wajib: Type dan lima sensor. `UDI` opsional. `Machine failure` opsional hanya untuk evaluasi.

## FR-03 — Validasi data

- Type hanya L/M/H.
- Sensor harus numerik, tidak kosong, bukan NaN dan bukan Infinity.
- Label aktual, jika ada, hanya 0/1.
- ID ganda diberi peringatan dan pengguna harus memilih tindakan.
- Nilai di luar rentang dataset diberi peringatan; jangan otomatis memotong atau mengubah nilai.
- Baris invalid ditampilkan dengan nomor baris dan alasan; jangan dibuang diam-diam.
- Kolom yang tidak digunakan diabaikan setelah pemberitahuan.
- `Machine failure`, TWF/HDF/PWF/OSF/RNF, dan identitas tidak boleh masuk ke fitur model.

## FR-04 — Random Forest

- Muat pipeline `selected_model.joblib` saat aplikasi start atau melalui model registry.
- Validasi keberadaan metadata, feature order, model version, dan dependency version.
- Pipeline melakukan preprocessing internal; backend hanya menyusun input sesuai nama fitur.
- Hasil setiap observasi: Pred_RF, Pfailure, Model version, status `Diprediksi Gagal`/`Diprediksi Normal`.
- Tampilkan seluruh data prediksi, bukan hanya alternatif kelas 1.
- Threshold diambil dari metadata; jangan mengubahnya lewat frontend.
- Jangan melatih model ulang setiap kali pengguna upload data.

## FR-05 — AHP

- Menampilkan profil bobot yang digunakan untuk analisis.
- Mendukung profil referensi dari workbook dengan label asumsi peneliti.
- Menggunakan Profil AHP Dasar v1.0 secara tetap; revisi bobot dilakukan pada rilis metodologi berikutnya dengan sumber terdokumentasi.
- TOPSIS hanya dapat berjalan jika profil AHP memenuhi CR ≤0,10.
- Merekam sumber profil dan versi.

## FR-06 — TOPSIS

- Alternatif = baris Pred_RF=1 dari batch yang sedang dianalisis.
- Sensor yang dipakai adalah nilai asli.
- Pfailure tidak menjadi kriteria keenam.
- Jika kandidat 0: tampil pesan tidak ada alternatif untuk diranking.
- Jika kandidat 1: tampil hasil prediksi namun jelaskan TOPSIS memerlukan minimal 2 alternatif untuk ranking bermakna.
- Jika kandidat ≥2: hitung semua tahapan dan semua ranking.

## FR-07 — Tampilan hasil

KPI cards:
- Jumlah data masuk.
- Data valid.
- Prediksi normal.
- Prediksi gagal.
- Jumlah alternatif TOPSIS.
- Status AHP/CR.

Tabel prediksi RF:
- UDI/ID, Type, sensor, Pfailure, Prediksi, aktual (jika ada), status benar/salah (jika ada aktual).

Tabel TOPSIS:
- Rank, UDI/ID, Type, lima sensor, Pfailure, D+, D-, Vi, aktual (jika tersedia).
- Search, sort, filter, pagination.
- Tombol Top 10, Top 20, Bottom 5, Semua.

## FR-08 — Perbandingan manual dan sistem

- Baca tabel 111 alternatif manual dari workbook referensi yang disiapkan Admin.
- Tampilkan tabel Manual, tabel Sistem terbaru, dan tabel Perbandingan.
- Outer join berdasarkan UDI.
- Status persis sesuai definisi Bagian 7.3.
- Tampilkan kartu ringkasan jumlah, overlap, coverage, Jaccard, rank match, Spearman/Kendall.
- Bisa filter status dan mencari UDI.
- Visualisasi: Top 20 manual dan sistem; Bottom 5 manual dan sistem; grafik status kesesuaian.
- Seluruh hasil 111, 113, dan union harus dapat dibuka/diunduh; jangan hanya menampilkan 10 baris pertama.
- Bedakan `Uji TOPSIS input sama (111 vs 111)` dengan `Perbandingan end-to-end manual 111 vs RF terbaru 113`.

## FR-09 — Evaluasi

- Confusion matrix serta Accuracy/Precision/Recall/F1 hanya jika label aktual tersedia.
- Precision@K, Recall@K-kandidat, dan Recall@K-seluruh-test hanya jika label aktual tersedia.
- Tampilkan rumus, pembilang, dan penyebut agar transparan.
- Untuk data baru tanpa label aktual, jangan menampilkan angka evaluasi seolah-olah diketahui.

## FR-10 — Detail perhitungan

Dengan accordion:
- Split dan CV RF (hanya data penelitian).
- Distribusi sebelum/sesudah SMOTENC (training only).
- Matriks AHP, normalisasi, bobot, λmaks, CI, CR.
- Matriks keputusan TOPSIS.
- Normalisasi.
- Normalisasi terbobot.
- A+ dan A-.
- D+ dan D-.
- Vi dan rank.
- Perbandingan UDI dan status kesesuaian.

## FR-11 — Ekspor

Excel dengan sheet minimum:
1. `Ringkasan`
2. `Input_Valid`
3. `Input_Error` (jika ada)
4. `Prediksi_RF`
5. `AHP_Matriks`
6. `AHP_Normalisasi`
7. `AHP_Bobot`
8. `TOPSIS_Detail`
9. `TOPSIS_Ranking`
10. `Manual_111`
11. `Sistem_113`
12. `Perbandingan_UDI`
13. `Evaluasi` (jika label tersedia)
14. `Metadata_Model`

Sediakan CSV untuk prediksi RF, ranking TOPSIS, dan perbandingan UDI.

## FR-12 — Riwayat analisis

Untuk MVP boleh menyimpan metadata riwayat tanpa menyimpan isi data mesin secara permanen, kecuali Admin mengaktifkan penyimpanan. Simpan waktu, ID batch, pemilik, model version, profil AHP, jumlah baris, jumlah kandidat, dan status. Jika data disimpan, sediakan fungsi hapus.

---

# 9. DESAIN UI/UX SATU HALAMAN

## 9.1 Prinsip visual

- Modern, minimal, profesional, berorientasi data.
- Bahasa utama Indonesia.
- Tampilan utama desktop/laptop; responsif untuk tablet dan ponsel.
- Font Inter atau system-ui.
- Latar netral terang (#F6F8FB), kartu putih, teks navy gelap, aksen biru (#2457D6) dan teal secukupnya.
- Status: hijau untuk sukses, amber untuk peringatan, merah untuk error; jangan gunakan warna status untuk menyimpulkan tingkat kerusakan mesin.
- Angka dan kolom tabel menggunakan tabular numerals.
- Hindari animasi berat dan elemen dekoratif berlebihan.

## 9.2 Wireframe

```text
┌──────────────────────────────────────────────────────────────────────┐
│ LOGO/NAMA SISTEM       Analisis  Hasil RF  AHP  TOPSIS  Verifikasi  User│
├──────────────────────────────────────────────────────────────────────┤
│ Sistem Pendukung Keputusan Prioritas Pemeliharaan Prediktif Mesin     │
│ AI4I 2020 • Random Forest • AHP • TOPSIS                              │
├──────────────────────────────────────────────────────────────────────┤
│ RINGKASAN                                                              │
│ [Data Masuk] [Valid] [Prediksi Gagal] [Normal] [Alternatif TOPSIS]    │
├──────────────────────────────────────────────────────────────────────┤
│ 1. INPUT DATA                                                          │
│ [Upload CSV/XLSX] [Input Manual] [Unduh Template] [Proses Analisis]   │
│ Preview tabel + status validasi                                       │
├──────────────────────────────────────────────────────────────────────┤
│ 2. HASIL RANDOM FOREST                                                 │
│ [Confusion Matrix / Metrik jika label tersedia]                       │
│ Tabel seluruh prediksi RF (filter Prediksi Gagal/Normal)              │
├──────────────────────────────────────────────────────────────────────┤
│ 3. AHP                                                                 │
│ [Matriks perbandingan] [Bobot C1-C5] [CR dan status]                  │
│ Label sumber bobot: Referensi Excel / Asumsi Peneliti / Profil Pakar   │
├──────────────────────────────────────────────────────────────────────┤
│ 4. TOPSIS                                                              │
│ [Top 10] [Top 20] [Bottom 5] [Semua]                                  │
│ Grafik Vi Top 10                                                       │
│ Tabel ranking lengkap + tombol Detail Perhitungan                     │
├──────────────────────────────────────────────────────────────────────┤
│ 5. PERBANDINGAN MANUAL VS SISTEM                                       │
│ [Manual 111] [Sistem terbaru 113] [Gabungan UDI]                      │
│ [Sesuai] [Beda Peringkat] [Tidak Ada di Sistem] [Hanya di Sistem]      │
│ Grafik kesesuaian + tabel perbandingan                                │
├──────────────────────────────────────────────────────────────────────┤
│ 6. DETAIL & EVALUASI                                                   │
│ [Detail AHP] [Detail TOPSIS] [Precision@K / Recall@K]                 │
├──────────────────────────────────────────────────────────────────────┤
│ [Ekspor Excel] [Ekspor CSV] [Cetak Ringkasan]                         │
│ Catatan: AI4I 2020 sintetis; Vi adalah indeks prioritas relatif.      │
└──────────────────────────────────────────────────────────────────────┘
```

## 9.3 Perilaku antarmuka

- Navigasi atas melakukan scroll ke section dalam halaman yang sama.
- Panel detail menggunakan accordion agar layar tidak terlalu padat.
- Semua tabel memakai pagination (default 25 baris) dan tetap dapat diunduh penuh.
- Tampilkan loading/progress saat upload, prediksi, TOPSIS, dan ekspor.
- Tampilkan error yang dapat ditindaklanjuti, bukan stack trace.
- Gunakan dialog konfirmasi untuk mengganti profil AHP atau menghapus batch.

---

# 10. ARSITEKTUR DAN TEKNOLOGI

## 10.1 Stack yang ditetapkan

| Lapisan | Teknologi |
|---|---|
| Backend/API | Python 3.14.x (sesuai environment model) + FastAPI + Uvicorn |
| Template/HTML | Jinja2 atau static HTML yang disajikan FastAPI |
| Frontend | HTML5, CSS3, JavaScript ES6 vanilla |
| Grafik | Chart.js (bundled/static local, bukan dependensi CDN wajib) |
| Tabel | HTML table + JavaScript pagination/sort/filter ringan |
| Data | Pandas + NumPy |
| Machine Learning | scikit-learn + imbalanced-learn untuk eksperimen; inferensi memuat pipeline joblib |
| AHP/TOPSIS | Modul Python murni |
| Ekspor Excel | openpyxl atau XlsxWriter (agent memilih satu dan mengunci versi) |
| Penyimpanan MVP | SQLite untuk akun, profil AHP, dan metadata riwayat |
| Deployment | Docker Compose + Nginx + Ubuntu Server |

**Tidak menggunakan Streamlit dan tidak menggunakan React untuk MVP satu halaman ini.** Tidak perlu frontend build kompleks.

## 10.2 Prinsip arsitektur

- Logika RF/AHP/TOPSIS/evaluasi/verifikasi berada di modul Python, terpisah dari API dan UI.
- Frontend hanya mengirim input dan merender respons API; tidak menghitung algoritma ilmiah di browser.
- Model RF di-load sekali saat startup dan digunakan kembali.
- Data upload disimpan di direktori sementara dan dibersihkan otomatis.
- Jangan mengirim dataset atau input pengguna ke layanan pihak ketiga.
- Versi model dan metadata disimpan bersama artefak.

## 10.3 Struktur proyek yang diminta

```text
spk-dashboard-ai4i/
├── PRD.md
├── README.md
├── .env.example
├── docker-compose.yml
├── requirements.txt
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── api/
│   │   │   ├── auth.py
│   │   │   ├── analysis.py
│   │   │   ├── verification.py
│   │   │   └── export.py
│   │   ├── core/
│   │   │   ├── data_validation.py
│   │   │   ├── model_loader.py
│   │   │   ├── inference.py
│   │   │   ├── ahp.py
│   │   │   ├── topsis.py
│   │   │   ├── evaluation.py
│   │   │   ├── comparison.py
│   │   │   └── reporting.py
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── templates/
│   │   │   └── dashboard.html
│   │   └── static/
│   │       ├── css/app.css
│   │       ├── js/app.js
│   │       └── vendor/chart.umd.js
│   ├── artifacts/
│   │   ├── model/selected_model.joblib
│   │   ├── model/model_metadata.json
│   │   └── reference/HITUNG_MANUAL_SPK.xlsx
│   └── tests/
├── data/
│   └── ai4i2020.csv
├── model_artifacts/
│   ├── selected_model.joblib
│   └── model_metadata.json
├── notebooks/
│   ├── SPK_EKSPERIMEN_FINAL_TERPADU.ipynb  # notebook induk final
│   ├── RF_SMOTENC_REVISI(1).ipynb  # referensi training RF
│   └── SPK_Python_vs_Excel.ipynb   # referensi validasi historis
├── docs/
│   ├── DATA_DICTIONARY.md
│   └── DECISIONS_AND_LIMITATIONS.md
└── scripts/
    └── prepare_reference_data.py
```

Agent boleh menyederhanakan nama modul, tetapi pemisahan core calculation/API/UI harus dipertahankan.

## 10.4 Endpoint API minimum

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/health` | Status aplikasi dan model |
| GET | `/api/config` | Versi model, fitur, threshold, profil AHP aktif |
| POST | `/api/validate` | Validasi file atau baris manual dan preview |
| POST | `/api/analyze` | Jalankan RF → AHP → TOPSIS; label aktual opsional untuk evaluasi |
| POST | `/api/ahp/calculate` | Hitung bobot dan CR dari matriks |
| GET | `/api/reference/manual` | Muat data TOPSIS manual 111 alternatif |
| GET | `/api/verification/same-input` | Uji Python vs Excel dengan 111 input yang sama |
| GET | `/api/verification/end-to-end` | Banding manual 111 vs model terbaru |
| GET | `/api/results/{analysis_id}` | Ambil hasil batch sementara/riwayat |
| GET | `/api/export/{analysis_id}.xlsx` | Unduh workbook hasil |
| GET | `/api/export/{analysis_id}.csv` | Unduh data hasil CSV |

---

# 11. KEAMANAN DAN NON-FUNCTIONAL REQUIREMENTS

- Batasi unggahan file, format, ukuran, jumlah baris, dan waktu proses.
- Validasi isi file; jangan mengeksekusi formula/macro.
- Lindungi endpoint upload dan analisis dengan autentikasi/rate limit sesuai deployment.
- Escape konten tabel; cegah XSS.
- Cegah formula injection pada ekspor: string yang diawali `=`, `+`, `-`, `@` harus diamankan.
- Jangan simpan password atau secret dalam kode; gunakan environment variable.
- Gunakan HTTPS melalui Nginx/sertifikat TLS saat hosting publik.
- Catat aktivitas penting tanpa mencatat data sensor sensitif secara default.
- Target performa MVP: 2.000 baris dapat diproses dalam waktu wajar pada server kecil; ukur dan laporkan waktu aktual, jangan mengklaim target sebelum diuji.
- Tabel harus tetap dapat digunakan pada layar laptop dan tablet.
- Semua angka ditampilkan dengan pembulatan yang konsisten; perhitungan internal dan file ekspor menyimpan presisi penuh.

---

# 12. PENGUJIAN DAN KRITERIA PENERIMAAN

Coding agent wajib membuat automated tests sebelum menyatakan fase selesai.

| ID | Pengujian | Kriteria |
|---|---|---|
| AT-01 | Load model | `selected_model.joblib` dapat dimuat dengan versi yang cocok; metadata cocok |
| AT-02 | Feature mapping | Hanya Type + lima sensor masuk ke pipeline; kolom aktual/identitas/label mode dikecualikan |
| AT-03 | Dataset split | 8.000 train / 2.000 test, gagal 271 / 68 bila eksperimen direproduksi |
| AT-04 | CV | Ringkasan CV sesuai hasil notebook dalam toleransi numerik yang sesuai |
| AT-05 | Test RF | Prediksi dan metrik cocok dengan output notebook final: baseline 36/3/32/1929; SMOTENC 51/62/17/1870 |
| AT-06 | Alternatif RF | Notebook final menghasilkan 113 kandidat pada test set; UDI daftar kandidat cocok dengan file output notebook |
| AT-07 | AHP referensi | Bobot dan CR sama dengan workbook untuk profil referensi (selisih ≤1e-9) |
| AT-08 | TOPSIS same-input | Pada 111 alternatif manual yang sama, Vi cocok ≤1e-9 dan 111/111 rank sama |
| AT-09 | End-to-end comparison | Outer join UDI manual vs sistem; jumlah overlap/only manual/only system dihitung dari file aktual, bukan hardcode |
| AT-10 | Status kesesuaian | Setiap UDI mendapat salah satu status sesuai definisi Bagian 7.3 |
| AT-11 | Evaluasi aktual | Confusion matrix dan ranking metrics hanya dihitung bila label aktual tersedia |
| AT-12 | Data baru | Data tanpa Machine failure tetap dapat diprediksi dan diranking bila alternatif ≥2 |
| AT-13 | Input validation | Kolom kurang, Type invalid, nilai kosong/non-numeric, ID duplikat ditangani dengan pesan spesifik |
| AT-14 | TOPSIS edge cases | 0/1 alternatif dan kolom konstan tidak menyebabkan crash; pesan sesuai |
| AT-15 | Export | XLSX/CSV dapat dibuka dan cocok dengan tabel yang ditampilkan |
| AT-16 | UI one page | Navigasi anchor, upload, input manual, analisis, tabel, grafik, ekspor berjalan |
| AT-17 | Role access | Operator tidak dapat mengubah model/profil AHP; Viewer read-only; endpoint terproteksi |
| AT-18 | Deployment | Docker Compose berjalan lokal dan dapat dipasang di Ubuntu dengan Nginx |

Jangan mengubah expected test untuk membuat implementasi gagal menjadi lulus. Jika angka berbeda, laporkan input, versi, dan selisihnya.

---

# 13. FASE IMPLEMENTASI UNTUK CODING AGENT

Agent harus bekerja per fase dan berhenti untuk melaporkan hasil sebelum masuk fase berikutnya.

## Fase 0 — Audit file dan sumber kebenaran

1. Baca PRD seluruhnya.
2. Periksa notebook final, notebook teman, workbook manual, dataset, dan hasil eksperimen.
3. Verifikasi nama sheet, jumlah baris, kolom, matriks AHP, daftar 111 manual, dan output 113 dari notebook final.
4. Cari `selected_model.joblib` serta `model_metadata.json`. Jika belum ada, minta peneliti menyalinnya atau jelaskan langkah menjalankan notebook; jangan membuat prediksi palsu.
5. Buat `docs/SOURCE_OF_TRUTH.md` dan `docs/OPEN_ISSUES.md`.
6. Laporkan ketidaksesuaian dan jangan lanjut sebelum audit disetujui.

**Checkpoint Fase 0:** tabel file yang tersedia, file yang kurang, hasil hitung jumlah baris, status artefak model, status AHP, dan keputusan terbuka.

## Fase 1 — Modul inti tanpa web

1. Implementasikan loader model dan metadata.
2. Implementasikan validasi data.
3. Implementasikan inference RF.
4. Implementasikan AHP.
5. Implementasikan TOPSIS.
6. Implementasikan evaluasi.
7. Implementasikan perbandingan UDI manual vs sistem.
8. Implementasikan tes otomatis AT-01 s.d. AT-15 pada level core.

**Checkpoint Fase 1:** laporan tes, angka yang cocok/tidak cocok, dan contoh JSON output.

## Fase 2 — API FastAPI

1. Buat endpoint minimum pada Bagian 10.4.
2. Hubungkan endpoint ke core modules.
3. Implementasikan autentikasi dan pemeriksaan role.
4. Uji validasi, analisis, verifikasi, dan ekspor.

**Checkpoint Fase 2:** dokumentasi endpoint, contoh request/response, dan hasil tes API.

## Fase 3 — Dashboard satu halaman

1. Bangun layout satu halaman sesuai wireframe Bagian 9.
2. Implementasikan upload dan input manual batch.
3. Tampilkan KPI, tabel RF, AHP, TOPSIS, perbandingan, evaluasi, dan accordion detail.
4. Tambahkan grafik dan filter tabel.
5. Tambahkan ekspor Excel/CSV.
6. Pastikan UI tidak mengubah logika perhitungan.

**Checkpoint Fase 3:** screenshot desktop dan tablet, serta demo alur lengkap.

## Fase 4 — Integrasi, UAT, dan dokumentasi

1. Jalankan seluruh AT-01 sampai AT-18.
2. Buat data uji tanpa label dan data uji berlabel.
3. Uji tampilan hasil 111 vs 113 dan uji TOPSIS input sama.
4. Buat README instalasi, panduan pengguna, dan laporan verifikasi.
5. Pastikan peringatan dataset sintetis dan batas interpretasi tampil di website.

**Checkpoint Fase 4:** aplikasi siap diuji pengguna; semua kegagalan tes dicatat.

## Fase 5 — Hosting Ubuntu

1. Siapkan environment `.env`.
2. Build image Docker.
3. Jalankan layanan FastAPI dan Nginx.
4. Konfigurasikan domain/IP dan HTTPS jika dipublikasikan.
5. Verifikasi backup profil AHP dan metadata, log, serta pembersihan file sementara.

**Checkpoint Fase 5:** alamat website, prosedur start/stop/restart, dan panduan pemeliharaan server.

---

# 14. TUGAS PENELITI/PEMILIK PROYEK

Ini adalah tindakan yang harus dilakukan oleh pemilik proyek. Jangan meminta pemilik mengubah kode sebelum agent menyelesaikan audit.

1. Ekstrak paket proyek ke satu folder lokal.
2. Pastikan `ai4i2020.csv` berada pada folder data yang ditentukan.
3. Jalankan `notebooks/SPK_EKSPERIMEN_FINAL_TERPADU.ipynb` dari awal sampai akhir pada environment penelitian.
4. Buka folder `outputs_spk_final_terpadu/model_artifacts`.
5. Salin `outputs_spk_final_terpadu/model_artifacts/selected_model.joblib` dan `model_metadata.json` ke folder `model_artifacts/` pada root proyek. Pastikan metadata berasal dari environment yang sama dengan model tersebut.
6. Berikan ZIP paket kepada coding agent dan minta **Fase 0 saja** terlebih dahulu.
7. Kirim kembali laporan Fase 0 kepada ChatGPT untuk diperiksa sebelum mengizinkan Fase 1.
8. Setelah aplikasi lokal lolos pengujian, baru lanjutkan hosting Ubuntu.

## Pekerjaan metodologi yang masih harus dikonfirmasi ke dosen

- Matriks AHP yang ada pada workbook saat ini merupakan asumsi peneliti; draft artikel menyebut penilaian pakar. Dapatkan sepuluh penilaian berpasangan dari pakar atau minta persetujuan dosen untuk menyesuaikan metodologi. Jangan menyebut asumsi sebagai penilaian pakar.
- Ada dua definisi Recall@K pada dokumen yang tersedia. Dashboard menampilkan keduanya dengan nama yang dibedakan; peneliti harus memilih definisi utama artikel sesuai versi proposal yang disetujui dosen.
- Bandingkan peringkat 111 manual dan 113 sistem secara deskriptif. Uji reproduksi rumus tetap memakai 111 input yang sama.

---

# 15. PROMPT AWAL UNTUK CODING AGENT

```text
Anda adalah coding agent yang membangun website satu halaman untuk Sistem Pendukung Keputusan Prioritas Pemeliharaan Prediktif Mesin Industri.

Baca PRD.md seluruhnya dan ikuti keputusan proyek yang dikunci pada Bagian 0.

Sumber tunggal hasil untuk artikel dan dashboard adalah output dari SPK_EKSPERIMEN_FINAL_TERPADU.ipynb. Notebook ini menggabungkan training RF revisi (berasal dari RF_SMOTENC_REVISI(1).ipynb) dengan verifikasi AHP/TOPSIS dan Excel (berasal dari SPK_Python_vs_Excel.ipynb). HITUNG MANUAL SPK.xlsx adalah sumber pembanding manual historis dengan 111 alternatif. Output awal RF terbaru menghasilkan 113 alternatif, tetapi angka final wajib diambil dari eksekusi notebook induk pada environment penelitian.

Teknologi: Python FastAPI, HTML5, CSS3, JavaScript vanilla, Chart.js, Docker Compose, Nginx. Dashboard harus satu halaman.

Mulai HANYA dari Fase 0. Audit semua file, cek artifact selected_model.joblib dan model_metadata.json, verifikasi workbook dan notebook, lalu laporkan sumber kebenaran, file yang kurang, hasil pengecekan, dan masalah yang ditemukan. Jangan langsung membangun UI.

Jangan mengarang angka, jangan mengubah hasil agar cocok, jangan menyebut matriks AHP asumsi peneliti sebagai penilaian pakar, jangan menyebut rasio jumlah alternatif sebagai akurasi. Jika ada hasil berbeda, berhenti dan laporkan sebelum melanjutkan.
```

---

**Akhir PRD versi 3.0.** Perubahan metode, parameter, sumber data, atau definisi metrik harus dicatat dan disetujui peneliti sebelum diterapkan.
