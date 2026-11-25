# PRD — Dashboard Satu Halaman SPK Prioritas Pemeliharaan Mesin

## 1. Tujuan
Membangun aplikasi web satu halaman yang mengeksekusi alur penelitian final:

`Input data → Random Forest terpilih → penyaringan prediksi kelas 1 → AHP → TOPSIS → peringkat → evaluasi/perbandingan → ekspor`.

Sumber RF final adalah `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb`, yang menggabungkan training RF revisi pengguna dengan validasi rumus AHP/TOPSIS dari workbook manual. Workbook `HITUNG MANUAL SPK.xlsx` adalah referensi historis 111 alternatif.

## 2. Pengguna
- Peneliti/Admin: menjalankan demonstrasi penelitian, mengubah profil matriks AHP, melihat verifikasi manual vs sistem, mengunduh hasil.
- Operator/Teknisi: mengunggah data sensor atau menginput batch mesin baru, melihat prediksi, peringkat, dan saran prioritas pemeriksaan.
- Penguji/Viewer: melihat hasil analisis dan tahapan perhitungan. Implementasi MVP berjalan tanpa akun; akses publik harus dilindungi sebelum hosting internet.

## 3. Sumber kebenaran
- RF: model `selected_model.joblib` dan `model_metadata.json` dari folder output eksekusi final notebook terpadu yang sama.
- Data demonstrasi: `ai4i2020.csv`, test set stratified 80:20 `random_state=42`.
- Referensi perhitungan manual: `HITUNG MANUAL SPK.xlsx`, sheet `TOPSIS` (111 alternatif) dan `AHP`.
- Jangan menyetel hasil atau parameter agar prediksi RF terbaru menjadi 111. Hasil terbaru pada notebook pengguna adalah 113 alternatif.
- Workbook manual adalah hasil historis; notebook terbaru menghitung TOPSIS pada 113 alternatif dan membandingkannya berdasarkan UDI.

## 4. Ketentuan metode
- RF memprediksi menggunakan `Type` dan lima sensor. UDI/Product ID hanya identitas; Machine failure hanya label evaluasi; TWF/HDF/PWF/OSF/RNF tidak menjadi fitur.
- Threshold mengikuti metadata model (0,50; prediksi kelas 1 jika `Pfailure > 0,50`).
- TOPSIS hanya memakai observasi yang diprediksi kelas 1; sampel sintetis SMOTENC tidak pernah menjadi alternatif.
- AHP memakai 5 kriteria. Profil bawaan dari workbook diberi status **asumsi peneliti, belum penilaian pakar**. Jangan menyebut pakar atau hasil expert.
- C1, C2, C4, C5 benefit; C3 cost.
- Pfailure hanya informasi tambahan, bukan kriteria keenam.
- Vi adalah indeks prioritas relatif terhadap batch yang dihitung, bukan probabilitas gagal atau tingkat keparahan.
- Machine failure aktual bersifat opsional pada input. Bila ada, label hanya dipakai untuk evaluasi.
- Recall@K penyebut seluruh test (68) dilaporkan terpisah dari Recall@K di antara kandidat (51); jangan menggabungkan namanya tanpa definisi.

## 5. Fitur satu halaman
1. Input: upload CSV/XLSX, input manual satu baris lalu tambah ke batch, atau muat test set penelitian 2.000 baris.
2. Ringkasan jumlah observasi, prediksi gagal/normal, dan jumlah kandidat TOPSIS.
3. RF: status prediksi dan probabilitas untuk seluruh baris.
4. AHP: matriks 5×5, bobot, lambda max, CI, RI, CR; resiprokal otomatis dan indikator CR.
5. TOPSIS: seluruh ranking dengan D+, D-, Vi; grafik Top 20; tabel dapat dicari, difilter, dan dipaginasi.
6. Perbandingan Excel vs sistem: join UDI, status sama/beda/tidak ditemukan, ringkasan coverage, kesesuaian peringkat absolut, Spearman, Top 20 dan Bottom 5 overlap.
7. Evaluasi: confusion matrix, Accuracy, Precision, Recall, F1, Precision@K dan dua definisi Recall@K bila aktual tersedia.
8. Ekspor Excel.

## 6. Antarmuka
- Satu halaman scroll vertikal; desain bersih, modern, responsif, berbahasa Indonesia.
- Tidak menggunakan React/Streamlit pada MVP; HTML/CSS/JavaScript biasa.
- Grafik SVG sederhana tanpa dependensi chart eksternal.
- Semua tabel dapat dicari dan dipaginasi.

## 7. Backend dan deployment
- FastAPI; pandas, NumPy, scikit-learn, imbalanced-learn, joblib, openpyxl.
- File model dimuat sekali saat aplikasi mulai; tidak ada retraining per upload.
- Versi NumPy, pandas, scikit-learn, dan imbalanced-learn harus cocok persis dengan metadata model. Jika mismatch, inference diblokir.
- Maksimum upload 8 MB, hanya CSV/XLSX.
- Data input tidak dikirim ke layanan pihak ketiga.
- Untuk hosting publik, aktifkan autentikasi, TLS/HTTPS, rate limiting, dan kebijakan penghapusan file.

## 8. Kriteria penerimaan
- Aplikasi menyajikan status model dan menolak analisis jika artefak hilang/mismatch.
- Test set AI4I menghasilkan 2.000 prediksi; hasil RF mengikuti artefak final.
- Pada validasi referensi manual, TOPSIS 111 input yang sama harus sesuai Excel dalam toleransi 1e-9 untuk Vi dan sama persis untuk ranking.
- Analisis RF terbaru menghasilkan daftar alternatif yang dihitung dari prediksi model, tanpa mengunci jumlah 111 atau 113.
- Label aktual tidak pernah dikirim ke model sebagai fitur.
- AHP tidak diklaim sebagai penilaian pakar sampai penilaian nyata dimasukkan.
- Seluruh hasil dapat diekspor dan peringatan interpretasi selalu terlihat.
