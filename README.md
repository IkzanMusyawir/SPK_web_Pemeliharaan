# Dashboard SPK Prioritas Pemeliharaan Prediktif Mesin

Aplikasi web satu halaman berbahasa Indonesia untuk alur **Random Forest → AHP → TOPSIS**. Backend memakai FastAPI; tampilan memakai HTML, CSS, dan JavaScript.

## Status paket

- **Prediksi data baru aktif.** Paket sudah menyertakan `selected_model.joblib` dan `model_metadata.json` yang dibuat dari eksekusi notebook eksperimen final terpadu.
- File model merupakan pipeline RF-SMOTENC lengkap, termasuk preprocessing dan pengkodean kategori. Dashboard tidak melatih ulang model setiap kali data diunggah.
- Pengujian pada 2.000 baris test set AI4I 2020 menghasilkan prediksi yang sama dengan file referensi untuk seluruh 2.000 observasi; selisih probabilitas maksimum sekitar `1,11e-16`.
- Hasil test set: TP=51, FP=62, FN=17, TN=1.870; 113 observasi lolos sebagai alternatif TOPSIS.
- Uji perhitungan TOPSIS pada 111 alternatif dengan input yang sama menghasilkan 111/111 peringkat identik dengan Excel; selisih Vi maksimum sekitar `1,11e-16`.
- Matriks AHP dan bobot saat ini dikunci sebagai **Profil AHP Dasar v1.0** pada dashboard. Literatur mendukung pemilihan lima kriteria, sedangkan angka perbandingan berpasangan merupakan penetapan peneliti dengan justifikasi literatur; bukan bobot numerik yang disalin langsung dari satu jurnal dan bukan penilaian pakar. Setiap revisi harus memiliki sumber/alasan terdokumentasi dan menghasilkan versi bobot baru.

## Format data baru

Setiap baris mewakili satu observasi mesin. Kolom wajib:

| Kolom | Keterangan |
|---|---|
| `Type` | Kategori L, M, atau H; harus memiliki makna yang sepadan dengan variabel Type pada AI4I 2020 |
| `Air temperature [K]` | Suhu udara dalam Kelvin |
| `Process temperature [K]` | Suhu proses dalam Kelvin |
| `Rotational speed [rpm]` | Kecepatan rotasi dalam rpm |
| `Torque [Nm]` | Torsi dalam Nm |
| `Tool wear [min]` | Keausan pahat dalam menit |

Kolom `UDI`/ID mesin boleh ditambahkan untuk identitas. `Machine failure` atau `Aktual` juga opsional dan hanya dipakai untuk evaluasi apabila label aktual diketahui; kolom tersebut **tidak** menjadi fitur prediksi. Template tersedia dari tombol **Unduh template CSV** pada dashboard.

Alurnya: unggah CSV/XLSX atau input batch manual → RF menghitung probabilitas dan kelas → hanya baris yang diprediksi gagal (kelas 1) diteruskan ke TOPSIS → AHP menyediakan bobot lima kriteria → TOPSIS membuat peringkat dalam batch itu.

**Peringkat TOPSIS memerlukan minimal dua alternatif yang diprediksi gagal.** Jika hanya nol atau satu alternatif, dashboard tetap menampilkan hasil prediksi RF tetapi belum dapat menghitung peringkat.

## Menjalankan di Windows

Gunakan Python 3.13 dan environment dengan versi pustaka sesuai file `requirements.txt`.

```powershell
cd SPK_DASHBOARD_SATU_HALAMAN
py -3.13 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Buka `http://127.0.0.1:8000`.

## Menjalankan di Linux / Ubuntu

```bash
cd SPK_DASHBOARD_SATU_HALAMAN
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m uvicorn backend.app:app --host 0.0.0.0 --port 8000
```

Atau dengan Docker Compose:

```bash
docker compose up --build
```

Buka `http://localhost:8000` dari mesin yang menjalankan Docker. Python major.minor harus sama dengan metadata (3.13); versi NumPy, pandas, scikit-learn, dan imbalanced-learn dikunci oleh `requirements.txt`.

## Cara menggunakan data baru

1. Siapkan file CSV atau XLSX dengan enam kolom wajib di atas. Pastikan satuan sensor dan kategori Type benar.
2. Buka dashboard, masuk ke **Unggah file**, pilih berkas, kemudian klik **Validasi & pratinjau**.
3. Jika valid, klik **Jalankan analisis**.
4. Lihat hasil RF. Hanya baris berstatus **Diprediksi gagal** yang akan masuk TOPSIS.
5. Lihat bobot AHP, nilai CR, grafik, dan tabel peringkat TOPSIS. Unduh hasil melalui tombol ekspor.

Untuk input satu per satu, gunakan tab **Input manual**. Tambahkan setidaknya dua observasi yang diprediksi gagal agar pemeringkatan TOPSIS terbentuk.

## Fitur

1. Unggah CSV/XLSX atau input batch manual.
2. Prediksi kelas dan probabilitas RF untuk setiap observasi menggunakan model tersimpan.
3. Matriks AHP 5×5, bobot, λmaks, CI, RI, CR; perubahan matriks menghitung ulang bobot dan konsistensi.
4. TOPSIS untuk observasi yang diprediksi gagal: D+, D−, Vi, dan peringkat.
5. Evaluasi klasifikasi dan Precision@K/Recall@K bila label aktual tersedia.
6. Verifikasi input TOPSIS yang sama dan perbandingan referensi Excel pada test set penelitian.
7. Ekspor Excel lengkap dan CSV.

## Batas interpretasi

- Model dilatih pada AI4I 2020 yang merupakan dataset sintetis. Secara teknis dashboard menerima batch baru dengan format yang sama, tetapi kinerja pada mesin nyata belum tervalidasi. Gunakan hasil pada data nyata sebagai analisis eksploratif sampai tersedia validasi dengan data operasional dan tinjauan pakar.
- Variabel `Type` harus memiliki definisi yang sepadan dengan kategori L/M/H pada AI4I. Jangan mengganti variabel ini dengan kode tipe mesin yang maknanya berbeda.
- AHP bawaan masih asumsi peneliti, bukan penilaian dosen/pakar.
- Vi adalah indeks prioritas relatif dalam batch yang sedang dianalisis, bukan probabilitas gagal atau ukuran tingkat keparahan. Vi dari batch berbeda tidak otomatis bisa dibandingkan.
- Hasil digunakan sebagai urutan pemeriksaan, bukan perintah perbaikan atau pengganti inspeksi teknisi/prosedur keselamatan.

## Keamanan

- Upload dibatasi 8 MB; maksimum 10.000 baris; hanya CSV/XLSX.
- Data unggahan tidak disimpan sebagai riwayat permanen; hasil sementara berada di memori server maksimal 30 menit.
- MVP belum memiliki login/autentikasi. Gunakan lokal atau jaringan terbatas. Jangan publikasikan ke internet sebelum menambahkan autentikasi, HTTPS, pembatasan permintaan, dan aturan akses data.
