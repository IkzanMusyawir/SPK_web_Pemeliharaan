# Sumber Kebenaran dan Angka Acuan Dashboard

## Sumber data/eksperimen

- Notebook utama: `notebooks/SPK_EKSPERIMEN_FINAL_TERPADU.ipynb`.
- Dataset: `data/ai4i2020.csv`.
- Hasil eksperimen: `references/HASIL_EKSPERIMEN_FINAL_TERPADU.xlsx`.
- Prediksi test set: `references/Prediksi_RF_2000.csv`.
- Ranking sistem: `references/Ranking_TOPSIS_Sistem.csv`.
- Referensi Excel historis: `references/HITUNG MANUAL SPK.xlsx`.
- Validasi 111 input yang sama: `references/Validasi_TOPSIS_111_Input_Sama.csv`.
- Perbandingan UDI manual vs sistem: `references/Perbandingan_Manual_vs_Sistem.csv`.

## Pembagian data

Split stratified 80:20 dengan `random_state=42` menghasilkan 8.000 data latih dan 2.000 data uji. Jumlah kegagalan adalah 271 pada data latih dan 68 pada data uji.

## RF pada test set final

| Metrik | Nilai |
|---|---:|
| TP | 51 |
| FP | 62 |
| FN | 17 |
| TN | 1.870 |
| Accuracy | 0,9605 |
| Precision | 0,451327 |
| Recall | 0,750000 |
| F1 | 0,563536 |

Model terpilih menandai 113 observasi sebagai gagal. Dari jumlah itu, 51 memiliki label gagal aktual dan 62 merupakan false positive. Ada 17 kegagalan aktual di test set yang tidak lolos penyaringan RF.

## TOPSIS dan pembandingan

- Sistem pada eksperimen terbaru memeringkat 113 alternatif.
- Workbook manual historis memuat 111 alternatif.
- Outer join UDI: 105 UDI sama, 6 hanya ada di referensi manual, dan 8 hanya ada di sistem terbaru.
- Perbandingan dua kumpulan alternatif bukan pengukuran akurasi model. Rank dan Vi relatif terhadap kumpulan alternatif, sehingga dapat berubah ketika alternatif berubah.
- Pemeriksaan rumus TOPSIS yang adil menggunakan 111 alternatif identik: 111/111 peringkat sama; selisih Vi maksimum ≤ 1e-9.

## AHP

Kriteria: C1 suhu udara (benefit), C2 suhu proses (benefit), C3 kecepatan rotasi (cost), C4 torsi (benefit), C5 keausan pahat (benefit).

Matriks workbook saat ini menghasilkan CR sekitar 0,0034136264 dan bobot:

- C1: 0,0815294954
- C2: 0,0815294954
- C3: 0,1490888415
- C4: 0,2499189765
- C5: 0,4379331912

CR ≤ 0,1 menyatakan konsistensi internal matriks, bukan validasi bahwa bobot substantifnya benar. Untuk rilis dashboard dan artikel saat ini, matriks dan bobot tersebut dikunci sebagai **Profil AHP Dasar v1.0** agar seluruh keluaran menggunakan konfigurasi yang sama.

Status metodologisnya harus ditulis secara tepat: penelitian terdahulu dan dokumentasi dataset mendukung pemilihan lima variabel sensor serta relevansinya terhadap mekanisme kegagalan. Akan tetapi, angka perbandingan berpasangan pada matriks di atas merupakan penetapan peneliti yang diberi justifikasi literatur; angka tersebut **bukan bobot numerik yang disalin langsung dari satu artikel** dan **bukan hasil elisitasi pakar**. CR hanya menunjukkan konsistensi internal matriks.

Perubahan bobot pada versi berikutnya hanya dilakukan jika ditemukan penelitian yang benar-benar sebanding dengan kriteria dan konteks pemeringkatan ini, atau jika tersedia penilaian pakar. Setiap perubahan harus disertai sumber dan alasan perbandingan berpasangan, kemudian AHP, TOPSIS, hasil dashboard, serta tabel/grafik artikel dihitung ulang menggunakan profil versi baru.

## Metadata model dari artefak hasil eksperimen

- model: RF-SMOTENC
- model_version: `rf-smotenc-final-terpadu-1.0`
- Artefak: `selected_model.joblib` (pipeline lengkap) + `model_metadata.json`
- Python: 3.13.5
- NumPy: 2.3.5
- pandas: 2.2.3
- scikit-learn: 1.8.0
- imbalanced-learn: 0.14.1
- RF: `n_estimators=100`, `max_depth=16`, `max_features=sqrt`, `random_state=42`, `n_jobs=1`
- SMOTENC: categorical feature index `[0]`, strategy `auto`, random state 42, `k_neighbors=5`.

Versi paket pada `requirements.txt` mengikuti metadata eksekusi eksperimen final yang disertakan dalam workbook. Metadata JSON dari artefak model yang akan digunakan saat inference tetap menjadi pemeriksaan final.
