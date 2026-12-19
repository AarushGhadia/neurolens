"""R7: the region-atlas alignment gate (P2, FR-207). The atlas ships only if all three gates pass.

Gate 1 (geometry): the atlas grid and affine equal the Standard Model's 1 mm grid; nothing is resampled.
Gate 2 (overlap): at least 85% of cortical atlas voxels fall in Standard Model GM or WM (Discrete labels 2, 3).
Gate 3 (visual): three saved orthogonal overlays show no visible offset (judged by eye, recorded in the JSON).
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import numpy as np

THRESHOLD = 0.85
GM_WM = (2, 3)
# AAL3 labels that are not cortex: cerebellum, vermis, thalamic nuclei, basal ganglia and brainstem nuclei.
NON_CORTICAL = re.compile(r"^(Cerebellum|Vermis|Thal|Caudate|Putamen|Pallidum|N_Acc|VTA|SN_|Red_N|LC_|Raphe)")


def gate_geometry(atlas_img, standard_img, tol: float = 1e-4) -> bool:
    """Same shape and the same affine (within `tol`) as the Standard Model grid."""
    if tuple(atlas_img.shape[:3]) != tuple(standard_img.shape[:3]):
        return False
    return bool(np.allclose(atlas_img.affine, standard_img.affine, atol=tol, rtol=0))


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


def run_gates(atlas_img, standard_img, discrete: np.ndarray, cortical: set[int], out: Path) -> dict:
    """Run gates 1 and 2 and write results/atlas_gate.json; gate 3 starts 'pending' and shipping waits for it."""
    geometry = gate_geometry(atlas_img, standard_img)
    overlap = None
    if geometry:
        labels = np.rint(np.asarray(atlas_img.dataobj)).astype(np.int32)
        overlap = round(gate_overlap(labels, cortical, np.asarray(discrete)), 6)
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
