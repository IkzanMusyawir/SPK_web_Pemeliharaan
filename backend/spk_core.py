from __future__ import annotations

import io
import json
import math
import platform
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from scipy.stats import spearmanr, kendalltau
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, balanced_accuracy_score,
)
from sklearn.model_selection import train_test_split
from openpyxl import load_workbook

BASE_DIR = Path(__file__).resolve().parents[1]
MODEL_DIR = BASE_DIR / "artifacts" / "model_artifacts"
MODEL_PATH = MODEL_DIR / "selected_model.joblib"
METADATA_PATH = MODEL_DIR / "model_metadata.json"
MANUAL_PATH = BASE_DIR / "references" / "HITUNG MANUAL SPK.xlsx"
DATASET_PATH = BASE_DIR / "data" / "ai4i2020.csv"
REFERENCE_PREDICTIONS_PATH = BASE_DIR / "references" / "Prediksi_RF_2000.csv"
REFERENCE_RANKING_PATH = BASE_DIR / "references" / "Ranking_TOPSIS_Sistem.csv"
REFERENCE_SAME_INPUT_PATH = BASE_DIR / "references" / "Validasi_TOPSIS_111_Input_Sama.csv"
REFERENCE_COMPARISON_PATH = BASE_DIR / "references" / "Perbandingan_Manual_vs_Sistem.csv"

TARGET = "Machine failure"
FEATURE_COLUMNS = [
    "Type", "Air temperature [K]", "Process temperature [K]",
    "Rotational speed [rpm]", "Torque [Nm]", "Tool wear [min]",
]
SENSOR_COLUMNS = FEATURE_COLUMNS[1:]
CRITERIA = ["C1 Air Temperature", "C2 Process Temperature", "C3 Rotational Speed", "C4 Torque", "C5 Tool Wear"]
BENEFIT = [True, True, False, True, True]
THRESHOLD_FALLBACK = 0.50
MAX_UPLOAD_BYTES = 8 * 1024 * 1024

# Profil AHP dasar v1.0: pairwise judgment peneliti dengan justifikasi literatur; bukan bobot numerik yang disalin langsung dari satu artikel dan bukan penilaian pakar.
PROVISIONAL_AHP_MATRIX = np.array([
    [1, 1, 1/2, 1/3, 1/5],
    [1, 1, 1/2, 1/3, 1/5],
    [2, 2, 1, 1/2, 1/3],
    [3, 3, 2, 1, 1/2],
    [5, 5, 3, 2, 1],
], dtype=float)

ALIASES = {
    "udi": "UDI",
    "asset_id": "UDI",
    "id mesin": "UDI",
    "type": "Type",
    "air temperature [k]": "Air temperature [K]",
    "air temperature": "Air temperature [K]",
    "c1 air (k)": "Air temperature [K]",
    "c1 air": "Air temperature [K]",
    "process temperature [k]": "Process temperature [K]",
    "process temperature": "Process temperature [K]",
    "c2 proc (k)": "Process temperature [K]",
    "c2 proc": "Process temperature [K]",
    "rotational speed [rpm]": "Rotational speed [rpm]",
    "rotational speed": "Rotational speed [rpm]",
    "c3 rpm": "Rotational speed [rpm]",
    "torque [nm]": "Torque [Nm]",
    "torque": "Torque [Nm]",
    "c4 torque": "Torque [Nm]",
    "tool wear [min]": "Tool wear [min]",
    "tool wear": "Tool wear [min]",
    "c5 wear": "Tool wear [min]",
    "machine failure": "Machine failure",
    "actual": "Machine failure",
    "aktual": "Machine failure",
}


def _clean_col(name: Any) -> str:
    return " ".join(str(name).strip().lower().replace("\n", " ").split())


def normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    rename = {}
    for col in df.columns:
        key = _clean_col(col)
        if key in ALIASES:
            rename[col] = ALIASES[key]
    out = df.rename(columns=rename).copy()
    # Drop fully empty columns commonly created by Excel exports.
    out = out.dropna(axis=1, how="all")
    return out


def read_input_file(filename: str, content: bytes) -> pd.DataFrame:
    if len(content) > MAX_UPLOAD_BYTES:
        raise ValueError("Ukuran file melebihi batas 8 MB.")
    ext = Path(filename).suffix.lower()
    if ext == ".csv":
        try:
            df = pd.read_csv(io.BytesIO(content), sep=None, engine="python")
        except Exception as exc:
            raise ValueError(f"CSV tidak dapat dibaca: {exc}") from exc
    elif ext == ".xlsx":
        try:
            book = pd.ExcelFile(io.BytesIO(content), engine="openpyxl")
            if not book.sheet_names:
                raise ValueError("Workbook tidak memiliki sheet.")
            df = pd.read_excel(book, sheet_name=book.sheet_names[0])
        except Exception as exc:
            raise ValueError(f"Excel tidak dapat dibaca: {exc}") from exc
    else:
        raise ValueError("Format file harus .csv atau .xlsx.")
    return normalize_columns(df)


def validate_input(df: pd.DataFrame) -> tuple[pd.DataFrame, list[dict[str, Any]], list[str]]:
    df = normalize_columns(df)
    required = FEATURE_COLUMNS
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValueError("Kolom wajib tidak ditemukan: " + ", ".join(missing))
    if len(df) < 1:
        raise ValueError("Data tidak berisi baris observasi.")
    if len(df) > 10000:
        raise ValueError("Jumlah baris maksimal 10.000 untuk satu proses analisis.")

    work = df.copy()
    if "UDI" not in work.columns:
        work["UDI"] = [f"INPUT-{i+1:04d}" for i in range(len(work))]
    else:
        work["UDI"] = work["UDI"].astype("string").str.strip()
        generated_ids = pd.Series([f"INPUT-{i+1:04d}" for i in range(len(work))], index=work.index, dtype="string")
        work["UDI"] = work["UDI"].mask(work["UDI"].isna() | work["UDI"].eq(""), generated_ids)

    work["Type"] = work["Type"].astype("string").str.strip().str.upper()
    bad_types = ~work["Type"].isin(["L", "M", "H"])
    if bad_types.any():
        rows = (np.where(bad_types)[0] + 2).tolist()[:20]
        raise ValueError(f"Type harus L, M, atau H. Periksa baris file: {rows}.")

    for col in SENSOR_COLUMNS:
        work[col] = pd.to_numeric(work[col], errors="coerce")
        invalid = ~np.isfinite(work[col].to_numpy(dtype=float))
        if invalid.any():
            rows = (np.where(invalid)[0] + 2).tolist()[:20]
            raise ValueError(f"Kolom {col} berisi nilai kosong/bukan angka/tidak finite pada baris: {rows}.")

    if TARGET in work.columns:
        work[TARGET] = pd.to_numeric(work[TARGET], errors="coerce")
        if work[TARGET].isna().any() or not work[TARGET].isin([0, 1]).all():
            raise ValueError("Machine failure/Aktual harus berisi 0 atau 1 saja.")
        work[TARGET] = work[TARGET].astype(int)

    duplicate = work["UDI"].duplicated(keep=False)
    warnings = []
    reference_ranges = {
        "Air temperature [K]": (295.3, 304.5),
        "Process temperature [K]": (305.7, 313.8),
        "Rotational speed [rpm]": (1168, 2886),
        "Torque [Nm]": (3.8, 76.6),
        "Tool wear [min]": (0, 253),
    }
    for col, (low, high) in reference_ranges.items():
        outside = ~work[col].between(low, high)
        if outside.any():
            warnings.append(f"{int(outside.sum())} nilai pada {col} berada di luar rentang acuan dataset ({low}–{high}); data tetap diproses jika model tersedia.")
    if duplicate.any():
        warnings.append(f"Terdapat {int(duplicate.sum())} baris dengan UDI duplikat. Perbandingan manual akan memakai UDI dan dapat menjadi ambigu.")

    # Preserve only columns required for analysis plus optional target/identifiers.
    keep = ["UDI"] + FEATURE_COLUMNS
    if TARGET in work.columns:
        keep.append(TARGET)
    if "Product ID" in work.columns:
        keep.append("Product ID")
    work = work[keep].reset_index(drop=True)
    return work, [], warnings


def load_model() -> tuple[Any | None, dict[str, Any] | None, str | None]:
    if not MODEL_PATH.exists() or not METADATA_PATH.exists():
        return None, None, "Artefak model belum ditemukan. Salin selected_model.joblib dan model_metadata.json dari outputs_spk_final_terpadu/model_artifacts."
    try:
        metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
        import sklearn, imblearn
        runtime = {
            "python_version": platform.python_version(),
            "numpy_version": np.__version__,
            "pandas_version": pd.__version__,
            "sklearn_version": sklearn.__version__,
            "imblearn_version": imblearn.__version__,
        }
        # Python patch releases within the same major.minor line are allowed;
        # the serialized sklearn/NumPy/pandas/imblearn stack remains exact-pinned.
        expected_python = str(metadata.get("python_version") or "")
        runtime_python_line = ".".join(runtime["python_version"].split(".")[:2])
        expected_python_line = ".".join(expected_python.split(".")[:2])
        mismatches = []
        if expected_python_line and expected_python_line != runtime_python_line:
            mismatches.append(
                f"python_version: metadata={expected_python} (major.minor harus sama), runtime={runtime['python_version']}"
            )
        mismatches.extend(
            f"{key}: metadata={metadata.get(key)}, runtime={value}"
            for key, value in runtime.items()
            if key != "python_version" and metadata.get(key) and metadata.get(key) != value
        )
        if mismatches:
            return None, metadata, "Versi pustaka tidak cocok dengan metadata model. Jalankan aplikasi pada environment yang sama dengan notebook. " + "; ".join(mismatches)
        features = metadata.get("feature_columns")
        if features and list(features) != FEATURE_COLUMNS:
            return None, metadata, f"Urutan fitur metadata tidak cocok. Diharapkan: {FEATURE_COLUMNS}; metadata: {features}"
        model = joblib.load(MODEL_PATH)
        return model, metadata, None
    except Exception as exc:
        return None, None, f"Model tidak dapat dimuat: {exc}"


def ahp_calculate(matrix: Any) -> dict[str, Any]:
    A = np.asarray(matrix, dtype=float)
    if A.shape != (5, 5) or not np.isfinite(A).all() or (A <= 0).any():
        raise ValueError("Matriks AHP harus berukuran 5×5 dan berisi angka positif.")
    if not np.allclose(np.diag(A), np.ones(5), atol=1e-10):
        raise ValueError("Diagonal matriks AHP harus bernilai 1.")
    if not np.allclose(A * A.T, np.ones((5, 5)), atol=1e-8):
        raise ValueError("Matriks AHP harus resiprokal: aᵢⱼ = 1/aⱼᵢ.")
    col_sums = A.sum(axis=0)
    norm = A / col_sums
    weights = norm.mean(axis=1)
    Aw = A @ weights
    lambdas = Aw / weights
    lambda_max = float(lambdas.mean())
    ci = float((lambda_max - 5) / 4)
    ri = 1.12
    cr = float(ci / ri)
    return {
        "matrix": A.tolist(), "column_sums": col_sums.tolist(),
        "normalized_matrix": norm.tolist(), "weights": weights.tolist(),
        "aw": Aw.tolist(), "lambdas": lambdas.tolist(),
        "lambda_max": lambda_max, "ci": ci, "ri": ri, "cr": cr,
        "consistent": bool(cr <= 0.10),
        "source": "PROFIL_DASAR_V1_0_JUSTIFIKASI_LITERATUR_NILAI_PAIRWISE_PENELITI",
    }


def ahp_from_weights(weights: Any) -> dict[str, Any]:
    w = np.asarray(weights, dtype=float)
    if w.shape != (5,) or not np.isfinite(w).all() or (w <= 0).any():
        raise ValueError("Bobot AHP harus terdiri dari 5 nilai positif (> 0).")
    total = float(w.sum())
    if total <= 0:
        raise ValueError("Jumlah bobot AHP harus lebih dari 0.")
    w_norm = w / total
    A = np.outer(w_norm, 1.0 / w_norm)
    col_sums = A.sum(axis=0)
    norm = A / col_sums
    Aw = A @ w_norm
    lambdas = Aw / w_norm
    lambda_max = float(lambdas.mean())
    ci = max(0.0, float((lambda_max - 5) / 4))
    ri = 1.12
    cr = max(0.0, float(ci / ri))
    return {
        "matrix": A.tolist(), "column_sums": col_sums.tolist(),
        "normalized_matrix": norm.tolist(), "weights": w_norm.tolist(),
        "aw": Aw.tolist(), "lambdas": lambdas.tolist(),
        "lambda_max": lambda_max, "ci": ci, "ri": ri, "cr": cr,
        "consistent": True,
        "source": "BOBOT_MANUAL_LANGSUNG_DINORMALISASI",
    }


def topsis_calculate(candidates: pd.DataFrame, weights: list[float]) -> tuple[pd.DataFrame, dict[str, Any]]:
    if len(candidates) < 2:
        return pd.DataFrame(), {"message": "TOPSIS memerlukan minimal dua alternatif yang diprediksi gagal."}
    w = np.asarray(weights, dtype=np.float64)
    if w.shape != (5,) or not np.isfinite(w).all() or (w < 0).any() or not np.isclose(w.sum(), 1.0, atol=1e-8):
        raise ValueError("Bobot AHP tidak valid atau jumlah bobot tidak sama dengan 1.")
    X = candidates[SENSOR_COLUMNS].to_numpy(dtype=np.float64)
    denom = np.sqrt(np.sum(X ** 2, axis=0, dtype=np.float64))
    R = np.divide(X, denom, out=np.zeros_like(X, dtype=np.float64), where=denom != 0)
    V = R * w
    benefit_mask = np.array(BENEFIT, dtype=bool)
    ideal_pos = np.where(benefit_mask, V.max(axis=0), V.min(axis=0))
    ideal_neg = np.where(benefit_mask, V.min(axis=0), V.max(axis=0))
    d_pos = np.sqrt(np.sum((V - ideal_pos) ** 2, axis=1, dtype=np.float64))
    d_neg = np.sqrt(np.sum((V - ideal_neg) ** 2, axis=1, dtype=np.float64))
    den = d_pos + d_neg
    vi = np.divide(d_neg, den, out=np.zeros_like(d_neg), where=den > 0)

    out = candidates.copy().reset_index(drop=True)
    for j in range(5):
        out[f"N_C{j+1}"] = R[:, j]
        out[f"W_C{j+1}"] = V[:, j]
    out["D_plus"] = d_pos
    out["D_minus"] = d_neg
    out["Vi"] = vi
    out = out.sort_values("Vi", ascending=False, kind="mergesort").reset_index(drop=True)
    out["Rank"] = out["Vi"].rank(method="min", ascending=False).astype(int)
    summary = {
        "ideal_positive": ideal_pos.tolist(), "ideal_negative": ideal_neg.tolist(),
        "number_alternatives": int(len(out)),
        "decision_matrix": X.tolist(), "normalized_matrix": R.tolist(),
        "weighted_matrix": V.tolist(),
        "top_20": out.head(20).to_dict(orient="records"),
        "bottom_5": out.tail(5).to_dict(orient="records"),
    }
    return out, summary


def load_manual_reference() -> tuple[pd.DataFrame, np.ndarray, dict[str, Any]]:
    if not MANUAL_PATH.exists():
        return pd.DataFrame(), PROVISIONAL_AHP_MATRIX.copy(), {"available": False, "message": "Workbook referensi manual tidak ditemukan."}
    try:
        df = pd.read_excel(MANUAL_PATH, sheet_name="TOPSIS", engine="openpyxl")
        # Columns are fixed by the supplied manual workbook.
        required_cols = ["UDI", "Aktual", "P gagal", "C1 Air", "C2 Proc", "C3 RPM", "C4 Torque", "C5 Wear", "D+", "D-", "Vi", "Rank"]
        missing = [c for c in required_cols if c not in df.columns]
        if missing:
            raise ValueError(f"Kolom TOPSIS workbook tidak lengkap: {missing}")
        df = df[df["UDI"].notna() & df["Vi"].notna() & df["Rank"].notna()].copy()
        ref = pd.DataFrame({
            "UDI": df["UDI"].astype(str),
            "Aktual_Manual": pd.to_numeric(df["Aktual"], errors="coerce"),
            "Vi_Manual": pd.to_numeric(df["Vi"], errors="coerce"),
            "Rank_Manual": pd.to_numeric(df["Rank"], errors="coerce"),
        }).dropna()
        ahp_ws = pd.read_excel(MANUAL_PATH, sheet_name="AHP", header=None, engine="openpyxl")
        matrix = ahp_ws.iloc[1:6, 1:6].to_numpy(dtype=float)
        return ref, matrix, {"available": True, "alternatives": int(len(ref)), "ahp_source": "Profil AHP dasar v1.0; nilai pairwise ditetapkan peneliti dengan justifikasi literatur, bukan bobot numerik yang disalin langsung dari satu artikel dan bukan penilaian pakar."}
    except Exception as exc:
        return pd.DataFrame(), PROVISIONAL_AHP_MATRIX.copy(), {"available": False, "message": f"Workbook referensi tidak dapat dibaca: {exc}"}


def compare_manual(system_rank: pd.DataFrame, manual_ref: pd.DataFrame) -> dict[str, Any]:
    if manual_ref.empty:
        return {"available": False, "message": "Data manual tidak tersedia."}
    if manual_ref["UDI"].duplicated().any() or (not system_rank.empty and system_rank["UDI"].duplicated().any()):
        return {"available": False, "message": "UDI ganda ditemukan. Perbandingan dihentikan agar outer join tidak menggandakan baris."}
    sys_cols = ["UDI", "Rank", "Vi"]
    system_ref = (system_rank[sys_cols].rename(columns={"Rank": "Rank_Sistem", "Vi": "Vi_Sistem"}).copy()
                  if not system_rank.empty else pd.DataFrame(columns=["UDI", "Rank_Sistem", "Vi_Sistem"]))
    man = manual_ref.copy()
    man["UDI"] = man["UDI"].astype(str)
    system_ref["UDI"] = system_ref["UDI"].astype(str)
    merged = man.merge(system_ref, on="UDI", how="outer", indicator=True, validate="one_to_one")
    statuses = []
    for _, row in merged.iterrows():
        if row["_merge"] == "left_only": statuses.append("TIDAK ADA DI SISTEM")
        elif row["_merge"] == "right_only": statuses.append("HANYA ADA DI SISTEM")
        elif int(row["Rank_Manual"]) == int(row["Rank_Sistem"]): statuses.append("SESUAI PERINGKAT")
        else: statuses.append("BERBEDA PERINGKAT")
    merged["Status_Kesesuaian"] = statuses
    common = merged[merged["_merge"] == "both"].copy()
    equal = int((common["Rank_Manual"] == common["Rank_Sistem"]).sum()) if len(common) else 0
    spear = float(spearmanr(common["Rank_Manual"], common["Rank_Sistem"]).statistic) if len(common) > 1 else None
    kendall = float(kendalltau(common["Rank_Manual"], common["Rank_Sistem"]).statistic) if len(common) > 1 else None
    manual_top20 = set(man.sort_values("Rank_Manual").head(20)["UDI"])
    system_top20 = set(system_ref.sort_values("Rank_Sistem").head(20)["UDI"])
    manual_bottom5 = set(man.sort_values("Rank_Manual").tail(5)["UDI"])
    system_bottom5 = set(system_ref.sort_values("Rank_Sistem").tail(5)["UDI"])
    union_count = len(set(man["UDI"]) | set(system_ref["UDI"]))
    intersection = len(set(man["UDI"]) & set(system_ref["UDI"]))
    return {
        "available": True,
        "table": merged.drop(columns=["_merge"]).sort_values(["Rank_Manual", "Rank_Sistem"], na_position="last").to_dict(orient="records"),
        "manual_count": int(len(man)), "system_count": int(len(system_ref)),
        "common_udi": int(len(common)), "manual_only": int((merged["_merge"] == "left_only").sum()),
        "system_only": int((merged["_merge"] == "right_only").sum()),
        "same_absolute_rank": equal, "different_absolute_rank": int(len(common) - equal),
        "rank_agreement_pct": float(equal / len(common) * 100) if len(common) else None,
        "spearman": spear, "kendall": kendall,
        "manual_coverage_pct": float(intersection / len(man) * 100) if len(man) else None,
        "system_coverage_pct": float(intersection / len(system_ref) * 100) if len(system_ref) else None,
        "jaccard_pct": float(intersection / union_count * 100) if union_count else None,
        "top20_overlap": len(manual_top20 & system_top20),
        "bottom5_overlap": len(manual_bottom5 & system_bottom5),
        "warning": "Perbandingan 111 alternatif manual dan hasil RF terbaru adalah perbandingan end-to-end pada dua kumpulan alternatif. Rank absolut dan Vi dapat berubah ketika kumpulan alternatif berbeda; ukuran ini bukan akurasi klasifikasi. Uji rumus AHP/TOPSIS memakai 111 input yang sama ditampilkan terpisah.",
    }


def load_same_input_verification() -> dict[str, Any]:
    if not REFERENCE_SAME_INPUT_PATH.exists():
        return {"available": False, "message": "File validasi TOPSIS 111 input sama belum tersedia."}
    df = pd.read_csv(REFERENCE_SAME_INPUT_PATH)
    if len(df) != 111:
        return {"available": False, "message": f"Diharapkan 111 alternatif, ditemukan {len(df)}."}
    vi_diff = np.abs(pd.to_numeric(df["Vi"], errors="coerce") - pd.to_numeric(df["Vi_Manual_Excel"], errors="coerce"))
    rank_same = (pd.to_numeric(df["Rank"], errors="coerce") == pd.to_numeric(df["Rank_Manual_Excel"], errors="coerce"))
    return {
        "available": True, "alternatives": int(len(df)),
        "rank_same": int(rank_same.sum()), "rank_total": int(len(df)),
        "max_vi_difference": float(vi_diff.max()),
        "rank_identical": bool(rank_same.all()),
        "vi_within_tolerance": bool(vi_diff.max() <= 1e-9),
    }


def load_research_predictions() -> tuple[pd.DataFrame, dict[str, Any]]:
    if not REFERENCE_PREDICTIONS_PATH.exists():
        return pd.DataFrame(), {"available": False, "message": "File prediksi RF penelitian tidak ditemukan."}
    try:
        df = pd.read_csv(REFERENCE_PREDICTIONS_PATH)
        required = ["UDI", *FEATURE_COLUMNS, TARGET, "Pred_Terpilih", "Pfailure_Terpilih"]
        missing = [c for c in required if c not in df.columns]
        if missing:
            raise ValueError(f"Kolom file prediksi tidak lengkap: {missing}")
        df["UDI"] = df["UDI"].astype(str)
        if df["UDI"].duplicated().any():
            raise ValueError("UDI duplikat pada file prediksi penelitian.")
        meta = {"available": True, "rows": int(len(df)), "model_name": str(df["Model_Terpilih"].iloc[0]) if len(df) else "RF-SMOTENC"}
        return df, meta
    except Exception as exc:
        return pd.DataFrame(), {"available": False, "message": f"File prediksi penelitian tidak dapat dibaca: {exc}"}


def is_exact_research_test_data(clean: pd.DataFrame, reference: pd.DataFrame) -> bool:
    if reference.empty or len(clean) != len(reference) or "UDI" not in clean:
        return False
    left = clean.copy(); right = reference.copy()
    left["UDI"] = left["UDI"].astype(str); right["UDI"] = right["UDI"].astype(str)
    if left["UDI"].duplicated().any() or right["UDI"].duplicated().any():
        return False
    cols = ["UDI", *FEATURE_COLUMNS]
    if TARGET in left.columns and TARGET in right.columns:
        cols.append(TARGET)
    left = left[cols].sort_values("UDI").reset_index(drop=True)
    right = right[cols].sort_values("UDI").reset_index(drop=True)
    if not left["UDI"].equals(right["UDI"]):
        return False
    for col in FEATURE_COLUMNS:
        if col == "Type":
            if not left[col].astype(str).equals(right[col].astype(str)):
                return False
        elif not np.allclose(pd.to_numeric(left[col]), pd.to_numeric(right[col]), rtol=0, atol=1e-12):
            return False
    if TARGET in cols and not np.array_equal(left[TARGET].to_numpy(), right[TARGET].to_numpy()):
        return False
    return True


def attach_research_predictions(clean: pd.DataFrame, reference: pd.DataFrame) -> pd.DataFrame:
    lookup = reference.set_index(reference["UDI"].astype(str))
    out = clean.copy()
    values = out["UDI"].astype(str).map(lookup["Pred_Terpilih"])
    probs = out["UDI"].astype(str).map(lookup["Pfailure_Terpilih"])
    out["Pfailure"] = pd.to_numeric(probs, errors="raise").to_numpy(dtype=float)
    out["Prediksi_RF"] = pd.to_numeric(values, errors="raise").to_numpy(dtype=int)
    out["Status_RF"] = np.where(out["Prediksi_RF"] == 1, "Diprediksi gagal", "Diprediksi normal")
    return out


def evaluate_predictions(df: pd.DataFrame, predictions: pd.DataFrame, ranked: pd.DataFrame) -> dict[str, Any] | None:
    if TARGET not in df.columns:
        return None
    y_true = df[TARGET].astype(int).to_numpy()
    y_pred = predictions["Prediksi_RF"].astype(int).to_numpy()
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    actual_failures = int((y_true == 1).sum())
    base = {
        "tp": int(tp), "fp": int(fp), "fn": int(fn), "tn": int(tn),
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, zero_division=0)),
        "balanced_accuracy": float(balanced_accuracy_score(y_true, y_pred)),
        "actual_failures_test": actual_failures,
        "actual_failures_candidates": int(ranked[TARGET].sum()) if len(ranked) and TARGET in ranked.columns else 0,
    }
    rows = []
    ks = [5, 10, 20, 30, 50, len(ranked)]
    seen = set()
    for k in ks:
        if k < 1 or k > len(ranked) or k in seen:
            continue
        seen.add(k)
        actual_topk = int(ranked.head(k)[TARGET].sum()) if len(ranked) and TARGET in ranked.columns else 0
        rows.append({
            "K": k, "actual_failures_top_k": actual_topk,
            "precision_at_k": actual_topk / k,
            "recall_at_k_all_test": actual_topk / actual_failures if actual_failures else None,
            "recall_at_k_candidates": actual_topk / int(ranked[TARGET].sum()) if int(ranked[TARGET].sum()) else None,
        })
    base["at_k"] = rows
    return base


def make_demo_test_data() -> pd.DataFrame:
    if not DATASET_PATH.exists():
        raise FileNotFoundError("ai4i2020.csv tidak ditemukan pada folder data.")
    df = pd.read_csv(DATASET_PATH)
    train, test = train_test_split(df, test_size=0.20, stratify=df[TARGET], random_state=42)
    return test.reset_index(drop=True)


def safe_json(value: Any) -> Any:
    if isinstance(value, dict): return {str(k): safe_json(v) for k, v in value.items()}
    if isinstance(value, list): return [safe_json(v) for v in value]
    if isinstance(value, (np.integer,)): return int(value)
    if isinstance(value, (np.floating,)): return None if not np.isfinite(value) else float(value)
    if isinstance(value, np.ndarray): return safe_json(value.tolist())
    if pd.isna(value): return None
    if isinstance(value, (pd.Timestamp,)): return value.isoformat()
    return value
