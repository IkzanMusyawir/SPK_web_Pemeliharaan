# Profil AHP Dasar v1.0 — Dikunci

## Keputusan

Matriks AHP pada workbook `HITUNG MANUAL SPK.xlsx` digunakan sebagai profil dasar tetap untuk dashboard dan artikel pada versi penelitian saat ini. Profil ini tidak diubah antar-batch agar hasil peringkat antar-analisis dihitung dengan bobot dasar yang sama.

## Matriks perbandingan berpasangan

| Kriteria | C1 | C2 | C3 | C4 | C5 |
|---|---:|---:|---:|---:|---:|
| C1 Air Temperature | 1 | 1 | 1/2 | 1/3 | 1/5 |
| C2 Process Temperature | 1 | 1 | 1/2 | 1/3 | 1/5 |
| C3 Rotational Speed | 2 | 2 | 1 | 1/2 | 1/3 |
| C4 Torque | 3 | 3 | 2 | 1 | 1/2 |
| C5 Tool Wear | 5 | 5 | 3 | 2 | 1 |

## Bobot dan konsistensi

| Kriteria | Bobot | Arah TOPSIS |
|---|---:|---|
| C1 Air Temperature | 0.0815294954 | Benefit |
| C2 Process Temperature | 0.0815294954 | Benefit |
| C3 Rotational Speed | 0.1490888415 | Cost |
| C4 Torque | 0.2499189765 | Benefit |
| C5 Tool Wear | 0.4379331912 | Benefit |

- λmaks = 5.0152930464
- CI = 0.0038232616
- RI = 1.12
- CR = 0.0034136264
- Status: konsisten secara internal (CR ≤ 0.10).

## Dasar literatur dan batas klaim

1. UCI Machine Learning Repository menjelaskan mekanisme kegagalan pada AI4I 2020: tool-wear failure berkaitan dengan tool wear; heat-dissipation failure melibatkan perbedaan suhu udara/proses dan kondisi rotational speed; power failure melibatkan torque dan rotational speed; sedangkan overstrain failure melibatkan tool wear dan torque. Ini mendukung relevansi lima sensor terhadap kondisi/kegagalan yang dimodelkan.
2. Artikel *Impacts of Feature Selection on Predicting Machine Failures by Machine Learning Algorithms*, `Applied Sciences`, 2024, 14(8), 3337, DOI: `10.3390/app14083337`, meneliti seleksi fitur dan model klasifikasi pada data kegagalan mesin berbasis AI4I 2020. Hasilnya menunjukkan bahwa kepentingan fitur bergantung pada metode seleksi/model yang digunakan. Artikel tersebut bukan penelitian AHP dan tidak menyediakan matriks pairwise AHP untuk lima kriteria dalam penelitian ini.
3. Oleh karena itu, literatur digunakan untuk mendukung pemilihan kriteria dan penjelasan teknis hubungannya dengan mekanisme kegagalan. Sepuluh angka pairwise dan bobot pada profil ini adalah penetapan peneliti yang diinformasikan oleh literatur, bukan angka bobot yang dikutip langsung dari satu jurnal, dan bukan hasil penilaian pakar. Jangan menuliskannya sebagai bobot hasil penelitian terdahulu atau bobot pakar.

## Aturan revisi

Profil ini hanya boleh diganti melalui versi baru apabila ditemukan sumber yang secara langsung dan cukup sebanding memberikan preferensi/rasio kepentingan kriteria yang sama, atau jika perbandingan berpasangan diperoleh dari pakar. Revisi harus mencatat DOI/sumber, pemetaan kriteria, alasan setiap perbandingan, matriks baru, bobot, λmaks, CI, CR, dan menjalankan ulang TOPSIS serta semua tabel/grafik artikel.

## Rujukan

- UCI Machine Learning Repository. (2020). *AI4I 2020 Predictive Maintenance Dataset*. DOI: `10.24432/C5HS5C`. https://doi.org/10.24432/C5HS5C
- *Impacts of Feature Selection on Predicting Machine Failures by Machine Learning Algorithms*. (2024). *Applied Sciences*, 14(8), 3337. DOI: `10.3390/app14083337`. https://doi.org/10.3390/app14083337
