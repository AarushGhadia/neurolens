import numpy as np
import pytest

from pipeline.metrics import (
    brain_mask, cnr, discrete_volume_ml, is_comparable, nrmse,
    nrmse_denominator, tissue_region, tissue_volume_ml,
)


def _regions(gm_vals, wm_vals):
    scan = np.array(gm_vals + wm_vals, dtype=float)
    gm = np.zeros(scan.shape, bool); gm[: len(gm_vals)] = True
    wm = ~gm
    return scan, gm, wm


def test_tissue_region_threshold_inclusive():
    assert tissue_region(np.array([0.89, 0.9, 1.0])).tolist() == [False, True, True]


def test_cnr_known():
    scan, gm, wm = _regions([10, 12], [20, 22])
    assert cnr(scan, gm, wm) == (pytest.approx(10.0), "ok")


def test_cnr_zero_variance():  # AC-12
    scan, gm, wm = _regions([5, 5], [5, 5])
    assert cnr(scan, gm, wm) == (None, "zero_variance")


def test_cnr_empty_region():
    scan = np.array([1.0, 2.0])
    assert cnr(scan, np.zeros(2, bool), np.ones(2, bool)) == (None, "empty_region")


def test_brain_mask_labels():
    d = np.arange(10)
    assert brain_mask(d).tolist() == [False, True, True, True, False, False, False, False, True, False]


def test_nrmse_self_is_zero():  # AC-07
    x = np.linspace(0, 100, 101)
    m = np.ones_like(x, bool)
    v, status = nrmse(x, x, m, nrmse_denominator(x, m))
    assert v == pytest.approx(0, abs=1e-9) and status == "ok"


def test_nrmse_known():
    x = np.linspace(0, 100, 101)
    m = np.ones_like(x, bool)
    d = nrmse_denominator(x, m)
    assert d == pytest.approx(98.0)  # P99 - P1 of 0..100
    v, _ = nrmse(x, x + 5, m, d)
    assert v == pytest.approx(5 / 98.0)


def test_nrmse_zero_denominator():
    x = np.ones(10)
    assert nrmse(x, x, np.ones(10, bool), 0.0) == (None, "zero_variance")


def test_comparable_within_5pct():
    _, gm, wm = _regions([0], [100, 100])
    base = np.array([0, 100, 100.0]); comp = np.array([0, 104.9, 104.9])
    assert is_comparable(base, comp, wm) is True


def test_incomparable_beyond_5pct():
    _, gm, wm = _regions([0], [100, 100])
    base = np.array([0, 100, 100.0]); comp = np.array([0, 105.1, 105.1])
    assert is_comparable(base, comp, wm) is False


def test_volume_eight_voxels():  # AC-06
    assert tissue_volume_ml(np.ones((2, 2, 2)), 1.0) == pytest.approx(0.008)


def test_discrete_volume():
    d = np.array([[2, 2], [3, 0]])
    assert discrete_volume_ml(d, 2, 1000.0) == pytest.approx(2.0)
