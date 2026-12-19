"""R7 gate for the AAL3 atlas against the Standard Model (P2, FR-207).

Runs gates 1 (geometry) and 2 (overlap), writes results/atlas_gate.json with visual "pending", and saves three
orthogonal overlays for gate 3 to results/figures/atlas_check_{axial,coronal,sagittal}.png. After looking at them:

    python scripts/verify_atlas.py --visual pass --note "No visible offset in any plane."

Expects data/raw/aal3/extracted/AAL3/AAL3v1_1mm.nii.gz and .nii.txt (the manual download is described in the README) and
data/processed/{t1_s01_n00_i00,tissue_discrete}.nii.gz from scripts/convert_minc.py.
"""
import argparse
import sys
from pathlib import Path

import nibabel as nib
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from pipeline.atlas import canonical, cortical_ids, read_label_file, record_visual, run_gates  # noqa: E402

AAL = ROOT / "data/raw/aal3/extracted/AAL3"
OUT = ROOT / "results/atlas_gate.json"
FIG = ROOT / "results/figures"


def overlays(t1, atlas, cortical: set[int]) -> list[Path]:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from scipy import ndimage

    img = np.asarray(canonical(t1).dataobj, dtype=float)
    lab = np.rint(np.asarray(canonical(atlas).dataobj)).astype(int)
    cortex = np.isin(lab, sorted(cortical))
    edge = cortex & ~ndimage.binary_erosion(cortex)
    lo, hi = np.percentile(img[img > 0], [1, 99])
    centre = [s // 2 for s in img.shape]
    views = {"axial": (2, "z"), "coronal": (1, "y"), "sagittal": (0, "x")}
    paths = []
    FIG.mkdir(parents=True, exist_ok=True)
    for name, (axis, letter) in views.items():
        sl = [slice(None)] * 3
        sl[axis] = centre[axis]
        base = np.rot90(img[tuple(sl)])
        line = np.rot90(edge[tuple(sl)])
        mm = canonical(t1).affine[axis, 3] + centre[axis]
        fig, ax = plt.subplots(figsize=(6, 6), dpi=120)
        ax.imshow(base, cmap="gray", vmin=lo, vmax=hi, interpolation="nearest")
        ax.imshow(np.ma.masked_where(~line, line), cmap="autumn", interpolation="nearest", alpha=0.9)
        ax.set_title(f"AAL3 cortical outline on the Standard Model T1, {name} {letter} = {mm:.0f} mm", fontsize=9)
        ax.axis("off")
        p = FIG / f"atlas_check_{name}.png"
        fig.savefig(p, bbox_inches="tight", facecolor="black")
        plt.close(fig)
        paths.append(p)
    return paths


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--visual", choices=["pass", "fail"])
    ap.add_argument("--note", default="")
    args = ap.parse_args()
    if args.visual:
        print(record_visual(OUT, args.visual, args.note))
        return
    atlas = nib.load(AAL / "AAL3v1_1mm.nii.gz")
    t1 = nib.load(ROOT / "data/processed/t1_s01_n00_i00.nii.gz")
    discrete = nib.load(ROOT / "data/processed/tissue_discrete.nii.gz")
    cortical = cortical_ids(read_label_file(AAL / "AAL3v1_1mm.nii.txt"))
    result = run_gates(atlas, t1, discrete, cortical, OUT)
    print(f"{len(cortical)} cortical labels")
    print(result)
    if result["geometry"]:
        for p in overlays(t1, atlas, cortical):
            print("wrote", p.relative_to(ROOT))


if __name__ == "__main__":
    main()
