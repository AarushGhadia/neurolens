"""Image-quality metrics, exactly as pre-registered in docs/preregistration.md.

Every function returns None plus a status word instead of infinity, NaN or a
made-up zero when a value cannot be computed (rule R5).
"""
from __future__ import annotations

import numpy as np

PURITY = 0.9                     # R1: a voxel counts as "pure" tissue at >= 90%
BRAIN_LABELS = (1, 2, 3, 8)      # R2: CSF, gray matter, white matter, glial matter
COMPARABLE_TOLERANCE = 0.05      # R3: white-matter medians within +/-5%


def tissue_region(fuzzy: np.ndarray, threshold: float = PURITY) -> np.ndarray:
    """Voxels where this tissue fills at least `threshold` of the voxel (R1)."""
    return np.asarray(fuzzy) >= threshold


def cnr(scan: np.ndarray, gm_region: np.ndarray, wm_region: np.ndarray) -> tuple[float | None, str]:
    """Gray/white contrast-to-noise ratio: |mean_GM - mean_WM| / sqrt((var_GM + var_WM) / 2).

    Population variance (ddof=0), as R1 states.
    """
    gm, wm = scan[gm_region], scan[wm_region]
    if gm.size == 0 or wm.size == 0:
        return None, "empty_region"
    pooled = np.sqrt((gm.var() + wm.var()) / 2)
    if not np.isfinite(pooled) or pooled == 0:
        return None, "zero_variance"
    return float(abs(gm.mean() - wm.mean()) / pooled), "ok"


def brain_mask(discrete: np.ndarray, labels: tuple[int, ...] = BRAIN_LABELS) -> np.ndarray:
    """The Brain Mask: voxels the Discrete Tissue Map labels CSF, GM, WM or glial matter."""
    return np.isin(discrete, labels)


def nrmse_denominator(baseline: np.ndarray, mask: np.ndarray) -> float:
    """P99 - P1 of the Baseline Scan inside the Brain Mask, computed once (R2)."""
    p1, p99 = np.percentile(baseline[mask], [1, 99])
    return float(p99 - p1)


def nrmse(baseline: np.ndarray, comparison: np.ndarray, mask: np.ndarray,
          denom: float) -> tuple[float | None, str]:
    """Root mean squared difference inside the Brain Mask, divided by the fixed denominator."""
    if not np.isfinite(denom) or denom == 0:
        return None, "zero_variance"
    diff = comparison[mask].astype(np.float64) - baseline[mask].astype(np.float64)
    return float(np.sqrt(np.mean(diff ** 2)) / denom), "ok"


def is_comparable(baseline: np.ndarray, comparison: np.ndarray, wm_region: np.ndarray,
                  tol: float = COMPARABLE_TOLERANCE) -> bool:
    """R3: the two Scans share intensity units if their white-matter medians agree within tol."""
    b, c = np.median(baseline[wm_region]), np.median(comparison[wm_region])
    return bool(abs(c - b) <= tol * abs(b))


def tissue_volume_ml(fuzzy: np.ndarray, voxel_volume_mm3: float) -> float:
    """Tissue Volume: sum of tissue fractions x voxel volume, in mL (1 mL = 1000 mm^3)."""
    return float(np.sum(fuzzy, dtype=np.float64) * voxel_volume_mm3 / 1000.0)


def discrete_volume_ml(discrete: np.ndarray, label: int, voxel_volume_mm3: float) -> float:
    """Discrete estimate: voxel count of one label x voxel volume, in mL."""
    return float(np.count_nonzero(discrete == label) * voxel_volume_mm3 / 1000.0)
