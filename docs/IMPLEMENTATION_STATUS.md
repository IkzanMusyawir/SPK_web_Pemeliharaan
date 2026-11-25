# Status Implementasi Dashboard

Tanggal pengecekan: 25 November 2026.

## Sudah dibuat

- Dashboard satu halaman dengan navigasi Input, RF, AHP, TOPSIS, Verifikasi, Evaluasi, dan Metode.
- Backend FastAPI dan fungsi inti terpisah untuk validasi, RF, AHP, TOPSIS, evaluasi, dan perbandingan.
- Unggah CSV/XLSX, template CSV, input manual batch, dan demo test set penelitian.
- **Artefak RF live untuk data baru telah dipasang:** `artifacts/model_artifacts/selected_model.joblib` dan `model_metadata.json`.
- Model terpilih RF-SMOTENC disimpan sebagai pipeline lengkap beserta preprocessing; dashboard memuat model ketika server dimulai dan tidak melatih ulang pada setiap unggahan.
- Prediksi kelas/probabilitas RF untuk setiap baris, penyaringan kelas 1, perhitungan AHP, TOPSIS, tabel ranking, grafik Top 10, pencarian/filter/paginasi, dan ekspor.
- Penghitungan AHP interaktif dengan CR dan penanda sumber bobot.
- Panel validasi TOPSIS 111 alternatif dengan input yang sama serta perbandingan UDI 111 alternatif referensi manual vs sistem 113 alternatif.
- Ekspor Excel lengkap dan CSV.
- Validasi file maksimal 8 MB dan 10.000 baris; data masukan tidak disimpan sebagai riwayat permanen.

## Hasil pengujian lokal

- Eksekusi notebook `SPK_EKSPERIMEN_FINAL_TERPADU.ipynb` berhasil pada Python 3.13.5, NumPy 2.3.5, pandas 2.2.3, scikit-learn 1.8.0, imbalanced-learn 0.14.1.
- Artefak pipeline RF-SMOTENC tersimpan dan berhasil dimuat oleh aplikasi.
- Prediksi model pada 2.000 test set cocok dengan `Prediksi_RF_2000.csv`: 2.000/2.000 kelas sama; selisih maksimum Pfailure sekitar 1,11×10⁻¹⁶.
- Test set: TP=51, FP=62, FN=17, TN=1.870; 113 alternatif masuk TOPSIS.
- Uji batch input baru tanpa label aktual melalui API: berhasil memprediksi RF, menyaring 8 kandidat, menghitung 8 peringkat TOPSIS, dan mengekspor Excel. Baris contoh diambil dari AI4I dan sedikit dimodifikasi untuk menguji alur teknis; uji ini bukan validasi mesin nyata.
- TOPSIS pada 111 alternatif dengan input identik: 111/111 peringkat sama; selisih Vi maksimum sekitar 1,11×10⁻¹⁶.
- `pytest -q`: 9 tes lulus; `node --check frontend/app.js` dan `python -m compileall -q backend` lulus. Endpoint status, analisis demo, upload CSV data baru, TOPSIS, dan ekspor XLSX juga diuji.

## Belum selesai / keputusan terbuka

- Matriks AHP bawaan masih asumsi peneliti. Jika dosen bersedia menjadi pakar, kumpulkan 10 penilaian berpasangan lalu hitung ulang bobot/CR dan sinkronkan dashboard, notebook, serta artikel.
- Kinerja model pada data operasional mesin nyata belum tervalidasi karena data latih AI4I 2020 bersifat sintetis.
- Artikel perlu menyelaraskan hasil dengan eksperimen final terbaru (113 alternatif) dan memastikan definisi Recall@K konsisten dengan proposal/dosen.
- MVP belum memiliki autentikasi; belum layak dipublikasikan ke internet terbuka.
- Uji browser visual end-to-end belum dijalankan pada lingkungan pembuatan ini; sintaks JavaScript, elemen DOM, API, dan alur pemrosesan telah diuji.
