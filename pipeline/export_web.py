"""Write compact display copies of every Asset for the website.

These are for viewing only; every reported number comes from the full-precision
files in data/processed/ (pipeline/analyze.py).

* Scans: 8-bit, with ONE linear scale shared by every Scan of the same Modality,
  stored in the NIfTI scl_slope/scl_inter fields, so the viewer still shows
  values in real units and Comparison Scans can use the Baseline Scan's display
  window unchanged (FR-310).
* Fuzzy Tissue Maps: 8-bit fractions (slope 1/255). Discrete maps: 8-bit labels.
* File names carry a content hash so the site can cache them forever.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import nibabel as nib
import numpy as np

from pipeline.manifest import Asset
from pipeline.metrics import brain_mask

MAX_BYTES = 12_000_000


def quantize_scan(data: np.ndarray, vmin: float, vmax: float) -> tuple[np.ndarray, float, float]:
    """Map [vmin, vmax] linearly onto 0..255; return (uint8 data, slope, inter)."""
    slope = (vmax - vmin) / 255.0
    q = np.clip(np.rint((data - vmin) / slope), 0, 255).astype(np.uint8)
    return q, float(slope), float(vmin)


def _world_order(img, values) -> list:
    """Reorder per-array-axis values (shape, spacing) into world X, Y, Z order."""
    axes = nib.orientations.io_orientation(img.affine)[:, 0].astype(int)
    out = [None] * 3
    for array_axis, world_axis in enumerate(axes):
        out[world_axis] = values[array_axis]
    return out


def _write(out_dir: Path, asset: Asset, data: np.ndarray, affine, slope: float, inter: float,
           max_bytes: int) -> tuple[str, int]:
    img = nib.Nifti1Image(data, affine)
    img.header.set_slope_inter(slope, inter)
    img.header.set_xyzt_units("mm")
    tmp = out_dir / f"{asset.id}.tmp.nii.gz"
    nib.save(img, str(tmp))
    size = tmp.stat().st_size
    if size > max_bytes:
        tmp.unlink()
        raise ValueError(f"{asset.id}: display copy is {size} bytes, over the {max_bytes} byte budget")
    digest = hashlib.sha256(tmp.read_bytes()).hexdigest()[:8]
    name = f"{asset.id}.{digest}.nii.gz"
    tmp.rename(out_dir / name)
    return name, size


def export(assets: list[Asset], processed_dir: Path, out_dir: Path, *, max_bytes: int = MAX_BYTES) -> list[dict]:
    processed, out = Path(processed_dir), Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.nii.gz"):
        old.unlink()
    present = [a for a in assets if (processed / a.output_filename).exists()]
    load = lambda a: nib.load(str(processed / a.output_filename))  # noqa: E701,E731

    # One shared scale per (model, modality), pooled over all of that group's Scans.
    groups: dict[tuple, list[Asset]] = {}
    for a in present:
        if a.kind == "scan":
            groups.setdefault((a.model, a.modality), []).append(a)
    scale, window = {}, {}
    discrete = {a.model: np.rint(load(a).get_fdata()).astype(int) for a in present if a.kind == "tissue_discrete"}
    for key, scans in groups.items():
        pooled = np.concatenate([load(a).get_fdata(dtype=np.float32).ravel() for a in scans])
        scale[key] = (float(np.percentile(pooled, 0.5)), float(np.percentile(pooled, 99.9)))
        # Display window: P1..P99 inside the Brain Mask of the group's clean 1 mm Scan.
        clean = next((a for a in scans if (a.noise_pct or 0) == 0 and (a.inu_pct or 0) == 0
                      and (a.thickness_mm or 1) == 1), scans[0])
        data = load(clean).get_fdata(dtype=np.float32)
        mask = discrete.get(key[0])
        region = data[brain_mask(mask)] if mask is not None and mask.shape == data.shape else data[data > 0]
        window[key] = tuple(float(v) for v in np.percentile(region, [1, 99]))

    records = []
    for a in present:
        img = load(a)
        if a.kind == "scan":
            q, slope, inter = quantize_scan(img.get_fdata(dtype=np.float32), *scale[(a.model, a.modality)])
            cal = window[(a.model, a.modality)]
        elif a.kind == "tissue_fuzzy":
            q = np.clip(np.rint(img.get_fdata() * 255), 0, 255).astype(np.uint8)
            slope, inter, cal = 1 / 255, 0.0, (0.05, 1.0)
        else:
            q = np.rint(img.get_fdata()).astype(np.uint8)
            slope, inter, cal = 1.0, 0.0, (None, None)
        name, size = _write(out, a, q, img.affine, slope, inter, max_bytes)
        records.append({
            "id": a.id, "kind": a.kind, "model": a.model, "modality": a.modality,
            "thicknessMm": a.thickness_mm, "noisePct": a.noise_pct, "inuPct": a.inu_pct, "tissue": a.tissue,
            "url": name, "bytes": size,
            "shape": [int(v) for v in _world_order(img, img.shape[:3])],
            "spacingMm": [round(float(v), 4) for v in _world_order(img, img.header.get_zooms()[:3])],
            "affine": [[round(float(v), 4) + 0.0 for v in row] for row in img.affine],
            "calMin": None if cal[0] is None else round(cal[0], 4),
            "calMax": None if cal[1] is None else round(cal[1], 4),
        })
    (out / "manifest.json").write_text(json.dumps(records, indent=2) + "\n")
    return records
