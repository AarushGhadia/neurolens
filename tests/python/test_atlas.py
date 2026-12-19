import json

import nibabel as nib
import numpy as np

from pipeline.atlas import cortical_ids, gate_geometry, gate_overlap, run_gates

STD_AFFINE = np.array([[1, 0, 0, -90], [0, 1, 0, -126], [0, 0, 1, -72], [0, 0, 0, 1]], float)


def _img(shape=(4, 5, 6), affine=STD_AFFINE, dtype=np.int16):
    return nib.Nifti1Image(np.zeros(shape, dtype), affine)


def test_gate_geometry_accepts_identical_grid():
    assert gate_geometry(_img(), _img()) is True


def test_gate_geometry_rejects_shifted_affine():
    shifted = STD_AFFINE.copy()
    shifted[0, 3] += 0.5
    assert gate_geometry(_img(affine=shifted), _img()) is False


def test_gate_geometry_rejects_other_shape():
    assert gate_geometry(_img(shape=(4, 5, 7)), _img()) is False


def test_gate_overlap_known():
    # Five cortical atlas voxels; four sit on GM (2) or WM (3), one on CSF (1): 0.8, which fails 0.85.
    atlas = np.zeros((5, 1, 1), np.int16)
    atlas[:, 0, 0] = [7, 7, 9, 9, 9]
    discrete = np.zeros((5, 1, 1), np.int16)
    discrete[:, 0, 0] = [2, 3, 2, 3, 1]
    assert gate_overlap(atlas, {7, 9}, discrete) == 0.8


def test_gate_overlap_ignores_non_cortical_labels():
    atlas = np.array([5, 7, 7], np.int16).reshape(3, 1, 1)
    discrete = np.array([0, 2, 2], np.int16).reshape(3, 1, 1)
    assert gate_overlap(atlas, {7}, discrete) == 1.0


def test_cortical_ids_drop_cerebellum_vermis_thalamus_and_basal_ganglia():
    names = {1: 'Precentral_L', 41: 'Hippocampus_L', 77: 'Caudate_L', 79: 'Putamen_L', 81: 'Pallidum_L',
             95: 'Cerebellum_Crus1_L', 113: 'Vermis_1_2', 121: 'Thal_AV_L', 157: 'N_Acc_L', 159: 'VTA_L'}
    assert cortical_ids(names) == {1, 41}


def test_run_gates_writes_result_with_threshold_and_pending_visual(tmp_path):
    std = _img(shape=(3, 1, 1))
    labels = np.array([7, 7, 0], np.int16).reshape(3, 1, 1)
    discrete = np.array([2, 3, 0], np.int16).reshape(3, 1, 1)
    out = tmp_path / 'atlas_gate.json'
    result = run_gates(nib.Nifti1Image(labels, STD_AFFINE), std, discrete, {7}, out)
    saved = json.loads(out.read_text())
    assert saved == result
    assert result == {'geometry': True, 'overlap': 1.0, 'threshold': 0.85, 'visual': 'pending', 'shipped': False}


def test_run_gates_skips_overlap_when_geometry_fails(tmp_path):
    shifted = STD_AFFINE.copy()
    shifted[1, 3] += 2
    result = run_gates(nib.Nifti1Image(np.zeros((3, 1, 1), np.int16), shifted), _img(shape=(3, 1, 1)),
                       np.zeros((3, 1, 1), np.int16), {7}, tmp_path / 'g.json')
    assert result['geometry'] is False and result['overlap'] is None and result['shipped'] is False


ZYX_AFFINE = np.array([[0, 0, 1, -90], [0, 1, 0, -126], [1, 0, 0, -72], [0, 0, 0, 1]], float)


def test_gate_geometry_accepts_same_grid_stored_in_another_axis_order():
    # BrainWeb conversions store z, y, x; AAL3 stores x, y, z. A transpose is not resampling.
    xyz = nib.Nifti1Image(np.zeros((4, 5, 6), np.int16), STD_AFFINE)
    zyx = nib.Nifti1Image(np.zeros((6, 5, 4), np.int16), ZYX_AFFINE)
    assert gate_geometry(xyz, zyx) is True


def test_run_gates_compares_labels_voxel_for_voxel_across_axis_orders(tmp_path):
    labels = np.zeros((3, 2, 2), np.int16)
    labels[2, 1, 0] = 7                      # one cortical voxel at x=2, y=1, z=0
    discrete_zyx = np.zeros((2, 2, 3), np.int16)
    discrete_zyx[0, 1, 2] = 2                # the same voxel, stored z, y, x: GM
    std = nib.Nifti1Image(discrete_zyx, ZYX_AFFINE)
    result = run_gates(nib.Nifti1Image(labels, STD_AFFINE), std, std, {7}, tmp_path / 'g.json')
    assert result['geometry'] is True and result['overlap'] == 1.0
