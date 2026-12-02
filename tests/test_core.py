import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

import numpy as np
from spk_core import ahp_calculate, PROVISIONAL_AHP_MATRIX, topsis_calculate
import pandas as pd


def test_ahp_reference_is_consistent():
    result = ahp_calculate(PROVISIONAL_AHP_MATRIX)
    assert result["consistent"] is True
    assert abs(result["cr"] - 0.0034136264238066) < 1e-9


def test_topsis_returns_ordered_scores():
    data = pd.DataFrame({
        "UDI": ["x1", "x2"], "Type": ["L", "M"],
        "Air temperature [K]": [300.0, 301.0],
        "Process temperature [K]": [310.0, 311.0],
        "Rotational speed [rpm]": [1400, 1500],
        "Torque [Nm]": [50.0, 55.0],
        "Tool wear [min]": [100, 150],
    })
    ahp = ahp_calculate(PROVISIONAL_AHP_MATRIX)
    out, _ = topsis_calculate(data, ahp["weights"])
    assert len(out) == 2
    assert out.iloc[0]["Vi"] >= out.iloc[1]["Vi"]


def test_final_research_reference_has_2000_rows_and_113_candidates():
    from spk_core import (
        make_demo_test_data, load_research_predictions, is_exact_research_test_data,
        attach_research_predictions, PROVISIONAL_AHP_MATRIX, ahp_calculate,
        topsis_calculate, REFERENCE_RANKING_PATH,
    )
    demo = make_demo_test_data()
    reference, info = load_research_predictions()
    assert info["available"] is True
    assert len(demo) == 2000
    clean, _, _ = __import__("spk_core").validate_input(demo)
    assert is_exact_research_test_data(clean, reference)
    predictions = attach_research_predictions(clean, reference)
    candidates = predictions[predictions["Prediksi_RF"] == 1].copy()
    assert len(candidates) == 113
    assert int((candidates["Machine failure"] == 1).sum()) == 51
    assert int((candidates["Machine failure"] == 0).sum()) == 62
    ranking, _ = topsis_calculate(candidates, ahp_calculate(PROVISIONAL_AHP_MATRIX)["weights"])
    expected = pd.read_csv(REFERENCE_RANKING_PATH)
    assert ranking["UDI"].astype(str).tolist() == expected["UDI"].astype(str).tolist()
    assert np.max(np.abs(ranking["Vi"].to_numpy() - expected["Vi"].to_numpy())) <= 1e-9


def test_same_input_topsis_verification_matches_all_111():
    from spk_core import load_same_input_verification
    result = load_same_input_verification()
    assert result["available"] is True
    assert result["alternatives"] == 111
    assert result["rank_same"] == 111
    assert result["rank_identical"] is True
    assert result["vi_within_tolerance"] is True
    assert result["max_vi_difference"] <= 1e-9


def test_manual_vs_system_is_an_outer_join_not_accuracy():
    from spk_core import compare_manual, load_manual_reference, load_research_predictions, REFERENCE_RANKING_PATH
    manual, _, _ = load_manual_reference()
    system = pd.read_csv(REFERENCE_RANKING_PATH)
    comparison = compare_manual(system, manual)
    assert comparison["available"] is True
    assert comparison["manual_count"] == 111
    assert comparison["system_count"] == 113
    assert comparison["common_udi"] == 105
    assert comparison["manual_only"] == 6
    assert comparison["system_only"] == 8
    assert "bukan akurasi klasifikasi" in comparison["warning"]


def test_duplicate_udi_blocks_manual_comparison():
    from spk_core import compare_manual, load_manual_reference
    manual, _, _ = load_manual_reference()
    system = pd.DataFrame({"UDI": ["1", "1"], "Rank": [1, 2], "Vi": [0.9, 0.8]})
    result = compare_manual(system, manual)
    assert result["available"] is False
    assert "UDI ganda" in result["message"]


def test_rejects_over_10000_rows():
    from spk_core import validate_input
    data = pd.DataFrame({
        "Type": ["L"] * 10001,
        "Air temperature [K]": [300.0] * 10001,
        "Process temperature [K]": [310.0] * 10001,
        "Rotational speed [rpm]": [1500] * 10001,
        "Torque [Nm]": [40.0] * 10001,
        "Tool wear [min]": [100] * 10001,
    })
    try:
        validate_input(data)
    except ValueError as exc:
        assert "maksimal 10.000" in str(exc)
    else:
        raise AssertionError("Harus menolak lebih dari 10.000 baris")


def test_live_model_artifact_can_predict_new_rows():
    from spk_core import load_model, DATASET_PATH, FEATURE_COLUMNS

    model, metadata, error = load_model()
    assert error is None, error
    assert model is not None
    assert metadata["model_name"] == "RF-SMOTENC"
    sample = pd.read_csv(DATASET_PATH).head(5)[FEATURE_COLUMNS]
    probabilities = model.predict_proba(sample)[:, list(model.classes_).index(1)]
    assert probabilities.shape == (5,)
    assert np.isfinite(probabilities).all()
    assert ((probabilities >= 0) & (probabilities <= 1)).all()


def test_new_csv_without_actual_label_runs_live_rf_and_topsis():
    import sys
    from fastapi.testclient import TestClient
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from backend.app import app, MODEL
    from spk_core import DATASET_PATH, FEATURE_COLUMNS

    assert MODEL is not None
    df = pd.read_csv(DATASET_PATH)
    probabilities = MODEL.predict_proba(df[FEATURE_COLUMNS])[:, list(MODEL.classes_).index(1)]
    selected = df.loc[np.argsort(probabilities)[-8:], FEATURE_COLUMNS].copy().reset_index(drop=True)
    # Small changes make this a separate input batch, not the stored research test-set file.
    for column in FEATURE_COLUMNS[1:]:
        selected[column] = selected[column].astype(float) + 0.01
    csv_bytes = selected.to_csv(index=False).encode("utf-8")

    client = TestClient(app)
    response = client.post(
        "/api/analyze/upload",
        files={"file": ("data_mesin_baru.csv", csv_bytes, "text/csv")},
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["mode"] == "MODEL_LIVE"
    assert result["summary"]["input_rows"] == 8
    assert result["summary"]["candidate_count"] >= 2
    assert len(result["ranking"]) == result["summary"]["candidate_count"]
    assert result["evaluation"] is None


def test_ahp_from_weights_normalizes_and_is_consistent():
    from spk_core import ahp_from_weights
    res = ahp_from_weights([10, 10, 20, 20, 40])
    assert res["consistent"] is True
    assert abs(sum(res["weights"]) - 1.0) < 1e-9
    assert abs(res["weights"][0] - 0.10) < 1e-9
    assert abs(res["weights"][4] - 0.40) < 1e-9
    assert res["cr"] == 0.0
