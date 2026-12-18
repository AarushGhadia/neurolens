import struct
import zlib

import nibabel as nib
import numpy as np
import pytest

from pipeline.ladder import axial_crop, write_png

AFF = np.array([[0, 0, 1, -90], [0, 1, 0, -126], [1, 0, 0, -72], [0, 0, 0, 1]], float)  # BrainWeb (z, y, x)


def _png_pixels(path):
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    w, h = struct.unpack(">II", data[16:24])
    idat = b"".join(data[i + 8:i + 8 + struct.unpack(">I", data[i:i + 4])[0]]
                    for i in range(8, len(data)) if data[i + 4:i + 8] == b"IDAT")
    raw = zlib.decompress(idat)
    rows = [raw[r * (w + 1) + 1:(r + 1) * (w + 1)] for r in range(h)]
    return w, h, np.array([list(r) for r in rows], np.uint8)


def test_write_png_roundtrip(tmp_path):
    img = np.arange(12, dtype=np.uint8).reshape(3, 4)
    write_png(tmp_path / "a.png", img)
    w, h, px = _png_pixels(tmp_path / "a.png")
    assert (w, h) == (4, 3) and np.array_equal(px, img)


def test_axial_crop_picks_world_slice_and_orients_anterior_up(tmp_path):
    vol = np.zeros((181, 217, 181), np.float32)  # (z, y, x)
    vol[72, 200, 10] = 500.0   # z = 0 mm, y = +74 mm (anterior), x = -80 mm (left)
    img = nib.Nifti1Image(vol, AFF)
    crop = axial_crop(img, z_mm=0, x_mm=(-90, 90), y_mm=(-126, 90), window=(0, 500))
    assert crop.shape == (217, 181)          # rows = y (anterior at top), cols = x (left at left)
    assert crop[216 - 200, 10] == 255        # anterior row near the top
    assert crop.max() == 255 and crop.min() == 0


def test_axial_crop_window_clips():
    vol = np.full((181, 217, 181), 1000.0, np.float32)
    crop = axial_crop(nib.Nifti1Image(vol, AFF), z_mm=0, x_mm=(-10, 10), y_mm=(-10, 10), window=(0, 500))
    assert crop.shape == (21, 21) and (crop == 255).all()


def test_axial_crop_rejects_slice_outside_grid():
    with pytest.raises(ValueError):
        axial_crop(nib.Nifti1Image(np.zeros((181, 217, 181), np.float32), AFF), z_mm=500, x_mm=(-10, 10), y_mm=(-10, 10), window=(0, 1))


def test_export_ladder_one_png_per_noise_scan(tmp_path):
    from pipeline.ladder import LADDER_PATCH, export_ladder
    from pipeline.manifest import load_manifest
    src = tmp_path / "processed"; src.mkdir()
    for sid in ("t1_s01_n00_i00", "t1_s01_n09_i00", "t1_s01_n03_i00", "t1_s03_n00_i00", "t2_s01_n00_i00"):
        shape = (60, 217, 181) if "s03" in sid else (181, 217, 181)
        aff = AFF.copy()
        if "s03" in sid:
            aff[2, 0] = 3
        nib.save(nib.Nifti1Image(np.random.default_rng(0).uniform(0, 900, shape).astype(np.float32), aff), str(src / f"{sid}.nii.gz"))
    out = tmp_path / "web"
    recs = export_ladder(load_manifest(), src, out, window=(0, 900))
    assert [r["noisePct"] for r in recs] == [0, 3, 9]                 # T1, 1 mm, no INU only; sorted
    for r in recs:
        w, h, _ = _png_pixels(out / r["url"])
        assert (w, h) == (LADDER_PATCH["x"][1] - LADDER_PATCH["x"][0] + 1, LADDER_PATCH["y"][1] - LADDER_PATCH["y"][0] + 1)
        assert r["url"].startswith("ladder/") and r["url"].endswith(".png")
