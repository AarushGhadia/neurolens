# NeuroLens

An educational lab for viewing simulated BrainWeb brain MRI and measuring how imaging conditions (noise, slice thickness, intensity non-uniformity) change image quality against known ground truth.

## Language

### Assets and scans

**Asset**:
Any BrainWeb-derived item NeuroLens knows about: either a **Scan** or a **Tissue Map**.
_Avoid_: file, dataset, volume

**Anatomical Model**:
One simulated person's anatomy in BrainWeb, with its own **Tissue Maps**. The **Standard Model** is the one every experiment uses. The 20-subject models (for example Subject 04) are other people, shown only for exploration.
_Avoid_: phantom, subject (alone), brain, patient

**Standard Model**:
BrainWeb's original normal-brain **Anatomical Model**, the only one with **Scans** at every **Imaging Condition**.
_Avoid_: colin, default brain, reference model

**Scan**:
A simulated MRI image of one **Anatomical Model**, identified by its **Simulation Settings**.
_Avoid_: volume, image, acquisition, preset

**Simulation Settings**:
The four BrainWeb parameters that identify a **Scan**: its **Modality** plus the three **Imaging Conditions**. They are simulator inputs, not measured image quality.
_Avoid_: acquisition parameters, scan quality, preset

**Modality**:
The contrast type of a **Scan**: T1-weighted, T2-weighted or proton density (PD). It decides which tissues look bright. It is not an image-quality factor.
_Avoid_: sequence, scan type, weighting (alone)

**Imaging Conditions**:
The three **Simulation Settings** whose effect on image quality NeuroLens tests: noise %, slice thickness and intensity non-uniformity (INU) %.
_Avoid_: quality settings, degradations, artifacts

**Baseline Scan**:
The single, fixed **Scan** of the **Standard Model** with T1, 1 mm slices, 0% noise and 0% INU, which every **Comparison Scan** is judged against. It is never user-selectable.
_Avoid_: reference, reference scan, clean scan, original

**Comparison Scan**:
A **Scan** of the **Standard Model** shown or measured next to the **Baseline Scan**, with the same **Modality** and differing from it in exactly one of the **Imaging Conditions**.
_Avoid_: test scan, degraded scan, preset

### Approximations

**Browser Approximation**:
An image the browser produces by adding noise, blur or INU to a **Scan**. It roughly imitates an **Imaging Condition**, but it is never a BrainWeb simulation, is never presented as one, and its results never appear as findings.
_Avoid_: simulated scan, custom simulation, preset

### Ground truth

**Tissue Map**:
BrainWeb's ground-truth description of which tissue occupies each voxel of one **Anatomical Model**, supplied by BrainWeb and never inferred by NeuroLens. Each model has its own label scheme. For the **Standard Model**, one exists for each slice thickness and never changes with noise or INU.
_Avoid_: reference, reference tissue, mask, segmentation

**Fuzzy Tissue Map**:
A **Tissue Map** for one tissue, giving the fraction (0–1) of each voxel occupied by that tissue.
_Avoid_: probability map, soft mask

**Discrete Tissue Map**:
The single **Tissue Map** that assigns each voxel one tissue label, namely the tissue with the largest fraction there.
_Avoid_: crisp model, label map, hard mask

**Brain Mask**:
The region of the **Standard Model** that its **Discrete Tissue Map** labels as CSF, gray matter, white matter or glial matter. It is fixed by ground truth, so it is the same for every **Scan**.
_Avoid_: reference brain mask, head mask, ROI

### Measurements

**Tissue Volume**:
The physical amount of one tissue in an **Anatomical Model**, in mL, computed from that model's finest **Tissue Maps**. It is a property of the anatomy, so it is identical for every **Scan** of that model.
_Avoid_: volume (alone), brain volume, tissue size
