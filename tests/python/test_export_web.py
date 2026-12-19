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



def test_failed_export_leaves_the_previous_manifest_and_its_files_intact(processed, tmp_path):
    web = tmp_path / "web"
    export(_assets(processed), processed, web)
    before = (web / "manifest.json").read_text()
    # A re-export with new data that fails partway must not break what is already published.
    rng = np.random.default_rng(9)
    _save(processed, "t1_s01_n09_i00.nii.gz", rng.uniform(0, 1200, (8, 8, 8)))
    with pytest.raises(ValueError):
        export(_assets(processed), processed, web, max_bytes=100)
    assert (web / "manifest.json").read_text() == before
    assert all((web / r["url"]).exists() for r in json.loads(before))
    assert not list(web.glob("*.tmp*"))


def test_successful_export_removes_display_copies_it_no_longer_lists(processed, tmp_path):
    web = tmp_path / "web"
    export(_assets(processed), processed, web)
    _save(processed, "t1_s01_n09_i00.nii.gz", np.random.default_rng(9).uniform(0, 1200, (8, 8, 8)))
    recs = export(_assets(processed), processed, web)
    assert sorted(p.name for p in web.glob("*.nii.gz")) == sorted(r["url"] for r in recs)

# --- P2 subjects (Task 15) ---------------------------------------------------------------------------------------
from pipeline.export_web import block_average_2x, labels_on_grid  # noqa: E402

HALF = np.array([[0.5, 0, 0, -90], [0, 0.5, 0, -126], [0, 0, 0.5, -72], [0, 0, 0, 1]], float)


def test_block_average_2x_keeps_tissue_volume_and_centres_blocks():
    rng = np.random.default_rng(0)
    frac = rng.random((4, 6, 8)).astype(np.float32)
    out = block_average_2x(nib.Nifti1Image(frac, HALF))
    assert out.shape == (2, 3, 4)
    assert np.allclose(out.header.get_zooms()[:3], (1, 1, 1))
    # total tissue volume (fraction x voxel volume) is unchanged
    assert np.isclose(frac.sum() * 0.125, np.asarray(out.dataobj).sum() * 1.0, rtol=1e-6)
    # voxel (0,0,0) of the output is the mean of the first 2x2x2 block, centred between old voxels 0 and 1
    assert np.isclose(np.asarray(out.dataobj)[0, 0, 0], frac[:2, :2, :2].mean())
    assert np.allclose(out.affine[:3, 3], [-89.75, -125.75, -71.75])


def test_labels_on_grid_looks_up_the_label_at_each_target_voxel_centre():
    labels = np.zeros((4, 4, 4), np.uint8)
    labels[2:, :, :] = 3                           # x >= -89.0 mm is label 3 on the 0.5 mm grid
    target = nib.Nifti1Image(np.zeros((3, 2, 2), np.float32), np.array(
        [[1, 0, 0, -90], [0, 1, 0, -126], [0, 0, 1, -72], [0, 0, 0, 1]], float))
    out = labels_on_grid(nib.Nifti1Image(labels, HALF), target)
    assert out.shape == (3, 2, 2)
    assert out[0, 0, 0] == 0 and out[1, 0, 0] == 3
    assert out[2, 0, 0] == 0                       # x = -88 mm is outside the 4-voxel label grid


from pipeline.export_web import crop_to_extent  # noqa: E402


def test_crop_to_extent_keeps_whole_voxels_inside_the_reference_box():
    big = np.arange(10 * 8 * 6, dtype=np.float32).reshape(10, 8, 6)
    aff = np.array([[1, 0, 0, -5], [0, 1, 0, -4], [0, 0, 1, -3], [0, 0, 0, 1]], float)
    ref = nib.Nifti1Image(np.zeros((6, 4, 4), np.uint8), np.array(
        [[0.5, 0, 0, -2.25], [0, 0.5, 0, -2.25], [0, 0, 0.5, -1.25], [0, 0, 0, 1]], float))
    out = crop_to_extent(nib.Nifti1Image(big, aff), ref)
    # reference voxels (edges) span x -2.5..0.5, y -2.5..-0.5, z -1.5..0.5: whole 1 mm voxels x -2..0, y -2..-1, z -1..0
    assert out.shape == (3, 2, 2)
    assert np.allclose(out.affine[:3, 3], [-2, -2, -1])
    assert np.array_equal(np.asarray(out.dataobj), big[3:6, 2:4, 2:4])


def test_display_copies_use_maximum_gzip_compression(processed, tmp_path):
    # Task 17: the Baseline download is the cold-load critical path; level 9 is ~4% smaller and NiiVue reads any level.
    recs = export(_assets(processed), processed, tmp_path / "web")
    for r in recs:
        head = (tmp_path / "web" / r["url"]).read_bytes()[:10]
        assert head[:2] == b"\x1f\x8b" and head[8] == 2, f"{r['id']}: gzip XFL {head[8]} (2 means maximum compression)"
