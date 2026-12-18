# NeuroLens

An educational lab for viewing simulated BrainWeb brain MRI and measuring how imaging conditions (noise, slice thickness, intensity non-uniformity) change image quality against known ground truth.

## Language

### Assets and scans

**Asset**:
Any BrainWeb-derived item NeuroLens knows about: either a **Scan** or a **Tissue Map**.
_Avoid_: file, dataset, volume

**Scan**:
A simulated MRI image of the BrainWeb normal-brain model, identified by its **Simulation Settings**.
_Avoid_: volume, image, acquisition, preset

**Simulation Settings**:
The four BrainWeb parameters that identify a **Scan**: modality (T1/T2/PD), slice thickness, noise % and INU %. They are simulator inputs, not measured image quality.
_Avoid_: acquisition parameters, scan quality, preset

**Baseline Scan**:
The single, fixed **Scan** with T1, 1 mm slices, 0% noise and 0% INU, which every **Comparison Scan** is judged against. It is never user-selectable.
_Avoid_: reference, reference scan, clean scan, original

**Comparison Scan**:
A **Scan** shown or measured next to the **Baseline Scan**, differing from it in exactly one of the **Simulation Settings**.
_Avoid_: test scan, degraded scan, preset

### Ground truth

**Tissue Map**:
BrainWeb's ground-truth description of which tissue occupies each voxel of the anatomical model, supplied by BrainWeb and never inferred by NeuroLens. One exists for each slice thickness; for a given thickness it never changes with noise or INU.
_Avoid_: reference, reference tissue, mask, segmentation

**Fuzzy Tissue Map**:
A **Tissue Map** for one tissue, giving the fraction (0–1) of each voxel occupied by that tissue.
_Avoid_: probability map, soft mask

**Discrete Tissue Map**:
The single **Tissue Map** that assigns each voxel one tissue label, namely the tissue with the largest fraction there.
_Avoid_: crisp model, label map, hard mask

**Brain Mask**:
The region of the brain model that the **Discrete Tissue Map** labels as CSF, gray matter, white matter or glial matter. It is fixed by ground truth, so it is the same for every **Scan**.
_Avoid_: reference brain mask, head mask, ROI

### Measurements

**Tissue Volume**:
The physical amount of one tissue in the brain model, in mL, computed from the 1 mm **Tissue Maps**. It is a property of the anatomy, so it is identical for every **Scan**.
_Avoid_: volume (alone), brain volume, tissue size
