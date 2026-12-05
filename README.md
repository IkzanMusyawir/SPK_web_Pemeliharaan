# Dashboard SPK Prioritas Pemeliharaan Prediktif Mesin Industri

Aplikasi web satu halaman (*Single Page Application*) untuk Sistem Pendukung Keputusan (SPK) penentuan prioritas pemeliharaan prediktif mesin industri dengan alur **Random Forest (RF-SMOTENC) → AHP → TOPSIS**. Backend menggunakan **FastAPI** (Python 3.13) dan antarmuka menggunakan HTML, CSS, dan JavaScript responsif (desktop & mobile) dengan dukungan **dwibahasa (`ID` | `EN`)**.

---

## Fitur Utama

1. **Tiga Jalur Input Data (`Langkah 01`):**
   - **Unggah File (`.csv` / `.xlsx`):** Maksimum 8 MB dan 10.000 baris, dilengkapi validasi skema dan pratinjau 10 baris pertama serta unduhan template CSV.
   - **Input Manual:** Input baris per baris hingga 500 observasi dalam satu batch.
   - **Data Uji Penelitian:** Memuat langsung 2.000 observasi *test set* AI4I 2020 (*stratified split* 80:20, `random_state=42`).
2. **Klasifikasi Random Forest (`Langkah 02`):**
   - Memuat pipeline terlatih **RF-SMOTENC** ([`selected_model.joblib`](artifacts/model_artifacts/selected_model.joblib)) beserta preprocessing (tanpa melatih ulang saat unggahan).
   - Memprediksi status gagal/normal serta probabilitas `Pfailure` (threshold `> 0,50`). Hanya observasi yang diprediksi gagal (kelas `1`) yang diteruskan ke TOPSIS.
3. **Pembobotan Kriteria AHP (`Langkah 03`):**
   - **Profil Dasar v1.0 (Bawaan):** Matriks 5×5 penelitian dengan `CR = 0,0034` (`C1` 8,15%, `C2` 8,15%, `C3` 14,91%, `C4` 24,99%, `C5` 43,79%).
   - **Atur Bobot Langsung (%):** Penyesuaian bobot `C1`–`C5` via slider/angka dengan normalisasi otomatis ke 100%.
   - **Atur Matriks Berpasangan (Saaty):** Edit matriks perbandingan skala Saaty (`1/9` s.d. `9`) dengan perhitungan ulang bobot, $\lambda_{\max}$, `CI`, `RI`, dan validasi konsistensi `CR ≤ 0,10`.
   - Dilengkapi tombol **Terapkan & Hitung Ulang TOPSIS** dan **Kembalikan ke Profil Dasar v1.0**.
4. **Pemeringkatan Prioritas TOPSIS (`Langkah 04`):**
   - Menghitung normalisasi vektor, matriks terbobot, solusi ideal ($A^+, A^-$), jarak ($D^+, D^-$), indeks preferensi ($V_i$), grafik Top 10, pencarian, filter, dan paginasi (minimal 2 alternatif diprediksi gagal).
5. **Verifikasi & Evaluasi (`Langkah 05` & `06`):**
   - Uji reproduksi rumus TOPSIS pada 111 input identik (`111/111` peringkat sama; selisih $V_i \le 1{,}11 \times 10^{-16}$).
   - Perbandingan *end-to-end* berdasarkan `UDI` antara referensi workbook manual (111 alternatif) dan sistem final (113 alternatif), lengkap dengan korelasi Spearman, Kendall $\tau$, indeks Jaccard, dan irisan Top 20 / Bottom 5.
   - Confusion Matrix (`TP`, `FP`, `FN`, `TN`), `Accuracy`, `Precision`, `Recall`, `F1-score`, `Precision@K`, dan `Recall@K` apabila data menyertakan kolom label aktual `Machine failure`.
6. **Ekspor Laporan:** Unduh workbook **Excel Lengkap (`.xlsx`)** serta **CSV** (peringkat, prediksi, dan perbandingan).
7. **Pengaturan Bahasa (`ID | EN`):** Pemilih bahasa pada bilah atas untuk beralih antara Bahasa Indonesia dan Bahasa Inggris secara menyeluruh tanpa mengubah istilah teknis inti.

---

## Struktur Proyek

```text
SPK_web_Pemeliharaan/
├── artifacts/model_artifacts/   # Pipeline model RF-SMOTENC (selected_model.joblib) & metadata
├── backend/                     # Aplikasi FastAPI (app.py) & logika inti RF/AHP/TOPSIS (spk_core.py)
├── data/                        # Dataset AI4I 2020 (ai4i2020.csv)
├── docs/                        # Dokumentasi status implementasi, sumber kebenaran, & profil AHP
├── frontend/                    # Antarmuka SPA responsif (index.html, styles.css, app.js)
├── notebooks/                   # Notebook eksperimen final terpadu
├── references/                  # Workbook hitung manual Excel & berkas referensi CSV validasi
├── tests/                       # Unit test inti (test_core.py)
├── .python-version              # Versi Python acuan (3.13.5)
├── requirements.txt             # Versi pustaka Python terkunci sesuai metadata model
├── Dockerfile                   # Konfigurasi container Docker
└── docker-compose.yml           # Konfigurasi Docker Compose (port 8000)
```

---

## Cara Menjalankan Aplikasi (Setelah Clone Repository)

> **Penting mengenai versi Python & pustaka:** Artefak model `selected_model.joblib` memerlukan **Python 3.13** (tercatat `3.13.5` di `.python-version`) dan versi pustaka persis seperti di `requirements.txt` (`numpy==2.3.5`, `pandas==2.2.3`, `scikit-learn==1.8.0`, `imbalanced-learn==0.14.1`). Jika versi pustaka tidak cocok, mode *live model* untuk data baru akan diblokir oleh validasi keamanan metadata dan hanya mode *Data Uji Penelitian* yang aktif.

### 1. Clone Repository

```bash
git clone https://github.com/IkzanMusyawir/SPK_web_Pemeliharaan.git
cd SPK_web_Pemeliharaan
```

### 2. Menjalankan di Windows (PowerShell)

```powershell
py -3.13 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

*(Jika `py -3.13` tidak dikenali tetapi Python 3.13 adalah Python default Anda, gunakan `python -m venv .venv`).*  
Setelah server berjalan, buka browser dan akses: **`http://127.0.0.1:8000`**

### 3. Menjalankan di Linux / macOS

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn backend.app:app --host 0.0.0.0 --port 8000
```

Buka browser dan akses: **`http://127.0.0.1:8000`**

### 4. Menjalankan dengan Docker Compose (Paling Praktis — Tidak Perlu Instal Python 3.13 Lokal)

```bash
docker compose up --build
```

Buka browser dan akses: **`http://localhost:8000`**

---

## Format Data Masukan (CSV / XLSX)

Setiap baris mewakili satu observasi mesin. Kolom wajib:

| Kolom | Keterangan |
|---|---|
| `Type` | Kategori `L`, `M`, atau `H` (sepadan dengan dataset AI4I 2020) |
| `Air temperature [K]` | Suhu udara dalam Kelvin |
| `Process temperature [K]` | Suhu proses dalam Kelvin |
| `Rotational speed [rpm]` | Kecepatan rotasi dalam rpm |
| `Torque [Nm]` | Torsi dalam Nm |
| `Tool wear [min]` | Keausan pahat dalam menit |

- `UDI` / ID mesin bersifat opsional (otomatis dibuat jika kosong).
- `Machine failure` / `Aktual` (`0` atau `1`) bersifat opsional dan hanya dipakai untuk menghitung metrik evaluasi; **tidak** menjadi fitur prediksi.
- Template CSV dapat diunduh langsung melalui tautan **Unduh Template CSV** di dashboard.

---

## Menjalankan Pengujian Inti

```bash
python -c "import tests.test_core as t; t.test_ahp_reference_is_consistent(); t.test_topsis_returns_ordered_scores(); t.test_final_research_reference_has_2000_rows_and_113_candidates(); t.test_same_input_topsis_verification_matches_all_111(); t.test_manual_vs_system_is_an_outer_join_not_accuracy(); t.test_duplicate_udi_blocks_manual_comparison(); t.test_rejects_over_10000_rows(); t.test_live_model_artifact_can_predict_new_rows(); t.test_ahp_from_weights_normalizes_and_is_consistent(); print('ALL CORE TESTS PASSED')"
```

---

## Batas Interpretasi & Keamanan

- Model dilatih menggunakan dataset sintetis **AI4I 2020**. Kinerja pada mesin industri nyata belum tervalidasi sehingga hasil dashboard digunakan sebagai alat bantu prioritas pemeriksaan, bukan pengganti inspeksi teknisi atau prosedur keselamatan.
- Nilai **$V_i$** merupakan indeks preferensi relatif di dalam kelompok kandidat pada analisis saat itu, bukan probabilitas kegagalan maupun ukuran tingkat keparahan absolut.
- Data unggahan hanya diproses di memori sementara (maksimal 30 menit) dan tidak disimpan permanen ke disk.
- Batas unggahan: maksimum **8 MB**, maksimal **10.000 baris**, format `.csv` atau `.xlsx`.
