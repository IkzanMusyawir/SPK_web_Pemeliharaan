from __future__ import annotations

import io
import json
import uuid
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.spk_core import (
    BASE_DIR, MODEL_PATH, METADATA_PATH, MANUAL_PATH, DATASET_PATH,
    FEATURE_COLUMNS, SENSOR_COLUMNS, TARGET, PROVISIONAL_AHP_MATRIX,
    read_input_file, validate_input, load_model, ahp_calculate, ahp_from_weights,
    topsis_calculate, load_manual_reference, compare_manual,
    evaluate_predictions, make_demo_test_data, safe_json,
    load_research_predictions, is_exact_research_test_data,
    attach_research_predictions, load_same_input_verification,
)

app = FastAPI(title="SPK Prioritas Pemeliharaan Mesin", version="1.2.0")
FRONTEND = BASE_DIR / "frontend"
app.mount("/static", StaticFiles(directory=str(FRONTEND)), name="static")

MODEL, MODEL_META, MODEL_ERROR = load_model()
MANUAL_REF, DEFAULT_AHP_MATRIX, MANUAL_INFO = load_manual_reference()
RESEARCH_PREDICTIONS, RESEARCH_INFO = load_research_predictions()
SAME_INPUT_VERIFICATION = load_same_input_verification()
RESULTS: dict[str, dict[str, Any]] = {}
RESULT_TTL_SECONDS = 30 * 60


class ManualPayload(BaseModel):
    rows: list[dict[str, Any]] = Field(min_length=1, max_length=500)
    ahp_matrix: list[list[float]] | None = None
    ahp_weights: list[float] | None = None


class AHPCheckPayload(BaseModel):
    matrix: list[list[float]]


class AHPWeightsPayload(BaseModel):
    weights: list[float]


class ValidateRowsPayload(BaseModel):
    rows: list[dict[str, Any]] = Field(min_length=1, max_length=10000)


def _model_runtime_info() -> dict[str, Any]:
    if MODEL_META:
        return dict(MODEL_META)
    return {
        "model_name": RESEARCH_INFO.get("model_name", "RF-SMOTENC"),
        "model_version": "Output notebook eksperimen terpadu",
        "prediction_source": "Prediksi_RF_2000.csv",
        "note": "Prediksi yang disimpan hanya berlaku untuk 2.000 baris data uji penelitian yang cocok persis.",
    }


def _status() -> dict[str, Any]:
    return {
        "service": "online",
        "model_ready": MODEL is not None,
        "model_error": MODEL_ERROR,
        "research_reference_ready": bool(RESEARCH_INFO.get("available")),
        "research_reference_rows": RESEARCH_INFO.get("rows"),
        "model_name": MODEL_META.get("model_name") if MODEL_META else RESEARCH_INFO.get("model_name"),
        "model_version": MODEL_META.get("model_version") if MODEL_META else "Output notebook final (mode data penelitian)",
        "model_training_timestamp": MODEL_META.get("training_timestamp_utc") if MODEL_META else None,
        "python_version": MODEL_META.get("python_version") if MODEL_META else None,
        "sklearn_version": MODEL_META.get("sklearn_version") if MODEL_META else None,
        "metadata_threshold": MODEL_META.get("prediction_threshold", 0.5) if MODEL_META else 0.50,
        "manual_reference_ready": bool(MANUAL_INFO.get("available")),
        "manual_reference_alternatives": MANUAL_INFO.get("alternatives"),
        "same_input_verification": SAME_INPUT_VERIFICATION,
        "ahp_source": MANUAL_INFO.get("ahp_source"),
        "ahp_warning": "Profil AHP dasar v1.0 dikunci. Literatur mendukung relevansi kriteria dan hubungan sensor dengan mekanisme kegagalan; nilai pairwise merupakan penetapan peneliti, bukan bobot numerik yang disalin langsung dari satu artikel atau hasil penilaian pakar.",
        "capabilities": {
            "research_test_data": bool(RESEARCH_INFO.get("available")),
            "new_data_prediction": MODEL is not None,
            "maximum_upload_bytes": 8 * 1024 * 1024,
        },
    }


def _require_reciprocal_saaty(matrix: Any) -> None:
    arr = np.asarray(matrix, dtype=float)
    if arr.shape != (5, 5):
        raise ValueError("Matriks AHP harus berukuran 5×5.")
    upper = arr[np.triu_indices(5, 1)]
    if np.any(upper < (1 / 9) - 1e-10) or np.any(upper > 9 + 1e-10):
        raise ValueError("Nilai perbandingan pada segitiga atas harus berada pada skala Saaty 1/9 sampai 9.")


def _run_analysis(
    df: pd.DataFrame,
    ahp_matrix: list[list[float]] | None = None,
    ahp_weights: list[float] | None = None,
) -> dict[str, Any]:
    clean, errors, warnings = validate_input(df)
    research_match = is_exact_research_test_data(clean, RESEARCH_PREDICTIONS)

    if MODEL is not None and MODEL_META is not None:
        try:
            class_values = list(MODEL.classes_) if hasattr(MODEL, "classes_") else list(MODEL.named_steps["rf"].classes_)
            if 1 not in class_values:
                raise ValueError("Model tidak memiliki kelas gagal (1).")
            proba = MODEL.predict_proba(clean[FEATURE_COLUMNS])[:, class_values.index(1)]
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Model gagal memproses fitur. Periksa kompatibilitas artefak dan urutan fitur. Detail: {exc}") from exc
        threshold = float(MODEL_META.get("prediction_threshold", 0.50))
        pred = (proba > threshold).astype(int)
        predictions = clean.copy()
        predictions["Pfailure"] = proba
        predictions["Prediksi_RF"] = pred
        predictions["Status_RF"] = np.where(pred == 1, "Diprediksi gagal", "Diprediksi normal")
        model_metadata = MODEL_META
        mode = "MODEL_LIVE"
        warnings.append("Prediksi dihitung oleh pipeline Random Forest dari artefak model terpasang.")
    elif research_match:
        predictions = attach_research_predictions(clean, RESEARCH_PREDICTIONS)
        threshold = 0.50
        model_metadata = _model_runtime_info()
        mode = "DATA_PENELITIAN_TERVERIFIKASI"
        warnings.append("Mode data penelitian: prediksi RF diambil dari output notebook final yang disertakan. Mode ini hanya aktif untuk 2.000 baris test set yang cocok persis; bukan inferensi data mesin baru.")
    else:
        raise HTTPException(
            status_code=503,
            detail=(MODEL_ERROR or "Artefak model belum dipasang.") +
                   " Saat ini dashboard masih dapat memproses test set AI4I 2020 yang cocok persis dengan output notebook. Untuk data baru, pasang selected_model.joblib dan model_metadata.json dari satu eksekusi notebook final."
        )

    is_default_ahp = False
    if ahp_weights is not None:
        try:
            ahp = ahp_from_weights(ahp_weights)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
    else:
        matrix = np.asarray(ahp_matrix, dtype=float) if ahp_matrix is not None else DEFAULT_AHP_MATRIX
        try:
            _require_reciprocal_saaty(matrix)
            ahp = ahp_calculate(matrix)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        if not ahp["consistent"]:
            raise HTTPException(status_code=422, detail=f"Matriks AHP belum konsisten (CR={ahp['cr']:.4f}). Perbaiki perbandingan sebelum menjalankan TOPSIS.")
        is_default_ahp = np.allclose(matrix, DEFAULT_AHP_MATRIX, atol=1e-9)
        if not is_default_ahp:
            ahp["source"] = "MATRIKS_PAIRWISE_AHP_KUSTOM"

    ahp_note = (
        "Profil AHP dasar v1.0 digunakan tetap. Justifikasi literatur mendukung pemilihan kriteria, sedangkan angka pairwise merupakan penetapan peneliti; bukan bobot numerik yang dikutip langsung dari satu artikel atau hasil penilaian pakar."
        if is_default_ahp
        else "Analisis menggunakan konfigurasi bobot/matriks AHP kustom yang diatur manual oleh pengguna."
    )

    candidates = predictions[predictions["Prediksi_RF"] == 1].copy()
    ranking, topsis_summary = topsis_calculate(candidates, ahp["weights"])
    evaluation = evaluate_predictions(clean, predictions, ranking)
    comparison = compare_manual(ranking, MANUAL_REF) if research_match else {
        "available": False,
        "message": "Perbandingan Excel 111 vs sistem hanya ditampilkan pada batch test set penelitian, agar perbandingan tidak menyesatkan pada batch data baru."
    }
    analysis_id = str(uuid.uuid4())
    result = {
        "analysis_id": analysis_id,
        "created_at": pd.Timestamp.utcnow().isoformat(),
        "input_rows": int(len(clean)),
        "valid_rows": int(len(clean) - len(errors)),
        "predicted_failed": int((predictions["Prediksi_RF"] == 1).sum()),
        "predicted_normal": int((predictions["Prediksi_RF"] == 0).sum()),
        "candidate_count": int(len(candidates)),
        "threshold": threshold,
        "mode": mode,
        "model_metadata": model_metadata,
        "source_is_research_test": bool(research_match),
        "warnings": warnings + [
            "AI4I 2020 merupakan dataset sintetis. Prediksi bukan diagnosis pasti.",
            "Probabilitas RF adalah informasi pendukung dan bukan kriteria keenam TOPSIS.",
            ahp_note,
            "Vi merupakan indeks prioritas relatif dalam kumpulan alternatif yang sedang dianalisis, bukan probabilitas kegagalan."
        ],
        "input_valid": clean,
        "predictions": predictions,
        "ahp": ahp,
        "ranking": ranking,
        "topsis_summary": topsis_summary,
        "evaluation": evaluation,
        "comparison": comparison,
        "same_input_verification": SAME_INPUT_VERIFICATION,
    }
    # Keep only recent in-memory results; do not persist uploaded sensor rows to disk.
    now = pd.Timestamp.utcnow()
    expired = [key for key, value in RESULTS.items() if (now - pd.Timestamp(value["created_at"])).total_seconds() > RESULT_TTL_SECONDS]
    for key in expired:
        RESULTS.pop(key, None)
    if len(RESULTS) >= 20:
        RESULTS.pop(next(iter(RESULTS)))
    RESULTS[analysis_id] = result
    return result


def _public_result(r: dict[str, Any]) -> dict[str, Any]:
    predictions = r["predictions"].copy()
    ranking = r["ranking"].copy()
    return safe_json({
        "analysis_id": r["analysis_id"], "created_at": r["created_at"], "mode": r["mode"],
        "summary": {k: r[k] for k in ["input_rows", "valid_rows", "predicted_failed", "predicted_normal", "candidate_count", "threshold"]},
        "model_metadata": r["model_metadata"], "warnings": r["warnings"],
        "predictions": predictions.to_dict(orient="records"),
        "ahp": r["ahp"],
        "ranking": ranking.to_dict(orient="records"),
        "topsis_summary": r["topsis_summary"],
        "evaluation": r["evaluation"],
        "comparison": r["comparison"],
        "same_input_verification": r["same_input_verification"],
    })


def excel_safe(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    for col in out.columns:
        if pd.api.types.is_object_dtype(out[col]) or pd.api.types.is_string_dtype(out[col]):
            out[col] = out[col].map(lambda value: "'" + value if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")) else value)
    return out


def csv_safe(df: pd.DataFrame) -> pd.DataFrame:
    return excel_safe(df)


@app.get("/", response_class=HTMLResponse)
def index():
    return (FRONTEND / "index.html").read_text(encoding="utf-8")


@app.get("/api/health")
@app.get("/api/status")
def status():
    return safe_json(_status())


@app.get("/api/config")
def config():
    ahp = ahp_calculate(DEFAULT_AHP_MATRIX)
    return safe_json({
        "features": FEATURE_COLUMNS,
        "criteria": [
            {"code": "C1", "name": "Air Temperature", "direction": "Benefit"},
            {"code": "C2", "name": "Process Temperature", "direction": "Benefit"},
            {"code": "C3", "name": "Rotational Speed", "direction": "Cost"},
            {"code": "C4", "name": "Torque", "direction": "Benefit"},
            {"code": "C5", "name": "Tool Wear", "direction": "Benefit"},
        ],
        "model": _status(), "ahp_default": ahp,
    })


@app.get("/api/ahp/default")
def ahp_default():
    return safe_json(ahp_calculate(DEFAULT_AHP_MATRIX))


@app.post("/api/ahp/check")
@app.post("/api/ahp/calculate")
def ahp_check(payload: AHPCheckPayload):
    try:
        _require_reciprocal_saaty(payload.matrix)
        res = ahp_calculate(payload.matrix)
        if not np.allclose(np.asarray(payload.matrix, dtype=float), DEFAULT_AHP_MATRIX, atol=1e-9):
            res["source"] = "MATRIKS_PAIRWISE_AHP_KUSTOM"
        return safe_json(res)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/ahp/weights")
def ahp_weights_endpoint(payload: AHPWeightsPayload):
    try:
        return safe_json(ahp_from_weights(payload.weights))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/reference/manual")
def reference_manual():
    return safe_json({"available": not MANUAL_REF.empty, "rows": MANUAL_REF.to_dict(orient="records"), "info": MANUAL_INFO})


@app.get("/api/verification/same-input")
def verification_same_input():
    return safe_json(SAME_INPUT_VERIFICATION)


@app.get("/api/verification/end-to-end")
def verification_end_to_end():
    if not RESEARCH_INFO.get("available") or not MANUAL_INFO.get("available"):
        return {"available": False, "message": "Berkas sumber verifikasi belum lengkap."}
    system_file = BASE_DIR / "references" / "Ranking_TOPSIS_Sistem.csv"
    system = pd.read_csv(system_file)
    system = system.rename(columns={"Rank": "Rank", "Vi": "Vi"})
    return safe_json(compare_manual(system, MANUAL_REF))


@app.get("/api/template/csv")
def template_csv():
    sample = pd.DataFrame([{
        "UDI": "MESIN-001", "Type": "L", "Air temperature [K]": 300.0,
        "Process temperature [K]": 310.0, "Rotational speed [rpm]": 1500,
        "Torque [Nm]": 42.0, "Tool wear [min]": 100,
    }])
    buffer = io.BytesIO(sample.to_csv(index=False).encode("utf-8-sig"))
    return StreamingResponse(buffer, media_type="text/csv; charset=utf-8", headers={"Content-Disposition": "attachment; filename=template_input_mesin.csv"})


@app.post("/api/validate")
async def validate_file(file: UploadFile = File(...)):
    content = await file.read()
    try:
        df = read_input_file(file.filename or "input.csv", content)
        clean, errors, warnings = validate_input(df)
        return safe_json({
            "valid": True, "rows": int(len(clean)), "warnings": warnings,
            "columns": list(df.columns), "preview": clean.head(10).to_dict(orient="records"),
            "has_actual_label": TARGET in clean.columns,
        })
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/analyze/upload")
async def analyze_upload(file: UploadFile = File(...), ahp_matrix: str = Form(""), ahp_weights: str = Form("")):
    content = await file.read()
    try:
        df = read_input_file(file.filename or "input.csv", content)
        matrix = json.loads(ahp_matrix) if ahp_matrix else None
        weights = json.loads(ahp_weights) if ahp_weights else None
        return _public_result(_run_analysis(df, matrix, weights))
    except HTTPException:
        raise
    except (ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/analyze/manual")
def analyze_manual(payload: ManualPayload):
    try:
        df = pd.DataFrame(payload.rows)
        df = df.rename(columns={
            "Air temperature": "Air temperature [K]", "Process temperature": "Process temperature [K]",
            "Rotational speed": "Rotational speed [rpm]", "Torque": "Torque [Nm]", "Tool wear": "Tool wear [min]",
        })
        return _public_result(_run_analysis(df, payload.ahp_matrix, payload.ahp_weights))
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/analyze/demo")
def analyze_demo(ahp_matrix: str = Form(""), ahp_weights: str = Form("")):
    try:
        df = make_demo_test_data()
        matrix = json.loads(ahp_matrix) if ahp_matrix else None
        weights = json.loads(ahp_weights) if ahp_weights else None
        return _public_result(_run_analysis(df, matrix, weights))
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Demo gagal dijalankan: {exc}") from exc


@app.get("/api/results/{analysis_id}")
def get_result(analysis_id: str):
    if analysis_id not in RESULTS:
        raise HTTPException(status_code=404, detail="Hasil analisis tidak ditemukan atau sudah kedaluwarsa.")
    return _public_result(RESULTS[analysis_id])


@app.get("/api/export/{analysis_id}.xlsx")
def export_xlsx(analysis_id: str):
    if analysis_id not in RESULTS:
        raise HTTPException(status_code=404, detail="Hasil analisis tidak ditemukan atau sudah kedaluwarsa.")
    r = RESULTS[analysis_id]
    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        pd.DataFrame([{
            "ID Analisis": r["analysis_id"], "Tanggal": r["created_at"], "Mode": r["mode"],
            "Jumlah Data": r["input_rows"], "Prediksi Gagal": r["predicted_failed"],
            "Prediksi Normal": r["predicted_normal"], "Alternatif TOPSIS": r["candidate_count"],
            "Threshold": r["threshold"], "Model": r["model_metadata"].get("model_name"),
            "Sumber AHP": r["ahp"].get("source"), "CR": r["ahp"].get("cr"),
        }]).to_excel(writer, sheet_name="Ringkasan", index=False)
        excel_safe(r["input_valid"]).to_excel(writer, sheet_name="Input_Valid", index=False)
        excel_safe(r["predictions"]).to_excel(writer, sheet_name="Prediksi_RF", index=False)
        pd.DataFrame(r["ahp"]["matrix"], columns=["C1", "C2", "C3", "C4", "C5"], index=["C1", "C2", "C3", "C4", "C5"]).to_excel(writer, sheet_name="AHP_Matriks")
        pd.DataFrame(r["ahp"]["normalized_matrix"], columns=["C1", "C2", "C3", "C4", "C5"], index=["C1", "C2", "C3", "C4", "C5"]).to_excel(writer, sheet_name="AHP_Normalisasi")
        pd.DataFrame({"Kriteria": ["C1", "C2", "C3", "C4", "C5"], "Bobot": r["ahp"]["weights"]}).to_excel(writer, sheet_name="AHP_Bobot", index=False)
        excel_safe(r["ranking"]).to_excel(writer, sheet_name="TOPSIS_Ranking", index=False)
        if r["evaluation"]:
            pd.DataFrame(r["evaluation"]["at_k"]).to_excel(writer, sheet_name="Evaluasi_AtK", index=False)
            pd.DataFrame([{k: v for k, v in r["evaluation"].items() if k != "at_k"}]).to_excel(writer, sheet_name="Evaluasi", index=False)
        if r["comparison"].get("available"):
            excel_safe(pd.DataFrame(r["comparison"]["table"])).to_excel(writer, sheet_name="Manual_vs_Sistem", index=False)
        # Metadata dapat berisi array/dict; serialisasikan agar setiap versi pandas/openpyxl dapat menulisnya.
        metadata_row = {
            key: json.dumps(value, ensure_ascii=False) if isinstance(value, (dict, list, tuple)) else value
            for key, value in r["model_metadata"].items()
        }
        pd.DataFrame([metadata_row]).to_excel(writer, sheet_name="Metadata_Model", index=False)
        if r["topsis_summary"].get("ideal_positive") is not None:
            pd.DataFrame({
                "Kriteria": ["C1 Air temperature", "C2 Process temperature", "C3 Rotational speed", "C4 Torque", "C5 Tool wear"],
                "A_Plus": r["topsis_summary"]["ideal_positive"],
                "A_Minus": r["topsis_summary"]["ideal_negative"],
            }).to_excel(writer, sheet_name="Solusi_Ideal", index=False)
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", headers={"Content-Disposition": f"attachment; filename=hasil_analisis_{analysis_id[:8]}.xlsx"})


@app.get("/api/export/{analysis_id}.csv")
def export_csv(analysis_id: str, kind: str = "ranking"):
    if analysis_id not in RESULTS:
        raise HTTPException(status_code=404, detail="Hasil analisis tidak ditemukan atau sudah kedaluwarsa.")
    r = RESULTS[analysis_id]
    allowed = {
        "ranking": r["ranking"],
        "predictions": r["predictions"],
        "comparison": pd.DataFrame(r["comparison"].get("table", [])),
    }
    if kind not in allowed:
        raise HTTPException(status_code=422, detail="kind harus ranking, predictions, atau comparison.")
    data = csv_safe(allowed[kind]).to_csv(index=False).encode("utf-8-sig")
    return StreamingResponse(io.BytesIO(data), media_type="text/csv; charset=utf-8", headers={"Content-Disposition": f"attachment; filename={kind}_{analysis_id[:8]}.csv"})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app:app", host="127.0.0.1", port=8000, reload=True)
