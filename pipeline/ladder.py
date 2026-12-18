"""Noise Ladder crops: the same axial patch of every noise-level Scan, as small grey PNGs.

Pre-rendering them here keeps the Quality Lab fast: the browser fetches six
small pictures instead of decoding six whole volumes.
"""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

import nibabel as nib
import numpy as np


def write_png(path: Path, img: np.ndarray) -> None:
    """Write an 8-bit greyscale PNG with no dependencies beyond zlib."""
    img = np.ascontiguousarray(img, np.uint8)
    h, w = img.shape
    raw = b"".join(b"\x00" + img[r].tobytes() for r in range(h))

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0))
                           + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def axial_crop(img, z_mm: float, x_mm: tuple[float, float], y_mm: tuple[float, float],
               window: tuple[float, float]) -> np.ndarray:
    """An axial patch in world mm, as uint8 rows (anterior at the top) by columns (left at the left).

    Uses the voxel nearest each world point, so it works whatever order the array is stored in.
    """
    inv = np.linalg.inv(img.affine)
    xs = np.arange(x_mm[0], x_mm[1] + 0.5)
    ys = np.arange(y_mm[1], y_mm[0] - 0.5, -1)  # anterior first
    X, Y = np.meshgrid(xs, ys)
    world = np.stack([X, Y, np.full_like(X, z_mm), np.ones_like(X)], axis=-1)
    vox = np.rint(world @ inv.T)[..., :3].astype(int)
    shape = np.array(img.shape[:3])
    if (vox < 0).any() or (vox >= shape).any():
        raise ValueError(f"crop at z={z_mm} mm falls outside the grid")
    values = img.get_fdata(dtype=np.float32)[vox[..., 0], vox[..., 1], vox[..., 2]].astype(np.float64)
    lo, hi = window
    return np.clip(np.rint((values - lo) / (hi - lo) * 255), 0, 255).astype(np.uint8)


# A left-hemisphere patch at z = 0 mm with folded cortex beside white matter.
LADDER_PATCH = {"z": 0.0, "x": (-74, -10), "y": (-50, 14)}


def export_ladder(assets, processed_dir: Path, out_dir: Path, window: tuple[float, float]) -> list[dict]:
    """One PNG per noise-level T1 Scan (1 mm, no INU), all with the same window; returns their records."""
    import hashlib

    processed, out = Path(processed_dir), Path(out_dir)
    (out / "ladder").mkdir(parents=True, exist_ok=True)
    for old in (out / "ladder").glob("*.png"):
        old.unlink()
    series = sorted((a for a in assets if a.kind == "scan" and a.model == "standard" and a.modality == "T1"
                     and a.thickness_mm == 1 and a.inu_pct == 0 and (processed / a.output_filename).exists()),
                    key=lambda a: a.noise_pct)
    records = []
    for a in series:
        crop = axial_crop(nib.load(str(processed / a.output_filename)), LADDER_PATCH["z"],
                          LADDER_PATCH["x"], LADDER_PATCH["y"], window)
        tmp = out / "ladder" / f"{a.id}.tmp.png"
        write_png(tmp, crop)
        name = f"ladder/{a.id}.{hashlib.sha256(tmp.read_bytes()).hexdigest()[:8]}.png"
        tmp.rename(out / name)
        records.append({"id": a.id, "noisePct": a.noise_pct, "url": name, "width": crop.shape[1], "height": crop.shape[0]})
    return records
