"""Run the pre-registered image-quality analysis (docs/preregistration.md).

Every Comparison Scan is compared with the fixed Baseline Scan. Values that
cannot be computed are None (blank in CSV, null in JSON), never 0.
"""
from __future__ import annotations

import csv
import json
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path

import nibabel as nib
import numpy as np

from pipeline import metrics as m
from pipeline.manifest import BASELINE_ID, ROOT, Asset, get_asset

CSV_FIELDS = ["asset_id", "comparison_type", "modality", "thickness_mm", "noise_pct", "inu_pct",
              "n_gm_voxels", "n_wm_voxels", "n_mask_voxels", "cnr", "nrmse", "analysis_status"]


@dataclass
class MetricRow:
    asset_id: str
    comparison_type: str          # self | noise | thickness | inu
    modality: str
    thickness_mm: int
    noise_pct: int
    inu_pct: int
    n_gm_voxels: int | None
    n_wm_voxels: int | None
    n_mask_voxels: int | None
    cnr: float | None
    nrmse: float | None
    analysis_status: str


def assert_preregistration_committed(repo: Path = ROOT) -> None:
    """Refuse to analyze real data unless the rules are committed and unchanged (R0)."""
    rel = "docs/preregistration.md"
    dirty = subprocess.run(["git", "status", "--porcelain", rel], cwd=repo, capture_output=True, text=True)
    last = subprocess.run(["git", "log", "-1", "--format=%H", "--", rel], cwd=repo, capture_output=True, text=True)
    if dirty.stdout.strip() or not last.stdout.strip():
        raise RuntimeError(f"{rel} must be committed, with no uncommitted changes, before analysis runs")


def _comparison_type(a: Asset) -> str | None:
    if a.model != "standard" or a.kind != "scan" or a.modality != "T1":
        return None
    changed = [k for k, v in (("noise", a.noise_pct), ("thickness", a.thickness_mm - 1), ("inu", a.inu_pct)) if v]
    if not changed:
        return "self"
    return changed[0] if len(changed) == 1 else None


def _load(processed: Path, asset: Asset):
    img = nib.load(str(processed / asset.output_filename))
    return img, img.get_fdata(dtype=np.float64)


def _same_grid(a, b, what: str) -> None:
    if a.shape[:3] != b.shape[:3] or not np.allclose(a.affine, b.affine, atol=1e-4):
        raise ValueError(f"{what}: grids differ; refusing to compare misaligned images")


def _status(*statuses: str) -> str:
    return next((s for s in statuses if s != "ok"), "ok")


def run_analysis(assets: list[Asset], processed_dir: Path) -> tuple[list[MetricRow], dict]:
    processed = Path(processed_dir)
    have = lambda a: (processed / a.output_filename).exists()  # noqa: E731

    base_img, base = _load(processed, get_asset(assets, BASELINE_ID))
    maps = {k: _load(processed, get_asset(assets, f"tissue_{k}")) for k in ("discrete", "gm", "wm", "csf")}
    for k, (img, _) in maps.items():
        _same_grid(base_img, img, f"tissue_{k}")
    mask = m.brain_mask(np.rint(maps["discrete"][1]).astype(int))
    gm1, wm1 = m.tissue_region(maps["gm"][1]), m.tissue_region(maps["wm"][1])
    denom = m.nrmse_denominator(base, mask)

    rows: list[MetricRow] = []
    for a in assets:
        kind = _comparison_type(a)
        if kind is None or not have(a):
            continue
        img, scan = _load(processed, a)
        common = dict(asset_id=a.id, comparison_type=kind, modality=a.modality,
                      thickness_mm=a.thickness_mm, noise_pct=a.noise_pct, inu_pct=a.inu_pct)
        if kind == "thickness":
            # R1: CNR on the Scan's own grid with BrainWeb's matching thick-slice maps; no resampling.
            gm_img, gm_t = _load(processed, get_asset(assets, f"tissue_gm_s{a.thickness_mm:02d}"))
            wm_img, wm_t = _load(processed, get_asset(assets, f"tissue_wm_s{a.thickness_mm:02d}"))
            _same_grid(img, gm_img, a.id); _same_grid(img, wm_img, a.id)
            gm, wm = m.tissue_region(gm_t), m.tissue_region(wm_t)
            value, status = m.cnr(scan, gm, wm)
            rows.append(MetricRow(**common, n_gm_voxels=int(gm.sum()), n_wm_voxels=int(wm.sum()),
                                  n_mask_voxels=None, cnr=value, nrmse=None,
                                  analysis_status=_status(status, "not_applicable_thickness")))
            continue
        _same_grid(base_img, img, a.id)
        value, c_status = m.cnr(scan, gm1, wm1)
        if m.is_comparable(base, scan, wm1):
            err, n_status = m.nrmse(base, scan, mask, denom)
        else:
            err, n_status = None, "incomparable_scaling"  # R3
        if kind == "self" and (err is None or err >= 1e-9):
            raise RuntimeError(f"R6 self-check failed: Baseline vs itself gave NRMSE {err}")
        rows.append(MetricRow(**common, n_gm_voxels=int(gm1.sum()), n_wm_voxels=int(wm1.sum()),
                              n_mask_voxels=int(mask.sum()), cnr=value, nrmse=err,
                              analysis_status=_status(c_status, n_status)))

    voxel_mm3 = float(np.prod(maps["gm"][0].header.get_zooms()[:3]))
    ml = {k: m.tissue_volume_ml(maps[k][1], voxel_mm3) for k in ("gm", "wm", "csf")}
    total = sum(ml.values())
    volumes = {k: {"ml": v, "percent_of_sum": 100 * v / total if total else None} for k, v in ml.items()}
    return rows, volumes


def _clean(v):
    return round(v, 6) if isinstance(v, float) else v


def write_results(rows: list[MetricRow], volumes: dict, out_dir: Path) -> None:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    records = [{k: _clean(v) for k, v in asdict(r).items()} for r in rows]
    with open(out / "metrics.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CSV_FIELDS, lineterminator="\n")
        w.writeheader()
        for r in records:
            w.writerow({k: ("" if v is None else v) for k, v in r.items()})
    (out / "metrics.json").write_text(json.dumps(records, indent=2) + "\n")
    vols = {k: {kk: _clean(vv) for kk, vv in v.items()} for k, v in volumes.items()}
    (out / "tissue_volumes.json").write_text(json.dumps(vols, indent=2) + "\n")
