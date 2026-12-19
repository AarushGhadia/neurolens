import io
import tarfile
from dataclasses import replace

import nibabel as nib
import numpy as np
import pytest

from pipeline.convert import convert_asset, extract_member, validate
from pipeline.manifest import get_asset, load_manifest

STD_AFFINE = np.array([[1, 0, 0, -90], [0, 1, 0, -126], [0, 0, 1, -72], [0, 0, 0, 1]], float)


def _asset(aid, **kw):
    return replace(get_asset(load_manifest(), aid), **kw)


def _write(path, data, affine=STD_AFFINE):
    nib.save(nib.Nifti1Image(np.asarray(data), affine), str(path))
    return path


def test_discrete_stays_integer(tmp_path):
    data = (np.arange(4 * 4 * 4) % 10).reshape(4, 4, 4).astype(np.float32)
    _write(tmp_path / "d.nii.gz", data)
    a = convert_asset(_asset("tissue_discrete", raw_filename="d.nii.gz"), tmp_path, tmp_path / "out")
    out = nib.load(str(tmp_path / "out" / a.output_filename))
    assert out.get_data_dtype() == np.uint8
    assert set(np.unique(np.asanyarray(out.dataobj))) == set(range(10))


def test_fuzzy_clipped_to_unit(tmp_path):
    data = np.full((4, 4, 4), 1.0005, np.float32); data[0] = -0.0005
    _write(tmp_path / "g.nii.gz", data)
    a = convert_asset(_asset("tissue_gm", raw_filename="g.nii.gz"), tmp_path, tmp_path / "out")
    out = nib.load(str(tmp_path / "out" / a.output_filename)).get_fdata()
    assert out.min() == 0.0 and out.max() == 1.0


def test_fuzzy_out_of_range_rejected(tmp_path):
    _write(tmp_path / "g.nii.gz", np.full((4, 4, 4), 255.0, np.float32))
    with pytest.raises(ValueError):
        convert_asset(_asset("tissue_gm", raw_filename="g.nii.gz"), tmp_path, tmp_path / "out")


def test_validate_flags_singular_affine():
    singular = np.array([[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], float)  # det = 0
    img = nib.Nifti1Image(np.zeros((4, 4, 4), np.float32), singular)
    assert any("affine" in p for p in validate(_asset("t1_s01_n00_i00"), img))


def test_validate_flags_wrong_start():
    aff = STD_AFFINE.copy(); aff[0, 3] = -80
    img = nib.Nifti1Image(np.zeros((4, 4, 4), np.float32), aff)
    assert any("start" in p for p in validate(_asset("t1_s01_n00_i00"), img))


def test_validate_accepts_thick_spacing():
    aff = STD_AFFINE.copy(); aff[2, 2] = 3
    img = nib.Nifti1Image(np.zeros((4, 4, 4), np.float32), aff)
    assert validate(_asset("t1_s03_n00_i00"), img) == []


def test_validate_flags_wrong_spacing():
    img = nib.Nifti1Image(np.zeros((4, 4, 4), np.float32), STD_AFFINE)
    assert any("spacing" in p for p in validate(_asset("t1_s03_n00_i00"), img))


def test_validate_axis_order_independent():
    # z,y,x order with a flipped axis still has its minimum corner at (-90,-126,-72)
    aff = np.array([[0, 0, 1, -90], [0, 1, 0, -126], [-1, 0, 0, -72 + 3], [0, 0, 0, 1]], float)
    img = nib.Nifti1Image(np.zeros((4, 4, 4), np.float32), aff)
    assert validate(_asset("t1_s01_n00_i00"), img) == []


def test_validate_flags_nonfinite():
    data = np.zeros((4, 4, 4), np.float32); data[0, 0, 0] = np.nan
    img = nib.Nifti1Image(data, STD_AFFINE)
    assert any("finite" in p for p in validate(_asset("t1_s01_n00_i00"), img))


def test_extract_member(tmp_path):
    tar_path = tmp_path / "phantom_3.0mm_normal.tar"
    with tarfile.open(tar_path, "w") as t:
        for name in ("phantom_3.0mm_normal_gry.mnc.gz", "phantom_3.0mm_normal_wht.mnc.gz"):
            info = tarfile.TarInfo(name); payload = name.encode(); info.size = len(payload)
            t.addfile(info, io.BytesIO(payload))
    member = extract_member(tar_path, "wm", tmp_path / "x.mnc.gz")
    assert member == "phantom_3.0mm_normal_wht.mnc.gz"
    assert (tmp_path / "x.mnc.gz").read_bytes() == member.encode()


def test_load_real_reads_minc1_whose_trailing_scalar_lies_past_end_of_file(tmp_path):
    # BrainWeb's 20-subject fuzzy maps declare a 4-byte scalar ('rootvariable') starting exactly at end of file.
    # The image data is complete; nibabel's netCDF reader rejects the missing scalar. Reproduce with a fixture.
    import gzip
    from pathlib import Path as P
    import nibabel.tests as nt
    src = P(nt.__file__).parent / "data" / "minc1_1_scale.mnc"
    whole = src.read_bytes()
    cut = tmp_path / "cut.mnc.gz"
    cut.write_bytes(gzip.compress(whole[:-4]))
    with pytest.raises(ValueError):
        nib.load(str(cut))
    from pipeline.convert import load_real
    img = load_real(cut)
    ref = nib.load(str(src))
    assert np.allclose(img.get_fdata(), ref.get_fdata(), rtol=1e-6, atol=1e-6)  # float32 fallback
    assert np.allclose(img.affine, ref.affine)




def _minc1_with_image_last() -> bytes:
    """nibabel's MINC1 fixture with its image data moved to the end of the file (offsets in the header rewritten)."""
    import struct
    import nibabel.tests as nt
    from pathlib import Path as P
    raw = (P(nt.__file__).parent / "data" / "minc1_1_scale.mnc").read_bytes()
    img_at, img_end = 2796, 6796   # the image's 4000 bytes, then eight small variables to the end of the file
    small = [6796, 6804, 6812, 6816, 6820, 6824, 6828, 6832]
    head, tail = bytearray(raw[:img_at]), raw[img_end:]
    where = {o: head.index(struct.pack(">i", o)) for o in small + [img_at]}
    assert all(head.count(struct.pack(">i", o)) == 1 for o in where)
    for o, i in where.items():
        head[i:i + 4] = struct.pack(">i", img_at + len(tail) if o == img_at else o - (img_end - img_at))
    return bytes(head) + tail + raw[img_at:img_end]


def test_load_real_refuses_minc1_cut_inside_its_image_data(tmp_path):
    # The padding fallback is only honest when the missing bytes lie past the image. A file cut short inside the
    # image itself must be refused, not read with stand-in bytes in place of real voxels.
    import gzip
    import nibabel.tests as nt
    from pathlib import Path as P
    from pipeline.convert import load_real
    whole = _minc1_with_image_last()
    moved = nib.Minc1Image.from_file_map({"image": nib.FileHolder(fileobj=io.BytesIO(whole))}, mmap=False)
    assert np.array_equal(moved.get_fdata(), nib.load(str(P(nt.__file__).parent / "data" / "minc1_1_scale.mnc")).get_fdata())
    cut = tmp_path / "cut_in_image.mnc.gz"
    cut.write_bytes(gzip.compress(whole[:-4]))   # the last 4 bytes of image data are missing
    with pytest.raises(ValueError, match="image"):
        load_real(cut)
