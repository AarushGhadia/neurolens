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
import os
from pathlib import Path

import nibabel as nib
import numpy as np

from pipeline.manifest import Asset
from pipeline.metrics import brain_mask

MAX_BYTES = 12_000_000
# Brain region for a subject model's display window: CSF, GM, WM (subjects have no glial label; 8 is vessels).
SUBJECT_BRAIN_LABELS = (1, 2, 3)


def block_average_2x(img):
    """Halve the resolution by averaging each 2x2x2 block. For a Fuzzy Tissue Map this is exact, not interpolation:
    the mean of eight half-size fractions is the tissue fraction of the full-size voxel."""
    data = np.asarray(img.dataobj, dtype=np.float32)
    n = [s - s % 2 for s in data.shape[:3]]
    d = data[: n[0], : n[1], : n[2]]
    out = d.reshape(n[0] // 2, 2, n[1] // 2, 2, n[2] // 2, 2).mean(axis=(1, 3, 5))
    step = np.diag([2.0, 2.0, 2.0, 1.0])
    step[:3, 3] = 0.5  # new voxel i covers old voxels 2i and 2i+1: its centre is at old index 2i + 0.5
    return nib.Nifti1Image(out.astype(np.float32), img.affine @ step)


def crop_to_extent(img, ref):
    """Keep only the whole voxels of `img` whose centres lie inside `ref`'s voxel box (its outer edges, in world
    mm). No interpolation. Used to trim a subject's T1 to the region its Tissue Maps (its anatomy) cover."""
    corners = np.array(list(np.ndindex(2, 2, 2)), float) * (np.array(ref.shape[:3]) - 1)
    ref_world = nib.affines.apply_affine(ref.affine, corners)
    half = np.abs(ref.affine[:3, :3]).sum(axis=1) / 2
    lo, hi = ref_world.min(axis=0) - half - 1e-6, ref_world.max(axis=0) + half + 1e-6
    ijk = np.indices(img.shape[:3]).reshape(3, -1).T
    world = nib.affines.apply_affine(img.affine, ijk)
    keep = np.all((world >= lo) & (world <= hi), axis=1)
    sel = ijk[keep]
    a, b = sel.min(axis=0), sel.max(axis=0) + 1
    data = np.asarray(img.dataobj)[a[0]:b[0], a[1]:b[1], a[2]:b[2]]
    shift = np.eye(4)
    shift[:3, 3] = a
    return nib.Nifti1Image(data, img.affine @ shift)


def labels_on_grid(labels_img, target_img) -> np.ndarray:
    """The label at each target voxel's centre (nearest label voxel; 0 outside). Used only to pick a display window."""
    labels = np.asarray(labels_img.dataobj)
    ijk = np.indices(target_img.shape[:3]).reshape(3, -1)
    world = target_img.affine @ np.vstack([ijk, np.ones(ijk.shape[1])])
    src = np.rint((np.linalg.inv(labels_img.affine) @ world)[:3]).astype(int)
    inside = np.all((src >= 0) & (src < np.array(labels.shape[:3])[:, None]), axis=0)
    out = np.zeros(ijk.shape[1], labels.dtype)
    out[inside] = labels[src[0, inside], src[1, inside], src[2, inside]]
    return out.reshape(target_img.shape[:3])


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
    # Maximum gzip level: these files are downloaded by every visitor (nibabel's default is level 1).
    level, nib.openers.Opener.default_compresslevel = nib.openers.Opener.default_compresslevel, 9
    try:
        nib.save(img, str(tmp))
    except BaseException:
        tmp.unlink(missing_ok=True)
        raise
    finally:
        nib.openers.Opener.default_compresslevel = level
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
    # Nothing already published is touched until every new display copy is written: new copies go in beside the
    # old ones (names carry a content hash), the manifest is swapped in whole, and only then are old copies removed.
    before = {p.name for p in out.glob("*.nii.gz")}
    try:
        records = _export(assets, processed, out, max_bytes)
    except BaseException:
        for p in out.glob("*.nii.gz"):
            if p.name not in before:
                p.unlink()
        raise
    tmp = out / "manifest.json.tmp"
    tmp.write_text(json.dumps(records, indent=2) + "\n")
    os.replace(tmp, out / "manifest.json")
    listed = {r["url"] for r in records}
    for p in out.glob("*.nii.gz"):
        if p.name not in listed:
            p.unlink()
    return records


def _export(assets: list[Asset], processed: Path, out: Path, max_bytes: int) -> list[dict]:
    present = [a for a in assets if (processed / a.output_filename).exists()]
    load = lambda a: nib.load(str(processed / a.output_filename))  # noqa: E701,E731

    # One shared scale per (model, modality), pooled over all of that group's Scans.
    groups: dict[tuple, list[Asset]] = {}
    for a in present:
        if a.kind == "scan":
            groups.setdefault((a.model, a.modality), []).append(a)
    scale, window = {}, {}
    discrete = {a.model: load(a) for a in present if a.kind == "tissue_discrete"}
    for key, scans in groups.items():
        pooled = np.concatenate([load(a).get_fdata(dtype=np.float32).ravel() for a in scans])
        scale[key] = (float(np.percentile(pooled, 0.5)), float(np.percentile(pooled, 99.9)))
        # Display window: P1..P99 inside the Brain Mask of the group's clean 1 mm Scan.
        clean = next((a for a in scans if (a.noise_pct or 0) == 0 and (a.inu_pct or 0) == 0
                      and (a.thickness_mm or 1) == 1), scans[0])
        clean_img = load(clean)
        data = clean_img.get_fdata(dtype=np.float32)
        d_img = discrete.get(key[0])
        if d_img is not None and d_img.shape == data.shape:
            region = data[brain_mask(np.rint(d_img.get_fdata()).astype(int))]
        elif d_img is not None:  # a subject: labels on a 0.5 mm grid, looked up at each Scan voxel
            region = data[np.isin(labels_on_grid(d_img, clean_img), SUBJECT_BRAIN_LABELS)]
        else:
            region = data[data > 0]
        window[key] = tuple(float(v) for v in np.percentile(region, [1, 99]))

    records = []
    for a in present:
        if a.kind == "tissue_discrete" and a.model != "standard":
            continue  # not drawn in the app; the label scheme is shown as text (src/lib/labels.ts)
        img = load(a)
        if a.kind == "tissue_fuzzy" and min(img.header.get_zooms()[:3]) < 0.75:
            img = block_average_2x(img)  # subjects: 0.5 mm maps shipped at 1 mm, exactly averaged
        if a.kind == "scan" and a.model != "standard" and a.model in discrete:
            img = crop_to_extent(img, discrete[a.model])  # subjects: only where the anatomy is defined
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
    return records
