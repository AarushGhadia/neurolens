"""Render the poster's pictures from the processed BrainWeb data (docs/poster/img/).

Every picture is a real BrainWeb slice: axial at world z = 0 mm (the Noise Ladder's slice), on the Baseline
Scan's display window opened 25% at the top (the same window the app's Noise Ladder uses), so frames compare.
Usage: .venv/bin/python scripts/build_poster_images.py
"""
import json
import sys
from pathlib import Path

import nibabel as nib
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
PROC, OUT = ROOT / "data" / "processed", ROOT / "docs" / "poster" / "img"
SIDE = 520  # rendered frame size in pixels (square)


def axial(path: Path, z_mm: float = 0.0) -> np.ndarray:
    img = nib.as_closest_canonical(nib.load(str(path)))  # RAS: array x, y, z
    k = int(round(float((np.linalg.inv(img.affine) @ [0, 0, z_mm, 1])[2])))
    return np.rot90(img.get_fdata(dtype=np.float32)[:, :, k])  # anterior up


def square(a: np.ndarray, side: int, resample=Image.LANCZOS) -> Image.Image:
    h, w = a.shape[:2]
    s = min(h, w)
    y0, x0 = (h - s) // 2, (w - s) // 2
    return Image.fromarray(a[y0:y0 + s, x0:x0 + s]).resize((side, side), resample)


def gray(a: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return (np.clip((a - lo) / (hi - lo), 0, 1) * 255).astype(np.uint8)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    rec = {r["id"]: r for r in json.loads((ROOT / "public" / "data" / "manifest.json").read_text())}
    lo, hi = rec["t1_s01_n00_i00"]["calMin"], rec["t1_s01_n00_i00"]["calMax"]
    hi = hi + 0.25 * (hi - lo)
    ids = ["t1_s01_n00_i00", "t1_s01_n01_i00", "t1_s01_n03_i00", "t1_s01_n05_i00", "t1_s01_n07_i00",
           "t1_s01_n09_i00", "t1_s03_n00_i00", "t1_s05_n00_i00", "t1_s09_n00_i00", "t1_s01_n00_i20"]
    for i in ids:
        square(gray(axial(PROC / f"{i}.nii.gz"), lo, hi), SIDE).save(OUT / f"{i}.png", optimize=True)

    base = gray(axial(PROC / "t1_s01_n00_i00.nii.gz"), lo, hi).astype(np.float32) / 255
    gm, wm = axial(PROC / "tissue_gm.nii.gz"), axial(PROC / "tissue_wm.nii.gz")
    rgb = np.stack([base] * 3, -1)
    for frac, col in ((gm, (240, 136, 62)), (wm, (141, 180, 255))):  # app tissue colours
        a = (np.clip(frac, 0, 1) * 0.55)[..., None]
        rgb = rgb * (1 - a) + a * (np.array(col) / 255)
    square((rgb * 255).astype(np.uint8), SIDE).save(OUT / "tissue_overlay.png", optimize=True)

    lab = np.rint(axial(PROC / "tissue_discrete.nii.gz")).astype(int)
    pal = np.zeros((10, 3), np.uint8)
    pal[1], pal[2], pal[3] = (57, 197, 187), (240, 136, 62), (141, 180, 255)        # CSF, GM, WM
    pal[[4, 5, 6, 7, 8, 9]] = [(92, 92, 98), (70, 70, 76), (120, 120, 126), (190, 190, 196), (200, 120, 200), (60, 60, 66)]
    square(pal[np.clip(lab, 0, 9)], SIDE, Image.NEAREST).save(OUT / "tissue_labels.png", optimize=True)

    # Hero: the Baseline Scan's left half beside the same slice at 9% noise (the split runs down the midline).
    clean, noisy = (gray(axial(PROC / f"{i}.nii.gz"), lo, hi) for i in ("t1_s01_n00_i00", "t1_s01_n09_i00"))
    mid = clean.shape[1] // 2
    square(np.concatenate([clean[:, :mid], noisy[:, mid:]], axis=1), 900).save(OUT / "hero_split.png", optimize=True)

    # Close-ups for the method row: the same cortex patch as the app's Noise Ladder, enlarged without smoothing.
    for i in ("t1_s01_n00_i00", "t1_s01_n09_i00"):
        a = gray(axial(PROC / f"{i}.nii.gz"), lo, hi)
        h, w = a.shape
        patch = a[h // 2 - 70: h // 2 + 10, 18: 82]  # left-hemisphere cortex, 80 × 64 voxels
        Image.fromarray(patch).resize((64 * 6, 80 * 6), Image.NEAREST).save(OUT / f"patch_{i}.png", optimize=True)
    print("\n".join(sorted(p.name for p in OUT.glob("*.png"))))


if __name__ == "__main__":
    main()
