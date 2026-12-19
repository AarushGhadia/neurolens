# Pre-registration: NeuroLens image-quality experiment

Written by Claude (AI coding assistant) for the NeuroLens project, directed by Aarush Ghadia.
These rules are committed to git **before** `scripts/analyze_quality.py` is run on any real BrainWeb data, and the commit history is the record of that order. Any change made after the first analysis run goes in **Deviations** below, with its date and reason. The rules above that section are never edited silently.

Terms (**Baseline Scan**, **Comparison Scan**, **Tissue Map**, **Brain Mask**, and so on) are defined in [`GLOSSARY.md`](../GLOSSARY.md).

## Question

How do simulated MRI noise level, slice thickness and intensity non-uniformity (INU) affect gray/white matter separability and voxel-wise agreement with the Baseline Scan?

## Hypotheses

- **H1 (noise):** as noise rises from 0% to 9%, gray/white matter CNR decreases and NRMSE against the Baseline Scan increases.
- **H2 (thickness):** as slice thickness increases, fewer voxels reach 0.9 tissue purity, because of partial-volume averaging. Any change in CNR is also reported. Its direction is not predicted.
- **H3 (INU):** 20% INU lowers CNR compared with the Baseline Scan.

These are predictions to test, and they may be wrong. Results that go against them are reported the same way as results that support them.

## Data

- One anatomical model: the BrainWeb standard normal brain. Every Scan is T1-weighted unless stated otherwise.
- The Baseline Scan is `t1_s01_n00_i00` (T1, 1 mm, 0% noise, 0% INU).
- Each Comparison Scan differs from the Baseline Scan in exactly one Simulation Setting.
  - Noise series: 0 (self-comparison), 1, 3, 5, 7, 9%.
  - Thickness series: 1, 3, 5, 9 mm.
  - INU: 0 vs 20%.
- BrainWeb defines T1 noise % relative to white-matter signal. It is a simulator input, not a measured quality score.

## Rules

### R1: CNR tissue regions

- The **GM region** is every voxel where the GM Fuzzy Tissue Map at the Scan's own slice thickness is ≥ 0.9. The **WM region** is defined the same way from the WM Fuzzy Tissue Map.
- All slices are used. No region, slice or voxel is chosen by hand.
- CNR is `|mean_GM − mean_WM| / sqrt((var_GM + var_WM) / 2)`, using population variance (ddof = 0).
- For thick slices, CNR is computed on the Scan's own grid with the matching thick-slice Tissue Maps. There is no resampling or interpolation. A 1 mm Tissue Map is never applied to a thicker Scan.
- `n_gm_voxels` and `n_wm_voxels` are always reported with the CNR value.

### R2: NRMSE

- `RMSE` is computed over the **Brain Mask**: Discrete Tissue Map labels 1 (CSF), 2 (GM), 3 (WM) and 8 (glial matter), with no erosion.
- `NRMSE = RMSE / (P99 − P1)`, where P99 and P1 are percentiles of the **Baseline Scan's** intensities inside the Brain Mask. This denominator is computed once and used for every Comparison Scan.
- No Scan is normalized on its own before the comparison.
- NRMSE is **not applicable** to the thickness series, because it would require resampling against the 1 mm grid. It is left blank, with `analysis_status = not_applicable_thickness`.

### R3: Intensity comparability (NRMSE only)

- Intensities are read with MINC real-value scaling applied, never as raw stored integers.
- A Comparison Scan is **comparable** if the median of its WM-region intensities (R1) is within **±5%** of the Baseline Scan's.
- If it is not comparable, its NRMSE is left blank with `analysis_status = incomparable_scaling`.
- CNR is still reported in that case, because CNR does not change when intensities are rescaled linearly.

### R4: Reporting CNR at 0% noise

- CNR for the 0% noise Scan is reported exactly as measured. At 0% noise, the only variation within a tissue comes from partial volume, so this value may be much larger than the others.
- Charts use a linear y-axis and plot every computed point. Any outlying 0% value gets a note on the chart and is never dropped. No log scale.

### R5: Edge cases

- A zero or non-finite denominator gives a blank value and a status that explains why (for example `zero_variance`). It never gives infinity, NaN or 0.
- Missing or inapplicable values are blank in `metrics.csv` and `null` in `metrics.json`. They are never 0.
- INU Comparison Scans use R1–R3 unchanged.

### R6: Self-check

- Comparing the Baseline Scan with itself must give RMSE = NRMSE = 0 within numeric tolerance (1e-9). If it doesn't, the analysis stops.

### R7: Region atlas alignment gate (P2, FR-207)

- The candidate atlas is AAL3 at 1 mm (GPL; Tzourio-Mazoyer 2002, Rolls 2015, Rolls 2020). It is drawn on the same individual (Colin27) as the Standard Model.
- **Gate 1 (geometry):** the atlas grid and affine must match the Standard Model's 1 mm grid exactly (181×217×181, start −90, −126, −72). No resampling is done to make them match.
- **Gate 2 (overlap):** at least **85%** of the voxels in AAL3's cortical regions must fall inside Standard Model GM or WM (Discrete Tissue Map labels 2 or 3).
- **Gate 3 (visual):** three saved orthogonal-slice overlays show no visible offset.
- If any gate fails, the atlas is not shipped. The result is reported as "attempted, alignment insufficient", with the measured overlap.
- If it passes, regions are labeled "approximate region (AAL3 atlas)" and shown on the Standard Model only.

## Limitations (fixed in advance)

- One simulated normal brain is not a population. The noise levels are repeated conditions of the same model, not independent subjects.
- This analysis does not test statistical significance and makes no clinical or Alzheimer's-related claims.
- The metrics depend on how intensities are scaled, how the masks are defined and how the images are aligned. These rules fix all three in advance.

## Deviations

Choices made after these rules were committed, recorded here so every one can be checked. Times are git commit times on 2026-12-18.

1. **H2 is also judged on pure-tissue volume (added after the results were seen).** The rule above says H2 is supported if thicker slices leave fewer voxels that are at least 90% gray or white matter. Grid size alone meets that: a 9 mm grid has about a ninth as many voxels as a 1 mm grid. So the Findings page (commit e5414fd, 18:09, after the results in 912cadb at 17:05) also reports pure gray and white matter **volume**, voxels × voxel volume, which removes that confound: 1,076 mL at 1 mm against 471 mL at 9 mm, 56% less. H2 is reported as supported on both. The volume criterion was not pre-registered.
2. **"Cortical regions" for the atlas gate (R7, Gate 2).** The rule did not list which AAL3 regions count as cortical. The code excludes the cerebellum, vermis, thalamus, caudate, putamen, pallidum, nucleus accumbens, ventral tegmental area, substantia nigra, red nucleus, locus coeruleus and raphe nuclei, and keeps the hippocampus and amygdala, which BrainWeb labels as gray matter. This list was fixed in commit 0f07fec (19:37), before the gate was run (e1854c4, 19:44). The result was 84.0% against the 85% threshold, close enough that a different list could change the outcome; the atlas was not shipped.
3. **"Exactly the same grid" for the atlas gate (R7, Gate 1).** BrainWeb's converted files store their axes in the order z, y, x and AAL3 in x, y, z. Both are reoriented to the nearest standard orientation before their grids are compared. That is a lossless transpose or flip, not the resampling R7 forbids. This was also fixed in 0f07fec, before the gate ran.
