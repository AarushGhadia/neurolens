# NeuroLens

An interactive lab for simulated brain MRI image quality. It asks how noise, slice thickness and intensity non-uniformity change a brain MRI, and it measures each one against BrainWeb's ground-truth tissue maps.

**Live:** https://aarushghadia.com/neurolens/

Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results.

Every image is a BrainWeb simulation of a normal adult brain. No patients were scanned, and nothing here is a clinical tool. NeuroLens is not affiliated with or endorsed by McGill University, the MNI or UNC.

## What it does

- **Explore Brain:** a simulated T1, T2 or PD scan in three linked planes (axial, coronal, sagittal) and a 3D view. It overlays BrainWeb's gray matter, white matter and fluid maps, and shows the tissue volumes. Four more BrainWeb anatomical models (subjects 04, 05, 06 and 18) can be explored; they are not measured.
- **Quality Lab:** the clean Baseline Scan beside a Comparison Scan that differs in exactly one setting, on the same display window. You can view them side by side or with a wipe. It includes a Noise Ladder and the measured numbers for each Scan. A Browser Approximation lets you try settings BrainWeb didn't simulate; these are labelled and never measured.
- **Findings:** the question, the predictions written before the analysis, the results for every Scan, charts, and the limitations. The full table downloads as CSV.
- **About & Methods:** a plain-language explanation of voxels, contrast, tissue types, the metrics and the method, with all citations.
- **Report:** a printable two-to-four-page summary.

## Results

The Baseline Scan is T1-weighted, 1 mm slices, 0% noise and 0% intensity non-uniformity (INU). Each Comparison Scan changes one setting. The full table is in [`results/metrics.csv`](results/metrics.csv).

| Comparison Scan | Gray–white CNR | NRMSE vs Baseline |
| --- | --- | --- |
| Baseline itself | 12.11 | 0.000 |
| Noise 1% / 3% / 5% / 7% / 9% | 10.96 / 7.00 / 4.73 / 3.51 / 2.78 | 0.014 / 0.041 / 0.068 / 0.095 / 0.121 |
| Slice thickness 3 / 5 / 9 mm | 5.73 / 4.48 / 3.42 | not applicable (different grid) |
| INU 20% | 6.97 | 0.050 |

- **H1 (noise):** supported. CNR fell and NRMSE rose at every step.
- **H2 (thickness):** supported. The volume of pure gray and white matter (voxels at least 90% one tissue) fell from 1,076 mL at 1 mm to 471 mL at 9 mm, 56% less. The raw voxel counts fall much further (about 1.08 million to 52,000), but most of that is only because a 9 mm grid has about a ninth as many voxels, so volume is the fair comparison. Judging H2 on volume was added after the results were seen; see Deviations in `docs/preregistration.md`. Thickness changed CNR too, though its direction was not predicted: it fell.
- **H3 (INU):** supported. CNR fell from 12.1 to 7.0.

All of this is one simulated brain. These are repeated conditions of the same model, not independent subjects, so there is no significance test and no claim about any person or disease.

## How it was done

- The rules were committed to git before the analysis ran on any real data: [`docs/preregistration.md`](docs/preregistration.md).
- CNR uses voxels that are at least 90% one tissue in BrainWeb's fuzzy tissue maps. NRMSE is measured inside the Brain Mask and divided by the Baseline's 1st-to-99th-percentile range.
- An AAL3 brain-region atlas was tried and **not shipped**: 84.0% of its cortical voxels fell inside gray or white matter, short of the 85% threshold set in advance. See [`results/atlas_gate.json`](results/atlas_gate.json).
- Terms are defined in [`GLOSSARY.md`](GLOSSARY.md). Design decisions are in [`docs/adr/`](docs/adr/). The full specification is in [`docs/SRS.md`](docs/SRS.md).

## Reproduce the results

You need Python 3.13 and Node 22 or newer. The download script sends one request at a time, 5 seconds apart, asks for no personal details, and skips any file it already has with a matching checksum.

```bash
python3.13 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/download_brainweb.py --priority P0,P1,P2   # BrainWeb Scans, Tissue Maps and the 4 subject models into data/raw/
.venv/bin/python scripts/convert_minc.py --priority P0,P1,P2        # MINC to NIfTI in data/processed/
.venv/bin/python scripts/validate_data.py                           # checks every grid
.venv/bin/python scripts/analyze_quality.py                         # writes results/metrics.csv, metrics.json and tissue_volumes.json
.venv/bin/python scripts/export_web.py                              # display copies for the app in public/data/
```

P2 is optional: the four subject models (Subject 04, 05, 06 and 18) are shown on Explore Brain only and never measured, so leaving out `P2` changes no result.

The atlas check (rule R7) is also optional and is the only step that needs a manual download:

1. Download `AAL3v2_for_SPM12.tar.gz` from the AAL page at https://www.gin.cnrs.fr/en/tools/aal/ (GNU GPL; see [`DATA_TERMS.md`](DATA_TERMS.md)). The copy used here had SHA-256 `63d08024303dd389671f58a6990dbdfce40c828d33af65f2d63c793e9ee5fef6`.
2. Extract it so that `data/raw/aal3/extracted/AAL3/AAL3v1_1mm.nii.gz` and `AAL3v1_1mm.nii.txt` exist.
3. Run `.venv/bin/python scripts/verify_atlas.py`. It writes the geometry and overlap gates to `results/atlas_gate.json` and three overlay pictures to `results/figures/`.
4. Look at the pictures. Then record the visual gate with `.venv/bin/python scripts/verify_atlas.py --visual pass --note "…"` (or `--visual fail`).

The committed result: overlap 0.840 against a pre-registered threshold of 0.85, so the atlas was not shipped.

A fresh clone run this way reproduced `results/metrics.json` exactly (largest difference 0; see [`docs/performance.md`](docs/performance.md)). Image data is never committed: `data/` and `public/data/` are git-ignored.

To run the app and its tests:

```bash
npm install
npm run build && npm run preview         # http://localhost:4173/neurolens/
npx vitest run                           # unit tests
.venv/bin/python -m pytest tests/python  # pipeline tests
npx playwright test                      # browser tests (desktop and phone), then the load-time budget
```

`DEMO_VIDEO=1 npx playwright test demo-video --project desktop` records the walk-through video to `docs/video/neurolens-demo.webm`.

## Poster, video and study guide

- **Poster:** [`docs/poster/poster.pdf`](docs/poster/poster.pdf) (one page), from [`docs/poster/poster.html`](docs/poster/poster.html). It is generated from the results, so no figure on it is typed by hand: `.venv/bin/python scripts/build_poster_images.py && .venv/bin/python scripts/build_poster.py && node scripts/print_poster.mjs`.
- **Demo video:** [`docs/video/neurolens-demo.webm`](docs/video/neurolens-demo.webm), a 2-minute captioned walk-through with no voiceover.
- **Study guide:** [`docs/study-guide.md`](docs/study-guide.md) explains every idea, rule and result in plain words, with questions a reviewer may ask.

## Built with

- React 19, TypeScript and Vite
- [NiiVue](https://niivue.com/) for the WebGL viewer
- NiBabel and NumPy for the pipeline
- Vitest, pytest and Playwright for the tests

## Citations

BrainWeb's only condition for hosting its data is that these references go with any published work:

1. BrainWeb: Simulated Brain Database. https://brainweb.bic.mni.mcgill.ca/
2. C.A. Cocosco, V. Kollokian, R.K.-S. Kwan, A.C. Evans. "BrainWeb: Online Interface to a 3D MRI Simulated Brain Database." *NeuroImage* 5(4), part 2/4, S425, 1997.
3. R.K.-S. Kwan, A.C. Evans, G.B. Pike. "MRI simulation-based evaluation of image-processing and classification methods." *IEEE Transactions on Medical Imaging* 18(11):1085–1097, 1999.
4. R.K.-S. Kwan, A.C. Evans, G.B. Pike. "An Extensible MRI Simulator for Post-Processing Evaluation." *Visualization in Biomedical Computing*, LNCS 1131, Springer, 1996, pp. 135–140.
5. D.L. Collins, A.P. Zijdenbos, V. Kollokian, J.G. Sled, N.J. Kabani, C.J. Holmes, A.C. Evans. "Design and Construction of a Realistic Digital Brain Phantom." *IEEE Transactions on Medical Imaging* 17(3):463–468, 1998.
6. B. Aubert-Broche, M. Griffin, G.B. Pike, A.C. Evans, D.L. Collins. "Twenty New Digital Brain Phantoms for Creation of Validation Image Data Bases." *IEEE Transactions on Medical Imaging* 25(11):1410–1416, 2006. (Subjects 04, 05, 06 and 18.)

The AAL3 atlas citations are in [`DATA_TERMS.md`](DATA_TERMS.md).

## License

The code is under the [MIT License](LICENSE). The BrainWeb data and the images made from it are not covered by it; their terms are in [`DATA_TERMS.md`](DATA_TERMS.md).
