# Checklist Menjalankan Dashboard

## Menjalankan aplikasi

1. Ekstrak ZIP proyek.
2. Buka terminal pada folder `SPK_DASHBOARD_SATU_HALAMAN`.
3. Gunakan Python 3.13 dan aktifkan virtual environment.
4. Jalankan `pip install -r requirements.txt`.
5. Jalankan `python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000`.
6. Buka `http://127.0.0.1:8000`.
7. Pastikan indikator menampilkan **Model live siap**.

## Menguji data penelitian

1. Klik tab **Data uji penelitian**.
2. Klik **Analisis data uji**.
3. Periksa 2.000 observasi, 113 alternatif, metrik RF, hasil AHP, peringkat TOPSIS, dan verifikasi Excel.

## Memasukkan data baru

1. Siapkan CSV/XLSX dengan kolom `Type`, `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, dan `Tool wear [min]`.
2. Isi `Type` dengan L/M/H dan pastikan satuan sensor sesuai.
3. `UDI`/ID mesin boleh ditambahkan. `Machine failure`/`Aktual` tidak wajib dan hanya digunakan untuk evaluasi jika label benar-benar diketahui.
4. Buka tab **Unggah file**, pilih berkas, lalu klik **Validasi & pratinjau**.
5. Jika valid, klik **Jalankan analisis**.
6. Lihat hasil prediksi RF dan peringkat TOPSIS. Hanya baris yang diprediksi gagal masuk ke TOPSIS.
7. TOPSIS memerlukan minimal dua kandidat yang diprediksi gagal. Jika kurang, dashboard hanya menampilkan prediksi RF.
8. Ekspor workbook atau CSV bila diperlukan.

## Catatan penting

- Model dapat memproses batch baru dengan format AI4I, tetapi belum terbukti akurat pada mesin nyata. Dataset AI4I 2020 bersifat sintetis.
- Matriks AHP bawaan masih asumsi peneliti, belum penilaian pakar.
- Nilai Vi adalah indeks relatif dalam batch saat ini, bukan probabilitas gagal dan tidak bisa langsung dibandingkan antar-batch.
- Jangan publikasikan aplikasi tanpa autentikasi dan HTTPS.
