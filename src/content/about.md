## What NeuroLens is

NeuroLens is a lab for looking at brain MRI and measuring how scan settings change image quality. Every image comes from BrainWeb, a simulator built at the McConnell Brain Imaging Centre at McGill University. It makes realistic MRI of a digital model of one normal adult brain. Because the simulator knows exactly which tissue is at every point, it gives a ground truth that real scans never have. That ground truth is what lets NeuroLens measure quality instead of guessing at it.

## Voxels and the three planes

A **voxel** is a 3D pixel: a small box of the head with one brightness value. A pixel is flat and has only width and height. A voxel also has depth. The Standard Model's 1 mm grid has 181 × 217 × 181 voxels, each a 1 mm cube, which comes to about seven million values for one Scan.

A viewer cuts that block of voxels three ways:

- **Axial**: a horizontal slice, as if looking down from above the head.
- **Coronal**: a vertical slice seen from the front.
- **Sagittal**: a vertical slice seen from the side.

The crosshair marks one point in the head. Moving it in one plane moves it in the other two, because all three slices pass through the same point. Positions are given in millimetres, with x running left to right, y back to front and z bottom to top.

## T1, T2 and PD: what differs?

MRI measures signals from hydrogen in the body's water and fat. The scanner's timing settings decide which tissue property controls the brightness, and that is the "weighting".

- **T1-weighted**: white matter is bright, gray matter is gray and fluid is dark. It shows anatomy clearly, so every measurement in NeuroLens uses T1.
- **T2-weighted**: fluid is bright and white matter is darker than gray matter, so the contrast is roughly reversed. It is useful for seeing fluid and swelling.
- **PD (proton density)**: brightness follows how much hydrogen a tissue holds. The contrast between tissues is lower.

## Gray matter, white matter and fluid

- **Gray matter** holds the bodies of nerve cells. It forms the folded outer cortex and deep clusters such as the thalamus, and it is where most processing happens.
- **White matter** is made of long nerve fibres wrapped in fatty myelin. It carries signals between brain regions. The myelin is why it looks bright on T1.
- **Cerebrospinal fluid (CSF)** is a clear fluid that cushions the brain and fills the ventricles, the cavities in its centre.

BrainWeb supplies a **Fuzzy Tissue Map** for each tissue. Each one gives, for every voxel, the fraction of that voxel filled by the tissue, from 0 to 1. A voxel on the border between gray and white matter might be 0.6 gray and 0.4 white.

## Noise, slice thickness and non-uniformity

- **Noise** is random variation in brightness that changes from voxel to voxel. It makes the same tissue look speckled. In BrainWeb the noise level is set as a percentage of the white-matter signal.
- **Slice thickness** is how deep each slice is. A thicker slice averages together everything inside it, so thin structures blur and borders between tissues smear. This is called **partial-volume averaging**.
- **Intensity non-uniformity (INU)** is a slow change in brightness across the head, caused by how the scanner's receiver coils pick up signal. The same tissue ends up brighter on one side than the other.

Each experiment changes exactly one of these and keeps everything else the same. That way, any change in quality can be traced to that one setting.

## How quality is measured

Both measures use the BrainWeb ground truth. The rules were committed to the repository before any real data was analysed.

**Contrast-to-noise ratio (CNR)** asks how easily gray and white matter can be told apart. It only uses voxels that are at least 90% one tissue, so blurred border voxels don't cloud the answer.

```
CNR = |mean_GM − mean_WM| / sqrt((var_GM + var_WM) / 2)
```

Here the means are the average brightness of each tissue and the variances measure how spread out each tissue's brightness is. A large gap with little spread gives a high CNR. Noise adds spread, so it lowers CNR.

**Normalised root-mean-square error (NRMSE)** asks how far a Comparison Scan is from the clean Baseline Scan, voxel by voxel, inside the Brain Mask (CSF, gray matter, white matter and glial matter).

```
NRMSE = RMSE / (P99 − P1)
```

RMSE is the typical size of the brightness difference. Dividing by the Baseline's 1st-to-99th percentile brightness range turns it into a fraction of the image's range, and 0 means identical. NRMSE is not used for thicker slices, because comparing them with the 1 mm Baseline would mean resampling one image onto the other's grid, and that would add error of its own.

## Questions to be able to answer

**How is a voxel different from a pixel?** A pixel is a flat square with width and height. A voxel is a 3D box with width, height and depth. Its brightness is an average over everything inside that box.

**How do T1 and T2 images differ in contrast?** On T1, white matter is bright and fluid is dark. On T2 it is roughly the reverse: fluid is bright and white matter is darker than gray matter.

**Why are thickness and noise tested separately?** If both changed at once, there would be no way to tell which one caused a drop in quality. Changing one setting at a time makes the cause clear.

**Why must Scans and Tissue Maps line up exactly?** CNR averages the brightness of "gray matter voxels". If the map is shifted even a few millimetres, some of those voxels are actually white matter or fluid, and the number becomes wrong without any visible sign. That is why NeuroLens refuses to draw a map whose grid doesn't match the Scan.

**Why can CNR change while tissue volumes stay the same?** Tissue volumes come from BrainWeb's anatomical model, the ground truth of where each tissue is. Noise changes only the simulated image, not the anatomy. A noisier picture of the same brain has the same amount of gray matter in it.

**Why say nothing about Alzheimer's patients?** Every image here comes from one simulated normal brain. There is no patient, no disease and no change over time in this data, so it cannot show anything about how Alzheimer's affects a real brain.

## Why image quality matters for Alzheimer's research

Alzheimer's disease research often uses MRI to track how brain structures change over time, for example how much the hippocampus or the cortex shrinks across repeated scans. Those measurements are usually made by software that sorts every voxel into gray matter, white matter or fluid. When noise, thick slices or uneven brightness blur the line between tissues, that sorting gets harder, and small real changes can be hidden by changes that come from the scan itself.

NeuroLens studies only that first step: how scan settings affect how clearly tissues can be separated, in a simulated normal brain where the answer is known. It doesn't use Alzheimer's data, and its results are not evidence about the disease or about any person.

## Brain regions: an atlas that did not pass

NeuroLens tried to add brain-region names (for example, which part of the cortex the crosshair is in) from the AAL3 atlas, which was drawn on the same individual's brain as BrainWeb's Standard Model. A rule written in advance said the atlas could be shown only if it passed three checks: the same voxel grid, at least {{atlas_threshold}} of its cortical voxels landing on Standard Model gray or white matter, and no visible offset when its outline is drawn on the Scan.

It passed the grid check and the visual check, but only {{atlas_overlap}} of its cortical voxels landed on gray or white matter. AAL3's regions are solid parcels that also take in the fluid between the folds of the cortex, so they spill past BrainWeb's tissue boundaries. The result is recorded as **attempted, alignment insufficient**, and no region names are shown. The three check images are in `results/figures/` in the source repository.

AAL3: N. Tzourio-Mazoyer et al., *NeuroImage* 15:273–289, 2002; E.T. Rolls et al., *NeuroImage* 122:1–5, 2015; E.T. Rolls et al., *NeuroImage* 206:116189, 2020.

## Method and reproduction

1. Download the BrainWeb Scans and Tissue Maps with `scripts/download_brainweb.py`. It sends one request at a time, 5 seconds apart, and asks for no personal details.
2. Convert MINC to NIfTI with `scripts/convert_minc.py`, then check every grid with `scripts/validate_data.py`.
3. Run the pre-registered analysis with `scripts/analyze_quality.py`. It refuses to run unless the rules file is committed and unchanged.
4. Write the web display copies and the Noise Ladder with `scripts/export_web.py`.

```
python3.13 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/download_brainweb.py --priority P0,P1
.venv/bin/python scripts/convert_minc.py
.venv/bin/python scripts/validate_data.py
.venv/bin/python scripts/analyze_quality.py
.venv/bin/python scripts/export_web.py
```

The code, the pre-registered rules and the results are in the [source repository](https://github.com/AarushGhadia/neurolens). The terms the BrainWeb data is used under are in [DATA_TERMS.md](https://github.com/AarushGhadia/neurolens/blob/main/DATA_TERMS.md). The display copies in the viewer are compressed to 8 bits so they load quickly. Every reported number comes from the full-precision files.
