"""R7: the region-atlas alignment gate (P2, FR-207). The atlas ships only if all three gates pass.

Gate 1 (geometry): the atlas grid and affine equal the Standard Model's 1 mm grid; nothing is resampled.
Gate 2 (overlap): at least 85% of cortical atlas voxels fall in Standard Model GM or WM (Discrete labels 2, 3).
Gate 3 (visual): three saved orthogonal overlays show no visible offset (judged by eye, recorded in the JSON).
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import nibabel as nib
import numpy as np

THRESHOLD = 0.85
GM_WM = (2, 3)
# AAL3 labels that are not cortex: cerebellum, vermis, thalamic nuclei, basal ganglia and brainstem nuclei.
NON_CORTICAL = re.compile(r"^(Cerebellum|Vermis|Thal|Caudate|Putamen|Pallidum|N_Acc|VTA|SN_|Red_N|LC_|Raphe)")


def canonical(img):
    """The same voxels in RAS+ axis order. Only transposes and flips: no interpolation, so no resampling."""
    return nib.as_closest_canonical(img)


def gate_geometry(atlas_img, standard_img, tol: float = 1e-4) -> bool:
    """Same voxel grid as the Standard Model: equal shape and affine (within `tol`) once both are in the same
    axis order. BrainWeb conversions store z, y, x and AAL3 stores x, y, z; reordering axes is lossless."""
    a, s = canonical(atlas_img), canonical(standard_img)
    if tuple(a.shape[:3]) != tuple(s.shape[:3]):
        return False
    return bool(np.allclose(a.affine, s.affine, atol=tol, rtol=0))


def gate_overlap(atlas_labels: np.ndarray, cortical: set[int], discrete: np.ndarray) -> float:
    """Fraction of cortical atlas voxels whose Discrete Tissue Map label is GM or WM."""
    cortex = np.isin(atlas_labels, sorted(cortical))
    n = int(cortex.sum())
    if n == 0:
        return 0.0
    return float(np.isin(discrete[cortex], GM_WM).sum() / n)


def cortical_ids(names: dict[int, str]) -> set[int]:
    """AAL3 label ids that are cortical (names from the AAL3 label file)."""
    return {i for i, name in names.items() if i != 0 and not NON_CORTICAL.match(name)}


def read_label_file(path: Path) -> dict[int, str]:
    """AAL3 label text file: one 'id name [colour]' per line."""
    names = {}
    for line in Path(path).read_text().splitlines():
        parts = line.split()
        if len(parts) >= 2 and parts[0].isdigit():
            names[int(parts[0])] = parts[1]
    return names


def run_gates(atlas_img, standard_img, discrete, cortical: set[int], out: Path) -> dict:
    """Run gates 1 and 2 and write results/atlas_gate.json; gate 3 starts 'pending' and shipping waits for it.
    `discrete` is the Discrete Tissue Map as an image (put in the same axis order as the atlas) or an array
    already in the atlas's array order."""
    geometry = gate_geometry(atlas_img, standard_img)
    overlap = None
    if geometry:
        labels = np.rint(np.asarray(canonical(atlas_img).dataobj)).astype(np.int32)
        d = np.asarray(canonical(discrete).dataobj) if hasattr(discrete, "affine") else np.asarray(discrete)
        overlap = round(gate_overlap(labels, cortical, np.rint(d).astype(np.int32)), 6)
    result = {"geometry": geometry, "overlap": overlap, "threshold": THRESHOLD, "visual": "pending", "shipped": False}
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    Path(out).write_text(json.dumps(result, indent=2) + "\n")
    return result


def record_visual(out: Path, verdict: str, note: str) -> dict:
    """Record gate 3 after looking at the three overlays, and decide shipping from all three gates."""
    assert verdict in ("pass", "fail")
    result = json.loads(Path(out).read_text())
    result["visual"] = verdict
    result["visual_note"] = note
    result["shipped"] = bool(result["geometry"] and result["overlap"] is not None
                             and result["overlap"] >= THRESHOLD and verdict == "pass")
    Path(out).write_text(json.dumps(result, indent=2) + "\n")
    return result
