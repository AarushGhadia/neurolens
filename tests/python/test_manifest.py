from pathlib import Path

from pipeline.manifest import BASELINE_ID, get_asset, load_manifest, save_manifest

SRS_SCAN_IDS = {
    "t1_s01_n00_i00", "t1_s01_n01_i00", "t1_s01_n03_i00", "t1_s01_n05_i00",
    "t1_s01_n07_i00", "t1_s01_n09_i00", "t1_s03_n00_i00", "t1_s05_n00_i00",
    "t1_s09_n00_i00", "t1_s01_n00_i20", "t2_s01_n00_i00", "pd_s01_n00_i00",
}


def test_manifest_ids_unique():
    ids = [a.id for a in load_manifest()]
    assert len(ids) == len(set(ids))


def test_baseline_present():
    b = get_asset(load_manifest(), BASELINE_ID)
    assert (b.modality, b.thickness_mm, b.noise_pct, b.inu_pct) == ("T1", 1, 0, 0)
    assert b.model == "standard"


def test_scan_inventory_matches_srs():
    scans = {a.id for a in load_manifest() if a.kind == "scan" and a.model == "standard"}
    assert scans == SRS_SCAN_IDS


def test_every_asset_has_alias_and_output():
    for a in load_manifest():
        assert a.download_alias, a.id
        assert a.output_filename.endswith(".nii.gz"), a.id


def test_scan_alias_format():
    a = get_asset(load_manifest(), "t1_s03_n00_i00")
    assert a.download_alias == "T1 ICBM normal 3mm pn0 rf0"


def test_roundtrip(tmp_path: Path):
    assets = load_manifest()
    out = tmp_path / "m.json"
    save_manifest(assets, out)
    assert load_manifest(out) == assets
