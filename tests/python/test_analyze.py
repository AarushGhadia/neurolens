import csv
import json
import subprocess
from dataclasses import replace

import nibabel as nib
import numpy as np
import pytest

from pipeline.analyze import CSV_FIELDS, assert_preregistration_committed, run_analysis, write_results
from pipeline.manifest import load_manifest

AFF1 = np.array([[1, 0, 0, -90], [0, 1, 0, -126], [0, 0, 1, -72], [0, 0, 0, 1]], float)
AFF3 = AFF1.copy(); AFF3[2, 2] = 3


def _save(d, name, data, aff):
    nib.save(nib.Nifti1Image(np.asarray(data, np.float32), aff), str(d / name))


@pytest.fixture
def processed(tmp_path):
    rng = np.random.default_rng(0)
    gm = np.zeros((6, 6, 6)); gm[:3] = 1.0
    wm = 1.0 - gm
    base = 100 * gm + 200 * wm + rng.normal(0, 1, gm.shape)
    discrete = 2 * gm + 3 * wm
    _save(tmp_path, "t1_s01_n00_i00.nii.gz", base, AFF1)
    _save(tmp_path, "t1_s01_n03_i00.nii.gz", base + rng.normal(0, 6, gm.shape), AFF1)
    _save(tmp_path, "t1_s01_n09_i00.nii.gz", base * 1.2, AFF1)  # scaled: fails R3
    _save(tmp_path, "tissue_discrete.nii.gz", discrete, AFF1)
    _save(tmp_path, "tissue_gm.nii.gz", gm, AFF1)
    _save(tmp_path, "tissue_wm.nii.gz", wm, AFF1)
    _save(tmp_path, "tissue_csf.nii.gz", np.zeros_like(gm), AFF1)
    gm3 = np.zeros((6, 6, 2)); gm3[:3] = 1.0
    _save(tmp_path, "t1_s03_n00_i00.nii.gz", 100 * gm3 + 200 * (1 - gm3) + rng.normal(0, 1, gm3.shape), AFF3)
    _save(tmp_path, "tissue_gm_s03.nii.gz", gm3, AFF3)
    _save(tmp_path, "tissue_wm_s03.nii.gz", 1 - gm3, AFF3)
    return tmp_path


def _rows(processed):
    rows, volumes = run_analysis(load_manifest(), processed)
    return {r.asset_id: r for r in rows}, volumes


def test_self_row_zero_nrmse(processed):
    rows, _ = _rows(processed)
    assert rows["t1_s01_n00_i00"].comparison_type == "self"
    assert rows["t1_s01_n00_i00"].nrmse == pytest.approx(0, abs=1e-9)


def test_noise_row_has_cnr_and_nrmse(processed):
    r = _rows(processed)[0]["t1_s01_n03_i00"]
    assert r.comparison_type == "noise" and r.cnr > 0 and r.nrmse > 0 and r.analysis_status == "ok"


def test_incomparable_scaling_blanks_nrmse_keeps_cnr(processed):
    r = _rows(processed)[0]["t1_s01_n09_i00"]
    assert r.nrmse is None and r.analysis_status == "incomparable_scaling" and r.cnr is not None


def test_thickness_rows_have_no_nrmse(processed):
    r = _rows(processed)[0]["t1_s03_n00_i00"]
    assert r.comparison_type == "thickness"
    assert r.nrmse is None and r.analysis_status == "not_applicable_thickness"
    assert r.n_gm_voxels == 36 and r.cnr is not None


def test_missing_scans_are_skipped(processed):
    rows, _ = _rows(processed)
    assert "t1_s01_n05_i00" not in rows


def test_null_written_as_blank_csv_and_null_json(processed, tmp_path):
    rows, volumes = run_analysis(load_manifest(), processed)
    out = tmp_path / "results"
    write_results(rows, volumes, out)
    lines = (out / "metrics.csv").read_text().splitlines()
    assert lines[0] == ",".join(CSV_FIELDS)
    thick = next(r for r in csv.DictReader(lines) if r["asset_id"] == "t1_s03_n00_i00")
    assert thick["nrmse"] == ""
    js = json.loads((out / "metrics.json").read_text())
    assert next(r for r in js if r["asset_id"] == "t1_s03_n00_i00")["nrmse"] is None


def test_tissue_volumes(processed):
    _, volumes = _rows(processed)
    assert volumes["gm"]["ml"] == pytest.approx(108 / 1000)
    assert volumes["gm"]["percent_of_sum"] == pytest.approx(50.0)


def test_csv_fields_match_srs():
    assert CSV_FIELDS == ["asset_id", "comparison_type", "modality", "thickness_mm", "noise_pct", "inu_pct",
                          "n_gm_voxels", "n_wm_voxels", "n_mask_voxels", "cnr", "nrmse", "analysis_status"]


def _git(repo, *args):
    subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True)


def test_refuses_uncommitted_preregistration(tmp_path):
    _git(tmp_path, "init", "-q")
    (tmp_path / "docs").mkdir()
    prereg = tmp_path / "docs" / "preregistration.md"
    prereg.write_text("rules")
    with pytest.raises(RuntimeError):
        assert_preregistration_committed(tmp_path)  # never committed
    _git(tmp_path, "add", "-A")
    _git(tmp_path, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "rules")
    assert_preregistration_committed(tmp_path)
    prereg.write_text("changed")
    with pytest.raises(RuntimeError):
        assert_preregistration_committed(tmp_path)
