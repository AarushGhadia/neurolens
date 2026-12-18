# NeuroLens
## Interactive Brain MRI and Imaging Quality Lab

**Software Requirements Specification (SRS)**  
Version: 1.0 | Date: December 17, 2026  
Project owner: Aarush Ghadia, Grade 10, Green Hope High School. Built with Claude (an AI coding assistant), which wrote the code, analysis and documentation; Aarush chose the topic, directed the project, and studied the methods and results.  
Proposed public URL: https://aarushghadia.com/neurolens/  
Target: working demonstration in 2–3 days; approximately 12–20 student work hours  
Status: proposed requirements, not an implemented or validated application

---

## 1. Executive summary

NeuroLens is an educational web application for exploring simulated 3D brain MRI volumes and investigating how imaging conditions change the appearance and measurability of brain tissue.

The application brings together two functions:

1. An interactive MRI viewer that displays the brain in three anatomical planes and lets users explore reference tissue maps.
2. An imaging quality laboratory that compares a clean reference scan with simulated scans featuring noise, thicker slices or intensity non-uniformity.

A small quantitative experiment will turn the application into a reproducible investigation rather than just a visualization. No machine learning, model training, disease classifier, clinical decision support, patient recruitment or GPU is required.

The project is intended to help Aarush develop foundational neuroimaging skills relevant to UNC PRIMES, especially volume processing, visualization and reproducible analysis. It is an independent student project, not a UNC-affiliated research project.

## 2. Goals and success criteria

### Goals

- Learn how a 3D MRI volume is stored, oriented and displayed.
- Understand axial, sagittal and coronal anatomical planes.
- Explain how MRI contrast differs by imaging modality.
- Visualize gray matter, white matter and cerebrospinal fluid (CSF).
- Demonstrate how noise, slice thickness and intensity variation affect image appearance.
- Compare image quality quantitatively under controlled conditions.
- Explain how reliable images support medical research, including Alzheimer's disease research, without making diagnostic claims.
- Publish reproducible source code and a short project write-up.

### Minimum successful demonstration

- A viewer loads a baseline volume and displays three synchronized anatomical planes.
- Users can navigate slices, adjust display contrast and reset the view.
- At least one reference tissue overlay works, with gray matter, white matter and CSF as the preferred complete set.
- The quality lab compares the baseline with at least three pre-generated noise levels and one thicker-slice volume.
- At least one quantitative noise-series chart is calculated from actual input data.
- Methods, sources, simulation limitations and data licensing status are documented.
- Aarush can explain the data preparation and analysis in his own words.

## 3. Scope and priorities

| Priority | Meaning |
|---|---|
| P0 | Required for the first working version |
| P1 | Include if the P0 workflow is stable |
| P2 | Optional later enhancement |

### In scope

- P0: T1-weighted baseline MRI viewer, pre-generated quality comparisons, anatomical overlays, reproducible metrics, background education and attribution.
- P1: T2/proton-density comparison, intensity non-uniformity comparisons, complete tissue-volume charts, additional display controls, interactive comparison wipe.
- P2: 3D volume rendering, multiple anatomical models, interactive arbitrary noise/blur controls, downloadable report, optional atlas-based region labels.

### Out of scope

- Training or running machine learning models.
- Alzheimer's detection, diagnosis, staging or individual risk scoring.
- Processing or accepting identifiable patient information.
- MRI/PET fusion, real PET data or diffusion tensor tractography.
- Live scanner integration, DICOM/PACS integration, clinical validation.
- Claiming that synthetic normal-brain data demonstrate disease-related atrophy.
- User accounts, authentication, medical record storage, server databases and payments.

## 4. Users and primary workflows

| User | Goal |
|---|---|
| High school student | Understand MRI slices and brain tissues |
| Teacher or science club leader | Demonstrate how changing acquisition conditions affects images |
| Research mentor or application reviewer | Inspect the student's workflow, analysis and understanding |

### Main workflow

1. Open NeuroLens and see a brief description of the simulated data.
2. Choose Explore Brain and load the baseline T1 volume.
3. Click or move through the axial, sagittal and coronal views.
4. Toggle reference tissue overlays and inspect the tissue legend.
5. Open Quality Lab and choose a noise level or thicker-slice scan.
6. Compare two synchronized views and review corresponding metrics.
7. Read the methodology and Alzheimer's research context.
8. Open the source repository or reproduce the analysis locally.

## 5. Data sources and acquisition

### Primary dataset: McGill University BrainWeb

- Dataset home: https://brainweb.bic.mni.mcgill.ca/
- Institutional description: https://www.mcgill.ca/bic/neuroinformatics/software-neuroinformatics-tools-and-analysis-brainweb-mri-simulator
- Pre-generated normal-brain scans: https://brainweb.bic.mni.mcgill.ca/brainweb/selection_normal.html
- Anatomical models and tissue maps: https://brainweb.bic.mni.mcgill.ca/brainweb/anatomic_normal.html
- Discrete reference labels: https://brainweb.bic.mni.mcgill.ca/cgi/brainweb1?alias=phantom_1.0mm_normal_crisp&download=1
- FAQ and interpretation of simulation parameters: https://brainweb.bic.mni.mcgill.ca/brainweb/faq.html
- Simulation details: https://brainweb.bic.mni.mcgill.ca/brainweb/about_sbd.html
- Optional 20-model extension: https://brainweb.bic.mni.mcgill.ca/anatomic_normal_20.html

BrainWeb supplies simulated MR intensities from anatomical models. The standard normal-brain model is not an Alzheimer's cohort or a collection of independently sampled patients. Its fine-resolution anatomical model uses a 181 × 217 × 181 voxel grid in X/Y/Z order with nominal 1 mm spacing. File axis order can differ. Use image header geometry rather than hardcoding an array ordering.

### Acquisition checklist

1. Open the normal-brain scan selector.
2. Select the modality, slice thickness, noise level and intensity non-uniformity for one row below.
3. Use the download option and select MINC with Gzip (gnuzip) compression.
4. Supply requested download information truthfully if needed. Do not claim affiliation with McGill or UNC.
5. Save the downloaded file with a descriptive local name.
6. Repeat for the required P0 rows.
7. Download the reference tissue maps from the anatomical-model page.
8. Confirm that NiBabel reads the files and record their actual dimensions, voxel spacing and hash.
9. Record source URLs, retrieval date, simulator settings and applicable terms in the dataset manifest.

The download pages are public, with information requests for downloaders. No explicit minimum age was found on the pages reviewed. Redistribution permission was obtained on 2026-12-18. The only obligation is to cite the references listed on the BrainWeb main page (see Data access and permission below).

### Scan inventory

All rows use the same standard simulated normal-brain model. Select only one variable at a time for a controlled comparison. Values shown in percent are BrainWeb's parameter definitions, not measured image quality scores.

| Asset ID | Modality | Thickness (mm) | Noise (%) | INU (%) | Priority |
|---|---|---:|---:|---:|---|
| t1_s01_n00_i00 | T1 | 1 | 0 | 0 | P0 baseline |
| t1_s01_n01_i00 | T1 | 1 | 1 | 0 | P1 |
| t1_s01_n03_i00 | T1 | 1 | 3 | 0 | P0 |
| t1_s01_n05_i00 | T1 | 1 | 5 | 0 | P0 |
| t1_s01_n07_i00 | T1 | 1 | 7 | 0 | P1 |
| t1_s01_n09_i00 | T1 | 1 | 9 | 0 | P0 |
| t1_s03_n00_i00 | T1 | 3 | 0 | 0 | P0 |
| t1_s05_n00_i00 | T1 | 5 | 0 | 0 | P1 |
| t1_s09_n00_i00 | T1 | 9 | 0 | 0 | P1 |
| t1_s01_n00_i20 | T1 | 1 | 0 | 20 | P1 |
| t2_s01_n00_i00 | T2 | 1 | 0 | 0 | P1 |
| pd_s01_n00_i00 | PD | 1 | 0 | 0 | P1 |

INU = intensity non-uniformity. For the standard BrainWeb scans, available thicknesses are 1, 3, 5, 7 and 9 mm; noise levels are 0, 1, 3, 5, 7 and 9%; INU levels are 0, 20 and 40%. The full factorial collection has 270 combinations. Download only the selected subset, not all 270.

### Reference tissue assets

| Asset ID | Source | Usage |
|---|---|---|
| tissue_discrete | Discrete anatomical model | Reference integer labels for tissue classification and categorical display |
| tissue_gm | Gray matter fuzzy map | Fractional gray matter per voxel |
| tissue_wm | White matter fuzzy map | Fractional white matter per voxel |
| tissue_csf | CSF fuzzy map | Fractional CSF per voxel |
| tissue_gm_s03, tissue_wm_s03 | 3 mm gray/white matter fuzzy maps (BrainWeb `phantom_3.0mm_normal` set) | Native-grid CNR for the 3 mm Scan; same grid as t1_s03_n00_i00 |
| tissue_gm_s05, tissue_wm_s05 | 5 mm fuzzy maps | Native-grid CNR for the 5 mm Scan (P1) |
| tissue_gm_s09, tissue_wm_s09 | 9 mm fuzzy maps | Native-grid CNR for the 9 mm Scan (P1) |

### Additional Anatomical Models (P2, Explore Brain only)

Four of BrainWeb's 20 normal anatomical models (subjects 04, 05, 06, 18): each one's single T1-weighted Scan, discrete Tissue Map and CSF/GM/WM fuzzy maps (0.5 mm label grid; the T1 is on its own 1 mm 181×256×256 grid). They use their own 0–11 label scheme (no glial matter; vessels, dura and bone marrow are separate labels), and the legend follows each model's scheme. They are never used in the Quality Lab or Findings. When one is selected, the UI states that experiments use the Standard Model only. Cite Aubert-Broche et al., IEEE TMI 25(11):1410–6, 2006.

The standard discrete model uses label 0 for background, 1 for CSF, 2 for gray matter and 3 for white matter. Other values represent other tissues. Never show every nonzero voxel as brain tissue. Tissue labels do not identify the hippocampus, individual ventricles or other anatomical regions.

### Dataset manifest requirements

Store one record per asset in `data/manifest.json`.

```json
{
  "id": "t1_s01_n00_i00",
  "kind": "simulated_mri",
  "model": "BrainWeb standard normal brain",
  "modality": "T1",
  "slice_thickness_mm": 1,
  "noise_percent": 0,
  "inu_percent": 0,
  "source_url": "https://brainweb.bic.mni.mcgill.ca/brainweb/selection_normal.html",
  "retrieved_on": null,
  "raw_filename": null,
  "sha256": null,
  "shape": null,
  "voxel_spacing_mm": null,
  "output_filename": "t1_s01_n00_i00.nii.gz",
  "public_redistribution_status": "permitted_with_citation"
}
```

Populate null fields from actual downloaded files. Do not invent metadata, checksums or measurement results. For tissue assets, use the appropriate model/source and omit inapplicable image-acquisition settings.

### Data access and permission

On 2026-12-18 a BrainWeb maintainer at McGill's BIC/MNI replied to Aarush's request: "your only obligation is to include the references listed on the main page (https://brainweb.bic.mni.mcgill.ca/) in any published work." NeuroLens therefore hosts converted NIfTI Scans and Tissue Maps on the public site and may publish derived images, provided every page and published work carries the BrainWeb citations (see DATA_TERMS.md and docs/adr/0004). The source repository still does not commit image data; the download and conversion scripts rebuild it.

## 6. Functional requirements

### 6.1 Explore Brain

| ID | Priority | Requirement |
|---|---|---|
| FR-101 | P0 | Load a valid baseline NIfTI volume or allow a local-file selection if hosting is restricted. |
| FR-102 | P0 | Display axial, coronal and sagittal slices in one linked viewer. |
| FR-103 | P0 | Enable slice navigation by pointer, scroll or keyboard, with an accessible alternative such as a slider. |
| FR-104 | P0 | Synchronize the crosshair across all views and show orientation markers. |
| FR-105 | P0 | Display the active scan's modality, voxel dimensions and spacing from actual metadata. |
| FR-106 | P0 | Provide brightness/contrast adjustment and reset to default. |
| FR-107 | P1 | Allow zoom and pan, retaining the selected position where supported. |
| FR-108 | P1 | Allow switching between T1, T2 and PD with a brief explanation of each modality. |
| FR-109 | P2 | Provide an optional 3D volume-rendered view. |

### 6.2 Tissue Explorer

| ID | Priority | Requirement |
|---|---|---|
| FR-201 | P0 | Load at least one matching BrainWeb reference tissue overlay. |
| FR-202 | P0 | Make gray matter, white matter and CSF independently selectable when all maps are available. |
| FR-203 | P0 | Display a matching legend and overlay transparency control. Proposed colors: orange, blue and teal, respectively. |
| FR-204 | P0 | Verify that anatomical overlays share compatible physical geometry with the reference scan. Never silently overlay misaligned volumes. |
| FR-205 | P1 | Show reference tissue volumes in mL, and percentages of the sum of GM, WM and CSF. |
| FR-206 | P1 | Explain one basic function of each tissue. |
| FR-207 | P2 | Display an optional region atlas only if its source, spatial alignment and labels are independently verified. Candidate: AAL3 1 mm, on the Standard Model only, shipped only if it passes the pre-registered gate (docs/preregistration.md R7). |

Tissue masks are supplied by BrainWeb, not inferred by NeuroLens. The same reference tissue volumes should not change when scan noise changes.

### 6.3 MRI Quality Lab

| ID | Priority | Requirement |
|---|---|---|
| FR-301 | P0 | Display a baseline scan and a selected comparison scan side by side. |
| FR-302 | P0 | Compare scans at corresponding physical coordinates, not simply equal array indices. |
| FR-303 | P0 | Provide selectable pre-generated noise levels, including 0, 3, 5 and 9%. |
| FR-304 | P0 | Provide 1 mm and 3 mm slice-thickness comparison. |
| FR-305 | P0 | Show exact scan settings above or beside each image and show what has changed. |
| FR-306 | P0 | Link the comparison to measured data and display a chart for the noise series. |
| FR-307 | P0 | Provide a reset action and a clear message when a requested combination was not downloaded. |
| FR-308 | P1 | Add 1%, 7% noise, 5 mm and 9 mm thickness, and 20% INU Comparison Scans when available. |
| FR-309 | P1 | Offer a synchronized before/after wipe or toggle; if unavailable, linked side-by-side views are sufficient. |
| FR-310 | P1 | Use a consistent display intensity mapping for fair image comparison. Label automatic independent contrast scaling if offered. |
| FR-311 | P2 | Add client-generated blur/noise experiments as separate approximations, never relabeling them as actual BrainWeb acquisitions or physical scanner simulations. |

Only expose combinations present in the manifest. Comparison Scans are T1 only and differ from the Baseline Scan in exactly one Imaging Condition (noise, thickness or INU). T2 and PD appear only in Explore Brain (FR-108). A Comparison Scan selector listing only Scans in the manifest is preferable to three unrestricted sliders that imply every combination exists.

### 6.4 Scientific Findings and Education

| ID | Priority | Requirement |
|---|---|---|
| FR-401 | P0 | Present the research question, hypothesis, variables and chosen metrics. |
| FR-402 | P0 | Show actual generated results with axis labels, units and visible sample limitations. |
| FR-403 | P0 | Clearly distinguish simulated normal-brain results from Alzheimer's disease research background. |
| FR-404 | P0 | Present brief explanations of MRI, voxels, brain tissues, scan noise and imaging resolution. |
| FR-405 | P0 | Provide source links, attribution, method summary and reproducibility instructions. |
| FR-406 | P1 | Export the generated metric table as CSV and optionally download chart images. |
| FR-407 | P2 | Include a one-page project poster and a ~2-minute captioned demonstration video (scripted browser recording). Images are real BrainWeb slices and charts come from real metrics; both carry the BrainWeb citations. |
| FR-408 | P2 | Provide a downloadable report: a printable HTML page (question, methods, metrics table, CNR/NRMSE charts, limitations). It includes representative BrainWeb slice comparisons and the BrainWeb citations. |

## 7. Scientific experiment

### Research question

How do simulated MRI noise levels and slice thickness affect image contrast, tissue separability and the visibility of brain structures compared with a clean reference scan?

### Hypothesis

Increasing noise will generally reduce separation between gray and white matter intensity distributions. Increasing slice thickness may reduce visualization of fine structures through partial-volume averaging. These are hypotheses to test, not guaranteed results.

### Experiment design

- Model: a single BrainWeb standard normal-brain anatomical model.
- Reference: T1, 1 mm thickness, 0% noise, 0% INU.
- Primary experiment: vary noise (0%, 3%, 5%, 9%) while keeping other settings fixed.
- Secondary experiment: compare 1 mm and 3 mm thickness with fixed T1, 0% noise and 0% INU. Add 5 mm and 9 mm if available.
- Optional experiment: evaluate 0% versus 20% INU at otherwise matched settings.
- Use three orthogonal views for illustration; compute primary noise metrics over the whole valid ROI, not cherry-picked screenshots.
- Keep display settings constant during a comparison.
- Predetermine evaluation rules before examining results.

### Required quantitative measures

1. **Gray/white matter contrast-to-noise ratio (CNR)**, using reference tissue masks. For each tissue, retain a fixed high-purity region, for example tissue fraction ≥ 0.9 on the common 1 mm grid. Compute:

   `CNR = abs(mean_GM - mean_WM) / sqrt((variance_GM + variance_WM) / 2)`

   Variances are within selected tissue regions. Report this as an operational tissue-separability metric, not a direct scanner noise measurement. Use the same masks for each registered noise-series scan. If the denominator is zero, return null and explain why.

2. **Normalized root mean squared error (NRMSE)** between the reference and each similarly aligned noise scan. Compute RMSE within the fixed Brain Mask (Discrete Tissue Map labels 1 CSF, 2 GM, 3 WM and 8 glial matter; not eroded) and divide by a fixed, nonzero reference intensity range (for example reference masked P99 minus P1). Record the exact normalization and use the same denominator throughout. Do not independently normalize each scan before comparison. Mark unverified differences in scan intensity scaling as incomparable.

3. **Reference tissue volume (P1)**: sum the tissue fractions and multiply by physical voxel volume in mm³, then divide by 1,000 to obtain mL. If only discrete labels are available, use voxel counts and label the result as a discrete estimate, not fractional volume.

For thickness comparisons, compute CNR on each Scan's own grid using BrainWeb's matching thick-slice Fuzzy Tissue Maps (same ≥ 0.9 purity rule), with no resampling or interpolation. Report n_gm_voxels and n_wm_voxels: the drop in qualifying pure voxels with thickness is itself a partial-volume finding. NRMSE is not applicable to the thickness series (it would require resampling against the 1 mm Baseline Scan) and is recorded as blank with analysis_status explaining why. Never apply 1 mm Tissue Maps to thicker Scans. Tissue Volumes are computed from the 1 mm Tissue Maps only; do not report differences between thick-slice Tissue Map sums as biological change.

Optional: compute additional similarity measures only if the implementation and units are understood. Do not add machine learning or model accuracy scores.

### Output artifacts

- `results/metrics.csv` with one row per comparison and metric values.
- `results/metrics.json` containing the same verified values for the frontend.
- CNR versus noise chart.
- NRMSE versus noise chart.
- Matched image comparisons for the thickness series.
- Short interpretation of observations and limitations.

Suggested CSV fields:

```text
asset_id,comparison_type,modality,thickness_mm,noise_pct,inu_pct,
n_gm_voxels,n_wm_voxels,n_mask_voxels,cnr,nrmse,analysis_status
```

Use a single actual CSV header line when writing the file. Missing or inapplicable values should be null/blank, never zero by default.

### Limitations

- One standard simulated brain does not represent a diverse patient population.
- Multiple noise settings are repeated conditions of the same model, not independent subjects.
- No clinical outcomes, diagnosis labels or evidence of Alzheimer's are present.
- The experiment is descriptive. Do not perform patient-level inference, claim statistical significance from voxels as independent people, or infer clinical accuracy.
- The quality metrics are sensitive to image scaling, spatial alignment, mask definition and interpolation.
- Simulated noise and INU approximate acquisition effects under defined BrainWeb conditions, not all real scanner artifacts.

## 8. User interface specification

Design direction: restrained medical/scientific dashboard with a charcoal MRI canvas, neutral surrounding surfaces, readable typography, high contrast, subtle borders and color reserved for tissue overlays and quantitative data. Use actual authorized MRI slices as primary visuals, not generated brain pictures pretending to be data.

### Navigation

- Explore Brain
- Quality Lab
- Findings
- About & Methods

The tissue controls are part of Explore Brain. Use the Alzheimer's background in About & Methods or a compact educational panel rather than a separate oversized page.

### Explore Brain desktop layout

- Compact header with project title and simulated-data status.
- Left/main area: linked axial, sagittal and coronal views.
- Right control panel: scan selector, slice navigation, tissue toggles, opacity, contrast and metadata.
- Below the viewer: tissue volume information and concise anatomical descriptions, if available.

### Quality Lab desktop layout

- Top row: fixed Baseline Scan (settings shown, not selectable) and a Comparison Scan selector with settings.
- Central region: two linked views on the same plane, with synchronized coordinate and comparable intensity window.
- Secondary controls: plane, slice position, Comparison Scan and reset.
- Bottom region: data-derived charts and a concise result interpretation.

### Responsive layout

- On mobile, stack viewer panes or show one plane at a time with an explicit plane selector.
- Keep controls accessible without horizontal scrolling.
- Make the comparison switch between views if space cannot accommodate two readable panels.
- Use text labels in addition to colors.
- Keyboard focus must be visible. Provide meaningful control labels and a textual metrics table.

### UI states

- Loading and loading failure, including unsupported files.
- Missing data / local import required.
- Selected scan with complete metadata.
- Missing or misaligned tissue map.
- Unavailable Comparison Scan (not in manifest or not loaded).
- Missing metric or incompatible geometry.
- Reset state.

No decorative status labels that imply clinical approval or partnership. Do not use university branding or medical claims.

## 9. Technical architecture

```mermaid
flowchart LR
    A[BrainWeb downloads] --> B[Local data validation]
    B --> C[Python MINC to NIfTI conversion]
    C --> D[Metadata and permitted volumes]
    C --> E[Reproducible quality analysis]
    E --> F[Metrics JSON and CSV]
    D --> G[React and NiiVue browser viewer]
    F --> G
    G --> H[Static website or local demonstration]
```

### Recommended stack

| Layer | Technology |
|---|---|
| Medical image file handling | NiBabel |
| Numerical analysis | NumPy |
| Optional resampling / processing | SciPy and NiBabel processing utilities |
| Browser MRI rendering | NiiVue |
| Frontend | React, TypeScript, Vite |
| Charting | Plotly or an equivalent lightweight charting library |
| Source control | Git and GitHub |
| Hosting | Existing personal website, static deployment |

Official documentation:
- NiiVue: https://niivue.com/docs/
- NiBabel: https://nipy.org/nibabel/
- NumPy: https://numpy.org/doc/
- SciPy: https://docs.scipy.org/doc/scipy/

Use tested package versions and commit the frontend lockfile plus a Python dependency list. Verify current NiiVue API usage against its documentation while implementing.

### Proposed repository layout

```text
neurolens/
  README.md
  LICENSE
  DATA_TERMS.md
  requirements.txt
  .gitignore
  data/
    manifest.json
    raw/                 # local only, excluded from git
    processed/           # local only; never committed (rebuilt by scripts)
  scripts/
    validate_data.py
    convert_minc.py
    analyze_quality.py
  results/
    metrics.csv
    metrics.json
    figures/
  src/
    components/
      MRIViewer.tsx
      TissueControls.tsx
      ScanMetadata.tsx
      QualityComparison.tsx
      MetricCharts.tsx
    pages/
      Explore.tsx
      QualityLab.tsx
      Findings.tsx
      About.tsx
    lib/
      manifest.ts
      viewer.ts
    App.tsx
  public/
    data/                # converted NIfTI for the build; git-ignored, shipped via the site build
  tests/
  package.json
```

Source-code licensing does not grant a license to BrainWeb images. Keep data terms separate. Review redistribution permission for figures and aggregate results as applicable.

### Example conversion

The following is starter code, not a substitute for validating the actual source files:

```python
import nibabel as nib
import numpy as np

img = nib.load("data/raw/brain.mnc.gz")
data = img.get_fdata(dtype=np.float32)

out = nib.Nifti1Image(data, img.affine)
nib.save(out, "data/processed/brain.nii.gz")

print("Shape:", img.shape)
print("Spacing:", img.header.get_zooms()[:3])
print("Orientation:", nib.aff2axcodes(img.affine))
```

For categorical masks, preserve integer data type and label values, rather than treating them as continuous intensities. For fuzzy maps, inspect the actual source scaling and confirm fractions range from 0 to 1. Convert encoded values such as 0–255 only if the format documentation and data checks establish that this is the correct mapping.

### Processing requirements

- Preserve source physical orientation, affine and voxel spacing.
- Check for finite values and a non-singular affine.
- Validate image dimensions and modality settings against the manifest.
- Use accurate world-space coordinates when synchronizing viewers.
- If needed, reorient images and overlays consistently and verify alignment visually.
- Use nearest-neighbor interpolation for integer masks and appropriate continuous interpolation for intensities or fraction maps.
- Cache derived metadata and computed metrics. Do not require a Python server for normal viewing.
- Implement actual tested file loading APIs rather than inventing NiiVue method names.
- Release viewer and WebGL resources when changing pages or disposing components.

## 10. Nonfunctional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Support current desktop Chrome and Safari when WebGL support is available; show a usable fallback message otherwise. |
| NFR-02 | Load only the initial volume and required overlays. Lazy-load comparison assets. |
| NFR-03 | Target a responsive viewer after local assets load. Measure actual load times and asset sizes on the test machine rather than claiming guaranteed performance. |
| NFR-04 | No login or tracking required. No upload of local images, patient records or sensitive information. |
| NFR-05 | Clearly identify all scans as simulated normal-brain MRI. |
| NFR-06 | No uncaught error or blank viewer when files are missing or corrupt. |
| NFR-07 | Provide readable labels, contrast, keyboard navigation and non-color indicators. |
| NFR-08 | Site should be deployable as a static build under the proposed URL subpath. Test relative assets and page refreshes. |
| NFR-09 | Results can be reproduced from raw downloads, recorded package versions and the scripts in the repository. |
| NFR-10 | Do not report fabricated metrics, unsupported medical claims or placeholder results as measured outcomes. |

## 11. Acceptance criteria and test cases

| Test | Scenario | Pass criteria |
|---|---|---|
| AC-01 | Load valid baseline | All three planes render and header metadata matches the file. |
| AC-02 | Navigate planes | Changing the crosshair changes the corresponding position in linked views. Orientation markers agree with image geometry. |
| AC-03 | Contrast and reset | Display contrast changes, then reset restores initial state. Source data remain unchanged. |
| AC-04 | Tissue overlay | Selected overlay appears in the correct anatomical location; legend and opacity control match the overlay. |
| AC-05 | Categorical label check | Discrete labels 1, 2 and 3 map to CSF, GM and WM, with other labels handled explicitly. |
| AC-06 | Tissue volume check | A synthetic test array of eight 1 mm³ voxels with full tissue membership gives 0.008 mL. Actual volumes use verified source scaling. |
| AC-07 | Same-scan comparison | Reference compared with itself at matched settings is visually identical; RMSE and NRMSE are 0 within numeric tolerance. |
| AC-08 | Noise Comparison Scan | Selecting 3%, 5% or 9% loads the exact asset in the manifest, with the correct displayed settings. |
| AC-09 | Thick-slice comparison | The 3 mm volume is displayed with correct voxel spacing and matched physical position, not a matching raw index. |
| AC-10 | Geometry mismatch | An incompatible overlay/volume triggers an explicit error or documented alignment workflow, never a silent incorrect display. |
| AC-11 | Missing combination | Requesting a non-downloaded Comparison Scan is disabled or clearly marked unavailable. |
| AC-12 | CNR zero denominator | Metric calculation returns a defined missing value and explanatory status, not infinity. |
| AC-13 | Missing/corrupt file | A clear error appears, with retry or local-file selection. |
| AC-14 | Chart accuracy | Plotted values are identical to generated metrics files; missing values are not drawn as zero. |
| AC-15 | Public build and licensing | Public build includes the hosted Scans and Tissue Maps with BrainWeb citations visible on every page; source links work. |
| AC-16 | Mobile and keyboard | Essential navigation, scan choice and comparison work without inaccessible controls or horizontal overflow. |
| AC-17 | Scientific honesty | All data, labels and findings are correctly attributed; no disease classification, fabricated result or implied clinical validation. |
| AC-18 | Reproduction | A fresh checkout plus documented permitted data downloads can run conversion and analysis and reproduce the reported results within stated numeric tolerance. |

## 12. Implementation schedule

| Time | Work | Exit criteria |
|---|---|---|
| Day 1, 4–6 hours | Learn MRI basics, download P0 data, verify terms, convert volumes, create viewer | Baseline visible in three planes; geometry checked |
| Day 2, 4–7 hours | Add tissue controls, paired scan comparison, calculate CNR and NRMSE | Reference versus noise series functions; reproducible metrics generated |
| Day 3, 4–7 hours | Add education and methodology, charts, tests, responsive layout, deploy or record local demo | P0 checklist passes; project is explainable and demonstrable |

If time is limited, cut P2 features first, then P1 modalities, thick-slice expansion, optional measurements and animations. Keep the actual noise experiment and basic comparison. A working and reproducible smaller project is preferable to a larger untested viewer.

## 13. Deliverables and definition of done

1. Working NeuroLens application or local demonstrator with required viewing and comparison functions.
2. Source repository, including conversion and analysis scripts, data manifest, README, dependency versions and source references.
3. Generated metrics and representative comparison images, subject to applicable reuse terms.
4. Short methods write-up: question, hypothesis, datasets, processing, results and limitations.
5. Optional one-page poster or two-minute demonstration video.
6. Personal website project entry with a truthful description of Aarush's original contribution.

Before delivery, Aarush should be able to answer:

- What is a voxel, and how is it different from a pixel?
- How do T1 and T2 images differ in contrast?
- Why are thickness and noise tested independently?
- Why must reference images and tissue masks be spatially aligned?
- Why can CNR change while the reference tissue volumes remain constant?
- Why do the simulated normal-brain images not establish anything about Alzheimer's patients?
- What aspect of this project would he like to learn to extend using machine learning at PRIMES?

## 14. UNC-PRIMES connection and application wording

Program source: https://acmlab.unc.edu/summer-camp/

This project aligns with the image-processing and research-communication components of PRIMES. It gives Aarush an opportunity to learn neuroimaging before studying machine learning in the program.

Application wording is Aarush's to write in his own words. It must match the authorship stated in the repository: NeuroLens was built with Claude, an AI coding assistant, and Aarush chose the topic, directed the project, and studied the methods and results. Do not use "I developed" or "I built" phrasing. Describe only features that are working and verified. Do not imply that NeuroLens is an original clinical research discovery or endorsed by UNC or McGill.

## 15. Reference material and attribution

- BrainWeb simulated brain database: https://brainweb.bic.mni.mcgill.ca/
- BrainWeb simulation parameters: https://brainweb.bic.mni.mcgill.ca/brainweb/about_sbd.html
- BrainWeb anatomical ground truth: https://brainweb.bic.mni.mcgill.ca/brainweb/anatomic_normal.html
- BrainWeb FAQ: https://brainweb.bic.mni.mcgill.ca/brainweb/faq.html
- NiBabel format documentation: https://nipy.org/nibabel/api.html
- NiiVue viewer documentation: https://niivue.com/docs/
- PRIMES: https://acmlab.unc.edu/summer-camp/

Follow the BrainWeb citation instructions on its resource page in the project README and any published write-up. Source documentation was reviewed during planning; individual scan downloads, package compatibility, measured results and asset redistribution permission are still to be validated during implementation.
