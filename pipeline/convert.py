"""Convert BrainWeb MINC downloads to NIfTI and check their geometry.

Intensities are always read with MINC's real-value scaling applied
(`get_fdata()`); BrainWeb stores per-slice image-min/image-max, so the raw
stored integers are never meaningful on their own.
"""
from __future__ import annotations

import gzip
import io
import itertools
import tarfile
from dataclasses import replace
from pathlib import Path

import nibabel as nib

import numpy as np

from pipeline.manifest import Asset

STANDARD_START_MM = (-90.0, -126.0, -72.0)   # BrainWeb's Talairach-space grid corner
MAX_LABEL = {"standard": 9}                  # the 20-subject models use labels 0-11
TISSUE_NAME = {"gm": "gry", "wm": "wht", "csf": "csf"}


def load_real(path: Path):
    """Load a MINC (or NIfTI) file; use .get_fdata() for real-valued intensities.

    Some BrainWeb MINC1 files (the 20-subject fuzzy maps) declare a final scalar variable that starts exactly
    at the end of the file, so its few bytes are missing; the image data before it is complete. nibabel's netCDF
    reader refuses such a file, so it is read again from memory with zero bytes standing in for the missing
    scalar. The file is read twice with different stand-in bytes and refused if the image differs, so a file cut
    short inside the image itself is never accepted. The result is validated like any other file.
    """
    try:
        return nib.load(str(path))
    except ValueError:
        raw = gzip.open(path).read() if str(path).endswith(".gz") else Path(path).read_bytes()
        if not raw.startswith(b"CDF"):
            raise
        from nibabel.externals.netcdf import netcdf_file

        def stored_image(fill: bytes) -> np.ndarray:
            return netcdf_file(io.BytesIO(raw + fill * 8), "r", mmap=False).variables["image"].data.copy()

        # The stand-in bytes must not reach the image: read its stored values with two different stand-ins and compare.
        if not np.array_equal(stored_image(b"\0"), stored_image(b"\xff")):
            raise ValueError(f"{Path(path).name}: file is cut short inside its image data")
        holder = nib.FileHolder(fileobj=io.BytesIO(raw + b"\0" * 8))
        img = nib.Minc1Image.from_file_map({"image": holder}, mmap=False)
        data, affine = np.asarray(img.get_fdata(dtype=np.float32)), img.affine
        return nib.Nifti1Image(data, affine)


def min_corner_mm(img) -> np.ndarray:
    """World coordinates of the grid's lowest corner (voxel centres), whatever the axis order."""
    shape = img.shape[:3]
    corners = np.array(list(itertools.product(*[(0, n - 1) for n in shape])), float)
    world = nib.affines.apply_affine(img.affine, corners)
    return world.min(axis=0)


def validate(asset: Asset, img) -> list[str]:
    """Return every problem found; an empty list means the image is usable."""
    problems = []
    if abs(np.linalg.det(img.affine[:3, :3])) < 1e-6:
        problems.append("affine is singular")
        return problems
    data = np.asanyarray(img.dataobj)
    if not np.all(np.isfinite(data)):
        problems.append("data has non-finite values")
    if asset.model == "standard":
        spacing = sorted(float(z) for z in img.header.get_zooms()[:3])
        expected = sorted([1.0, 1.0, float(asset.thickness_mm or 1)])
        if not np.allclose(spacing, expected, atol=1e-3):
            problems.append(f"voxel spacing {spacing} != expected {expected}")
        start = min_corner_mm(img)
        if not np.allclose(start, STANDARD_START_MM, atol=0.5):
            problems.append(f"grid start {start.round(2).tolist()} != {list(STANDARD_START_MM)}")
    return problems


def extract_member(tar_path: Path, tissue: str, out: Path) -> str:
    """Extract the one fuzzy map for `tissue` from a BrainWeb thick-slice tar; return its name."""
    key = f"_{TISSUE_NAME[tissue]}"
    with tarfile.open(tar_path) as t:
        matches = [m for m in t.getmembers() if m.isfile() and key in Path(m.name).name]
        if len(matches) != 1:
            raise ValueError(f"{tar_path.name}: expected one '{key}' member, found {[m.name for m in matches]}")
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(t.extractfile(matches[0]).read())
        return matches[0].name


def _cast(asset: Asset, data: np.ndarray) -> np.ndarray:
    if asset.kind == "tissue_discrete":
        labels = np.rint(data)
        top = MAX_LABEL.get(asset.model, 11)
        if labels.min() < 0 or labels.max() > top:
            raise ValueError(f"{asset.id}: labels outside 0..{top}")
        return labels.astype(np.uint8)
    if asset.kind == "tissue_fuzzy":
        if data.min() < -1e-3 or data.max() > 1 + 1e-3:
            raise ValueError(f"{asset.id}: fractions outside [0, 1] ({data.min()}..{data.max()})")
        return np.clip(data, 0, 1).astype(np.float32)
    return data.astype(np.float32)


def convert_asset(asset: Asset, raw_dir: Path, out_dir: Path) -> Asset:
    """Convert one downloaded Asset to NIfTI in out_dir and record its geometry."""
    raw_dir, out_dir = Path(raw_dir), Path(out_dir)
    src = raw_dir / asset.raw_filename
    member = asset.archive_member
    if asset.raw_filename.endswith(".tar"):
        extracted = raw_dir / "extracted" / f"{asset.id}.mnc.gz"
        member = extract_member(src, asset.tissue, extracted)
        if not member.endswith(".gz"):
            extracted = extracted.rename(extracted.with_suffix(""))  # plain .mnc
        src = extracted

    img = load_real(src)
    data = _cast(asset, img.get_fdata(dtype=np.float32))
    out = nib.Nifti1Image(data, img.affine)
    out.header.set_xyzt_units("mm")
    problems = validate(asset, out)
    if problems:
        raise ValueError(f"{asset.id}: " + "; ".join(problems))
    out_dir.mkdir(parents=True, exist_ok=True)
    nib.save(out, str(out_dir / asset.output_filename))
    return replace(
        asset,
        archive_member=member,
        shape=tuple(int(n) for n in out.shape[:3]),
        voxel_spacing_mm=tuple(round(float(z), 4) for z in out.header.get_zooms()[:3]),
        start_mm=tuple(round(float(v), 3) for v in min_corner_mm(out)),
    )
