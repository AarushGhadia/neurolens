import json
import re
from dataclasses import replace

import nibabel as nib
import numpy as np
import pytest

from pipeline.export_web import export, quantize_scan
from pipeline.manifest import get_asset, load_manifest

AFF1 = np.array([[1, 0, 0, -90], [0, 1, 0, -126], [0, 0, 1, -72], [0, 0, 0, 1]], float)
# BrainWeb files store (z, y, x): array axis 0 is world z.
AFF_ZYX3 = np.array([[0, 0, 1, -90], [0, 1, 0, -126], [3, 0, 0, -72], [0, 0, 0, 1]], float)


def _save(d, name, data, aff=AFF1):
    nib.save(nib.Nifti1Image(np.asarray(data, np.float32), aff), str(d / name))


@pytest.fixture
def processed(tmp_path):
    rng = np.random.default_rng(1)
    src = tmp_path / "processed"; src.mkdir()
    gm = np.zeros((8, 8, 8)); gm[:4] = 1
    _save(src, "t1_s01_n00_i00.nii.gz", rng.uniform(0, 1000, gm.shape))
    _save(src, "t1_s01_n09_i00.nii.gz", rng.uniform(0, 1200, gm.shape))
    _save(src, "t1_s03_n00_i00.nii.gz", rng.uniform(0, 1000, (3, 8, 8)), AFF_ZYX3)
    _save(src, "tissue_discrete.nii.gz", 2 * gm + 3 * (1 - gm))
    _save(src, "tissue_gm.nii.gz", gm)
    return src


def _assets(processed):
    return [a for a in load_manifest() if (processed / a.output_filename).exists()]


def test_quantize_roundtrip_error():
    data = np.random.default_rng(2).uniform(0, 1000, 10_000)
    q, slope, inter = quantize_scan(data, 0.0, 1000.0)
    assert q.dtype == np.uint8
    assert np.max(np.abs(q * slope + inter - data)) <= slope / 2 + 1e-9


def test_shared_scale_identical_for_all_t1(processed, tmp_path):
    recs = export(_assets(processed), processed, tmp_path / "web")
    scales = {(round(float(nib.load(str(tmp_path / "web" / r["url"])).dataobj.slope), 9),
               round(float(nib.load(str(tmp_path / "web" / r["url"])).dataobj.inter), 9))
              for r in recs if r["kind"] == "scan"}
    assert len(scales) == 1


def test_affine_preserved(processed, tmp_path):
    recs = export(_assets(processed), processed, tmp_path / "web")
    r = next(r for r in recs if r["id"] == "t1_s03_n00_i00")
    assert np.allclose(nib.load(str(tmp_path / "web" / r["url"])).affine, AFF_ZYX3)
    assert r["affine"] == AFF_ZYX3.tolist()  # recorded for the app's FR-204 geometry check


def test_shape_and_spacing_in_world_xyz_order(processed, tmp_path):
    recs = export(_assets(processed), processed, tmp_path / "web")
    r = next(r for r in recs if r["id"] == "t1_s03_n00_i00")
    assert r["shape"] == [8, 8, 3] and r["spacingMm"] == [1.0, 1.0, 3.0]
    assert r["thicknessMm"] == 3 and r["modality"] == "T1"


def test_fuzzy_slope_and_discrete_unscaled(processed, tmp_path):
    recs = {r["id"]: r for r in export(_assets(processed), processed, tmp_path / "web")}
    gm = nib.load(str(tmp_path / "web" / recs["tissue_gm"]["url"]))
    assert gm.get_data_dtype() == np.uint8 and gm.get_fdata().max() == pytest.approx(1.0)
    d = nib.load(str(tmp_path / "web" / recs["tissue_discrete"]["url"]))
    assert set(np.unique(np.asanyarray(d.dataobj))) == {2, 3}


def test_filename_has_hash_and_manifest_written(processed, tmp_path):
    recs = export(_assets(processed), processed, tmp_path / "web")
    assert all(re.fullmatch(r"[a-z0-9_]+\.[0-9a-f]{8}\.nii\.gz", r["url"]) for r in recs)
    assert json.loads((tmp_path / "web" / "manifest.json").read_text()) == recs


def test_scan_window_from_baseline(processed, tmp_path):
    recs = {r["id"]: r for r in export(_assets(processed), processed, tmp_path / "web")}
    assert recs["t1_s01_n00_i00"]["calMax"] > recs["t1_s01_n00_i00"]["calMin"]
    assert recs["t1_s01_n09_i00"]["calMax"] == recs["t1_s01_n00_i00"]["calMax"]  # FR-310 shared window


def test_size_guard_raises(processed, tmp_path):
    with pytest.raises(ValueError):
        export(_assets(processed), processed, tmp_path / "web", max_bytes=100)
