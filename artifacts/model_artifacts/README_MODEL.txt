ARTEFAK MODEL RF-SMOTENC TELAH DIPASANG

File yang digunakan dashboard:
- selected_model.joblib
- model_metadata.json

Keduanya dibuat dari satu eksekusi notebook:
notebooks/SPK_EKSPERIMEN_FINAL_TERPADU_DIEKSEKUSI_MODEL.ipynb

Model ini adalah pipeline lengkap (preprocessing + SMOTENC-trained Random Forest) untuk inferensi data baru dengan fitur dan urutan:
Type, Air temperature [K], Process temperature [K], Rotational speed [rpm], Torque [Nm], Tool wear [min].

Python major.minor harus sama dengan metadata (3.13). Versi NumPy, pandas, scikit-learn, dan imbalanced-learn dikunci pada requirements.txt.
Jangan memisahkan atau mengganti file model dan metadata dengan file dari eksekusi yang berbeda.
