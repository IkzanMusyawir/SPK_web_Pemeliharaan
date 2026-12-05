# Dashboard SPK Prioritas Pemeliharaan Prediktif Mesin Industri

Aplikasi web satu halaman (*Single Page Application*) untuk **Sistem Pendukung Keputusan (SPK)** penentuan prioritas pemeliharaan prediktif mesin industri dengan menggabungkan **Random Forest (`RF-SMOTENC`) → Analytical Hierarchy Process (`AHP`) → Technique for Order Preference by Similarity to Ideal Solution (`TOPSIS`)**.

Sistem ini dibangun menggunakan **FastAPI** (Python 3.13) pada backend dan HTML/CSS/JavaScript responsif pada frontend (tampilan *Modern Monochrome Industrial Analytics* yang mendukung desktop, tablet, maupun ponsel serta **dwibahasa `ID | EN`**).

---

## Daftar Isi

1. [Deskripsi Sistem & Arsitektur](#1-deskripsi-sistem--arsitektur)
2. [Deskripsi Dataset (`AI4I 2020`)](#2-deskripsi-dataset-ai4i-2020)
3. [Metodologi & Alur Perhitungan](#3-metodologi--alur-perhitungan)
4. [Fitur Utama Dashboard](#4-fitur-utama-dashboard)
5. [Struktur Proyek](#5-struktur-proyek)
6. [Panduan Instalasi & Menjalankan Aplikasi](#6-panduan-instalasi--menjalankan-aplikasi)
7. [Panduan Penggunaan Web](#7-panduan-penggunaan-web)
8. [Daftar Endpoint API](#8-daftar-endpoint-api)
9. [Pengujian & Verifikasi](#9-pengujian--verifikasi)
10. [Batas Interpretasi & Keamanan](#10-batas-interpretasi--keamanan)

---

## 1. Deskripsi Sistem & Arsitektur

Pada lingkungan industri, tidak semua mesin yang berpotensi mengalami kegagalan dapat diperiksa secara bersamaan karena keterbatasan teknisi dan waktu pemeliharaan. Sistem ini menyelesaikan permasalahan tersebut melalui dua tahap utama:

1. **Deteksi / Penyaringan (`Random Forest + SMOTENC`):** Memprediksi kondisi setiap observasi mesin dari data sensor (`Normal` vs `Diprediksi gagal`) serta menghitung probabilitas kegagalan (`Pfailure`).
2. **Pembobotan & Pemeringkatan (`AHP + TOPSIS`):** Hanya observasi yang diprediksi gagal (kelas `1`) yang diteruskan ke tahap **TOPSIS** untuk diurutkan tingkat prioritas pemeriksaannya menggunakan bobot kriteria dari **AHP**.

**Teknologi yang digunakan:**
- **Backend:** Python `3.13.5`, FastAPI `0.128.2`, Uvicorn `0.48.0`, Pydantic
- **Machine Learning & Data:** `scikit-learn==1.8.0`, `imbalanced-learn==0.14.1`, `pandas==2.2.3`, `numpy==2.3.5`, `scipy==1.17.0`, `joblib==1.5.3`, `openpyxl==3.1.5`
- **Frontend:** HTML5, CSS3 (desain monokrom responsif + ikon vektor SVG), Vanilla JavaScript ES6+ (`ID | EN`)

---

## 2. Deskripsi Dataset (`AI4I 2020`)

Dataset utama yang digunakan dalam penelitian ini adalah **AI4I 2020 Predictive Maintenance Dataset** ([UCI Machine Learning Repository, DOI: `10.24432/C5HS5C`](https://doi.org/10.24432/C5HS5C)) yang tersimpan di [`data/ai4i2020.csv`](data/ai4i2020.csv).

### Ringkasan Statistik Dataset
- **Total observasi:** `10.000` baris, `14` kolom
- **Distribusi kelas target (`Machine failure`):**
  - `0` (Normal): **9.661 observasi** (`96,61%`)
  - `1` (Gagal): **339 observasi** (`3,39%`) — bersifat *imbalanced*
- **Distribusi tipe mesin (`Type`):**
  - `L` (*Low*): **6.000 observasi** (`60,00%`)
  - `M` (*Medium*): **2.997 observasi** (`29,97%`)
  - `H` (*High*): **1.003 observasi** (`10,03%`)
- **Pembagian Data (*Stratified Split* 80:20, `random_state=42`):**
  - **Data Latih (`8.000` baris):** `7.729` normal + `271` gagal
  - **Data Uji (`2.000` baris):** `1.932` normal + `68` gagal

### Daftar Fitur & Rentang Nilai Sensor

| Kolom | Peran | Tipe / Satuan | Rentang pada AI4I 2020 | Keterangan |
|---|---|---|---|---|
| `UDI` | Identitas | String / Integer | `1` – `10000` | ID unik observasi *(opsional saat unggah data baru)* |
| `Product ID` | Identitas | String | `L/M/H + nomor` | Tidak digunakan sebagai fitur prediksi |
| `Type` | Fitur RF | Kategori (`L`/`M`/`H`) | `L`, `M`, `H` | Varian kualitas produk / mesin |
| `Air temperature [K]` | Fitur RF & Kriteria `C1` | Numerik (Kelvin) | `295,3` – `304,5 K` | Suhu udara lingkungan |
| `Process temperature [K]` | Fitur RF & Kriteria `C2` | Numerik (Kelvin) | `305,7` – `313,8 K` | Suhu proses kerja mesin |
| `Rotational speed [rpm]` | Fitur RF & Kriteria `C3` | Numerik (rpm) | `1.168` – `2.886 rpm` | Kecepatan putaran poros |
| `Torque [Nm]` | Fitur RF & Kriteria `C4` | Numerik (Nm) | `3,8` – `76,6 Nm` | Torsi beban kerja |
| `Tool wear [min]` | Fitur RF & Kriteria `C5` | Numerik (menit) | `0` – `253 min` | Akumulasi keausan pahat/alat |
| `Machine failure` | Label Evaluasi | Biner (`0`/`1`) | `0` atau `1` | **Opsional**, hanya untuk menghitung metrik evaluasi |
| `TWF, HDF, PWF, OSF, RNF` | Sub-label dataset | Biner (`0`/`1`) | `0` atau `1` | Indikator mode kegagalan (tidak dipakai sebagai fitur prediksi) |

---

## 3. Metodologi & Alur Perhitungan

### Tahap 1 — Klasifikasi Random Forest (`RF-SMOTENC`)
- **Artefak model:** [`artifacts/model_artifacts/selected_model.joblib`](artifacts/model_artifacts/selected_model.joblib) (pipeline lengkap termasuk `StandardScaler` & encoding kategori; metadata tercatat pada [`model_metadata.json`](artifacts/model_artifacts/model_metadata.json), versi `rf-smotenc-final-terpadu-1.0`).
- **Parameter pelatihan:** `RandomForestClassifier(n_estimators=100, max_depth=16, max_features='sqrt', random_state=42)` dengan `SMOTENC(categorical_features=[0], k_neighbors=5, random_state=42)` yang diterapkan **hanya pada data latih**.
- **Aturan klasifikasi:** Prediksi kelas `1` (*Diprediksi gagal*) jika `Pfailure > 0,50`.
- **Hasil evaluasi pada 2.000 data uji:**
  - `TP = 51`, `FP = 62`, `FN = 17`, `TN = 1.870`
  - `Accuracy = 96,05%` | `Precision = 45,13%` | `Recall = 75,00%` | `F1-score = 56,35%`
  - Sebanyak **113 observasi** lolos penyaringan RF untuk diperingkat oleh TOPSIS.

### Tahap 2 — Pembobotan Kriteria (`AHP`)
Lima kriteria sensor diberi bobot prioritas menggunakan **AHP**. Matriks bawaan (**Profil Dasar v1.0**) memiliki `λmaks = 5,0153`, `CI = 0,0038`, `RI = 1,12`, dan **`CR = 0,0034`** ($\le 0,10$ / konsisten):

| Kode | Kriteria | Arah TOPSIS | Bobot Profil Dasar v1.0 |
|---|---|---|---|
| `C1` | `Air temperature [K]` | **Benefit** | `0,081529` (`8,15%`) |
| `C2` | `Process temperature [K]` | **Benefit** | `0,081529` (`8,15%`) |
| `C3` | `Rotational speed [rpm]` | **Cost** | `0,149089` (`14,91%`) |
| `C4` | `Torque [Nm]` | **Benefit** | `0,249919` (`24,99%`) |
| `C5` | `Tool wear [min]` | **Benefit** | `0,437933` (`43,79%`) |

*(Pada dashboard, pengguna juga dapat mengatur bobot AHP secara manual melalui mode **Atur Bobot Langsung (%)** maupun **Atur Matriks Berpasangan Saaty**).*

### Tahap 3 — Pemeringkatan Prioritas (`TOPSIS`)
Dihitung pada kandidat prediksi kelas `1` (minimal 2 alternatif) menggunakan nilai sensor asli (tanpa standardisasi ulang):
1. Normalisasi vektor: $r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{i=1}^{m} x_{ij}^2}}$
2. Matriks ternormalisasi terbobot: $v_{ij} = w_j \cdot r_{ij}$
3. Solusi ideal positif ($A^+$) & negatif ($A^-$) sesuai arah **Benefit** / **Cost**
4. Jarak Euclidean ($D_i^+$, $D_i^-$) dan nilai preferensi relatif: $V_i = \frac{D_i^-}{D_i^+ + D_i^-}$
5. Alternatif diurutkan dari nilai **$V_i$ terbesar** sebagai **Rank 1**. (`Pfailure` hanya informasi pendukung, bukan kriteria TOPSIS).

---

## 4. Fitur Utama Dashboard

1. **Tiga Jalur Input Data (`Langkah 01`):**
   - **Unggah File (`.csv` / `.xlsx`):** Validasi skema otomatis, pratinjau 10 baris pertama, batas maksimum `8 MB` & `10.000` baris, serta tombol **Unduh Template CSV**.
   - **Input Manual:** Pengisian baris per baris hingga `500` observasi per batch.
   - **Data Uji Penelitian:** Eksekusi cepat `2.000` data uji AI4I 2020.
2. **Panel Klasifikasi Random Forest (`Langkah 02`):** Ringkasan metrik, tabel hasil prediksi dengan pencarian `UDI`/status, filter kelas (`0`/`1`), dan paginasi.
3. **Panel Pengaturan AHP (`Langkah 03`):**
   - **Profil Dasar v1.0 (Bawaan)**
   - **Atur Bobot Langsung (%)** *(slider & input numerik dengan normalisasi otomatis ke 100%)*
   - **Atur Matriks Berpasangan (Saaty `1/9`–`9`)** *(perhitungan `λmaks`, `CI`, `CR` real-time)*
   - Tombol **Terapkan & Hitung Ulang TOPSIS** dan **Kembalikan ke Profil Dasar v1.0**.
4. **Panel Peringkat TOPSIS (`Langkah 04`):** Grafik batang Top 10 prioritas tertinggi, badge peringkat Top 1–3, tabel lengkap (`D+`, `D−`, `Vi`, `Rank`), filter tampilan (`Top 10`, `Top 20`, `Bottom 5`), dan detail matriks.
5. **Verifikasi & Evaluasi (`Langkah 05` & `06`):**
   - Uji reproduksi TOPSIS pada `111` input identik Excel vs Python (`111/111` peringkat sama; selisih $V_i \le 1{,}11 \times 10^{-16}$).
   - Perbandingan *end-to-end* manual (`111` alternatif) vs sistem (`113` alternatif) dengan *outer join* `UDI`, Korelasi Spearman, Kendall $\tau$, indeks Jaccard, serta irisan Top 20 & Bottom 5.
   - Confusion matrix, `Accuracy`, `Precision`, `Recall`, `F1-score`, `Precision@K`, dan `Recall@K` (jika label aktual tersedia).
6. **Ekspor Laporan:** Unduh berkas **Excel Lengkap (`.xlsx`)** (multi-sheet) dan **CSV** (peringkat, prediksi, perbandingan).
7. **Dwibahasa (`ID | EN`) & Responsif:** Pemilih bahasa instan pada topbar serta tata letak optimal di layar desktop, tablet, dan HP.

---

## 5. Struktur Proyek

```text
SPK_web_Pemeliharaan/
├── artifacts/
│   └── model_artifacts/
│       ├── selected_model.joblib       # Pipeline model RF-SMOTENC terlatih
│       ├── model_metadata.json         # Metadata versi Python/library, parameter, & metrik
│       └── README_MODEL.txt
├── backend/
│   ├── app.py                          # Server FastAPI, endpoint API, & ekspor XLSX/CSV
│   └── spk_core.py                     # Validasi input, RF, AHP, TOPSIS, evaluasi, & komparasi
├── data/
│   └── ai4i2020.csv                    # Dataset AI4I 2020 (10.000 observasi)
├── docs/
│   ├── AHP_PROFILE_V1.md               # Dokumentasi Profil AHP Dasar v1.0
│   ├── IMPLEMENTATION_STATUS.md        # Status implementasi & hasil pengujian
│   ├── OPEN_ISSUES.md                  # Catatan metodologi & batasan terbuka
│   └── SOURCE_OF_TRUTH.md              # Acuan angka eksperimen final
├── frontend/
│   ├── index.html                      # Struktur antarmuka satu halaman
│   ├── styles.css                      # Desain modern monochrome & responsif mobile
│   └── app.js                          # Logika UI, AHP manual, tabel, chart, & i18n (ID/EN)
├── notebooks/
│   ├── SPK_EKSPERIMEN_FINAL_TERPADU.ipynb
│   └── SPK_EKSPERIMEN_FINAL_TERPADU_DIEKSEKUSI_MODEL.ipynb
├── references/
│   ├── HITUNG MANUAL SPK.xlsx          # Workbook referensi hitungan manual Excel (111 alternatif)
│   ├── HASIL_EKSPERIMEN_FINAL_TERPADU.xlsx
│   ├── Prediksi_RF_2000.csv
│   ├── Ranking_TOPSIS_Sistem.csv
│   ├── Validasi_TOPSIS_111_Input_Sama.csv
│   └── Perbandingan_Manual_vs_Sistem.csv
├── tests/
│   └── test_core.py                    # Unit test inti RF, AHP, TOPSIS, & API
├── .env.example
├── .gitignore
├── .python-version                     # 3.13.5
├── Dockerfile                          # Container image Python 3.13 (port ${PORT:-8000})
├── docker-compose.yml                  # Orkestrasi container lokal (port 8000)
├── JALANKAN_SPK_ONLINE.bat             # Peluncur cepat Windows + Cloudflare Tunnel
├── requirements.txt                    # Dependensi Python terkunci
└── README.md
```

---

## 6. Panduan Instalasi & Menjalankan Aplikasi

> **Catatan Versi Python & Pustaka:** Artefak model `selected_model.joblib` memerlukan **Python 3.13** (`.python-version`: `3.13.5`) dan versi pustaka tepat sesuai `requirements.txt` (`numpy==2.3.5`, `pandas==2.2.3`, `scikit-learn==1.8.0`, `imbalanced-learn==0.14.1`). Jika versi pustaka tidak sesuai, sistem akan menonaktifkan mode *live model* untuk data baru demi keamanan serialisasi dan hanya mengizinkan mode *Data Uji Penelitian*.

### Langkah 1 — Clone Repository

```bash
git clone https://github.com/IkzanMusyawir/SPK_web_Pemeliharaan.git
cd SPK_web_Pemeliharaan
```

### Langkah 2A — Menjalankan di Windows (PowerShell)

```powershell
py -3.13 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

*(Jika `py -3.13` tidak tersedia tetapi Python default Anda versi 3.13, ganti baris pertama menjadi `python -m venv .venv`).*  
Buka browser dan akses: **`http://127.0.0.1:8000`**

### Langkah 2B — Menjalankan di Linux / macOS

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn backend.app:app --host 0.0.0.0 --port 8000
```

Buka browser dan akses: **`http://127.0.0.1:8000`**

### Langkah 2C — Menjalankan via Docker Compose *(Paling Praktis)*

Tidak perlu menginstal Python `3.13.5` secara lokal jika sudah memiliki Docker:

```bash
docker compose up --build
```

Buka browser dan akses: **`http://localhost:8000`**

### Opsi Publikasi Cepat dari Laptop (Windows + Cloudflare Tunnel)
Setelah `.venv` terpasang dan `cloudflared.exe` diletakkan di root proyek, klik dua kali **`JALANKAN_SPK_ONLINE.bat`** untuk menjalankan server sekaligus membuka URL HTTPS publik sementara (`*.trycloudflare.com`).

---

## 7. Panduan Penggunaan Web

1. **Periksa Status Model:** Di bagian atas (*Hero / Status Model*), pastikan status menunjukkan **`Model live siap`** (`RF-SMOTENC`). Anda dapat mengganti bahasa tampilan antara **`ID`** dan **`EN`** kapan saja lewat tombol di pojok kanan atas.
2. **Masukkan Data (Langkah 01):**
   - **Data Uji Penelitian:** Buka tab *Data Uji Penelitian* $\rightarrow$ klik **Analisis Data Uji** untuk langsung memproses `2.000` baris test set AI4I 2020.
   - **Unggah File Baru:** Siapkan `.csv` / `.xlsx` dengan 6 kolom wajib (`Type`, `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, `Tool wear [min]`) $\rightarrow$ pilih file $\rightarrow$ klik **Validasi & Pratinjau** $\rightarrow$ klik **Jalankan Analisis**. *(Template dapat diunduh lewat **Unduh Template CSV**).*
   - **Input Manual:** Masukkan nilai sensor baris demi baris $\rightarrow$ **Tambahkan ke Daftar** (minimal 2 baris yang diprediksi gagal untuk dapat diperingkat TOPSIS) $\rightarrow$ klik **Analisis Data Manual**.
3. **Lihat Hasil Klasifikasi RF (Langkah 02):** Cek jumlah prediksi kelas `1` (gagal), probabilitas `Pfailure`, serta cari atau filter data pada tabel.
4. **Atur Bobot AHP (Langkah 03):**
   - Gunakan **Profil Dasar v1.0 (Bawaan)** untuk hasil acuan penelitian, **atau**
   - Pilih **Atur Bobot Langsung (%)** untuk menggeser persentase tiap kriteria secara langsung, **atau**
   - Pilih **Atur Matriks Berpasangan (Saaty)** untuk mengubah nilai perbandingan berpasangan (`1/9`–`9`) dan memantau `CR ≤ 0,10`.
   - Jika analisis sudah berjalan, klik **Terapkan & Hitung Ulang TOPSIS** untuk melihat perubahan peringkat secara instan.
5. **Analisis Peringkat & Ekspor (Langkah 04–06):** Periksa grafik Top 10, tabel ranking (`Vi`, `D+`, `D−`), bagian Verifikasi & Evaluasi, lalu unduh laporan **Excel Lengkap** atau **CSV**.

---

## 8. Daftar Endpoint API

| Method | Endpoint | Fungsi |
|---|---|---|
| `GET` | `/` | Halaman utama dashboard web |
| `GET` | `/api/health` / `/api/status` | Status layanan, kesiapan model, dan info referensi |
| `GET` | `/api/config` | Daftar fitur, kriteria TOPSIS, dan konfigurasi AHP default |
| `GET` | `/api/ahp/default` | Profil AHP Dasar v1.0 |
| `POST` | `/api/ahp/calculate` | Hitung ulang bobot dan CR dari matriks berpasangan 5×5 |
| `POST` | `/api/ahp/weights` | Normalisasi bobot langsung dan bentuk matriks rasio konsisten |
| `GET` | `/api/template/csv` | Unduh contoh template input CSV |
| `POST` | `/api/validate` | Validasi berkas CSV/XLSX dan kembalikan pratinjau 10 baris |
| `POST` | `/api/analyze/upload` | Jalankan pipeline RF + AHP + TOPSIS dari unggahan file |
| `POST` | `/api/analyze/manual` | Jalankan pipeline dari input manual JSON |
| `POST` | `/api/analyze/demo` | Jalankan pipeline pada 2.000 baris test set AI4I 2020 |
| `GET` | `/api/export/{analysis_id}.xlsx` | Unduh laporan hasil analisis lengkap format Excel |
| `GET` | `/api/export/{analysis_id}.csv` | Unduh hasil `ranking`, `predictions`, atau `comparison` format CSV |

---

## 9. Pengujian & Verifikasi

Untuk menjalankan seluruh unit test inti (`tests/test_core.py`):

```bash
# Jika pytest dan httpx terpasang:
pytest -q

# Atau jalankan pengujian fungsi inti langsung dengan Python:
python -c "import tests.test_core as t; t.test_ahp_reference_is_consistent(); t.test_topsis_returns_ordered_scores(); t.test_final_research_reference_has_2000_rows_and_113_candidates(); t.test_same_input_topsis_verification_matches_all_111(); t.test_manual_vs_system_is_an_outer_join_not_accuracy(); t.test_duplicate_udi_blocks_manual_comparison(); t.test_rejects_over_10000_rows(); t.test_live_model_artifact_can_predict_new_rows(); t.test_ahp_from_weights_normalizes_and_is_consistent(); print('ALL CORE TESTS PASSED')"
```

---

## 10. Batas Interpretasi & Keamanan

- **Dataset Sintetis:** Model dilatih menggunakan data sintetis **AI4I 2020**. Kinerja pada mesin industri nyata belum tervalidasi secara eksternal; gunakan keluaran sistem sebagai prioritas pemeriksaan awal, bukan pengganti inspeksi teknisi atau prosedur keselamatan kerja.
- **Arti Skor $V_i$:** $V_i$ adalah skor preferensi relatif di dalam kelompok alternatif pada satu batch analisis (bukan probabilitas kegagalan atau *Remaining Useful Life*).
- **Privasi Data:** Data unggahan diproses di memori sementara selama maksimal 30 menit (`RESULT_TTL_SECONDS = 1800`) dan tidak disimpan permanen ke disk.
- **Batas Keamanan Input:** Ukuran unggahan maksimal **8 MB**, maksimal **10.000 baris**, hanya menerima ekstensi `.csv` dan `.xlsx`, serta memiliki sanitasi formula CSV/Excel terhadap *formula injection*.
