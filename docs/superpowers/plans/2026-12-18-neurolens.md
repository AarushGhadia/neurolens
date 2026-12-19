# NeuroLens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A fast, credible, non-template web lab at `aarushghadia.com/neurolens/`. Visitors view the BrainWeb Standard Model in three linked planes, compare the Baseline Scan with Comparison Scans, and read findings from a pre-registered analysis. Ready for the UNC PRIMES priority deadline (2026-12-31, 11:59 PM ET).

**Architecture:**
- A Python pipeline downloads the BrainWeb Assets in the manifest, converts MINC to NIfTI, runs the pre-registered analysis into `results/`, and exports compact display copies.
- A static React app reads those display copies and `results/metrics.json`. It renders MRI with NiiVue 1.0 through `@niivue/nvreact`, and charts with the design skill's dependency-free SVG `charts.js`.
- The build is copied into the website repo, so no server is involved.

**Tech Stack:** Python 3.12, NiBabel, NumPy, SciPy, pytest · React 19, TypeScript, Vite, `@niivue/niivue` and `@niivue/nvreact` (exact pinned release candidate), Vitest, Playwright · Public Sans + IBM Plex Mono (self-hosted woff2) · design-taste-frontend `data-terminal` style (seed 857766266).

**Spec:** `docs/SRS.md`. Executors also read `GLOSSARY.md` (use its terms in code, UI and copy), `docs/preregistration.md` (the analysis rules, R1–R7), `docs/adr/0002` and `0004`, `DATA_TERMS.md`, and `.taste-skill/direction.json` (reprint it with `node ~/.claude/skills/design-taste-frontend/scripts/draw.mjs --show`).

## Schedule (today is Fri 2026-12-18)

| Date | Work | Exit |
|---|---|---|
| Fri 18 | Tasks 1–3 (manifest, download, convert) | All P0+P1 Assets in `data/processed/`, validated |
| Sat 19 | Tasks 4–6 (metrics, analysis, web export) | `results/metrics.csv/json` committed after the pre-registration commit |
| Sun 20 | Tasks 7–8 (app foundation, shell) | Shell passes `inspect.mjs --app` at 1440/768/390 |
| Mon 21 | Task 9 (Explore Brain) | AC-01–AC-05 pass in Playwright |
| Tue 22 | Task 10 (Quality Lab) | AC-07–AC-11 pass |
| Wed 23 | Tasks 11–12 (Findings, About & Methods) | AC-14, AC-17 pass; copy reviewed |
| Thu 24–Fri 25 | Task 13 (P1 extras): buffer for the holidays | FR-108, FR-205, FR-308–310, FR-406 |
| Sat 26–Sun 27 | Tasks 14–16 (P2: 3D, Browser Approximations, extra models, atlas gate, report) | FR-109, FR-207, FR-311, FR-408 |
| Mon 28 | Tasks 17–18 (performance and design gate, deploy: **ask before the website push**), Task 19 (poster, video) | Live at /neurolens/ |
| Tue 29–Wed 30 | Aarush studies the project with `docs/study-guide.md` (Task 19). Fixes only, no new features | He can answer SRS §13 unaided |
| Thu 31 | Aarush submits the application | |

Build in this order. If something slips, P2 slips first, and P0 is never left half done.

## Global Constraints

- **Vocabulary:** use the GLOSSARY.md terms exactly in identifiers, UI text and copy: Baseline Scan, Comparison Scan, Scan, Asset, Tissue Map (Fuzzy/Discrete), Brain Mask, Tissue Volume, Modality, Imaging Conditions, Anatomical Model, Standard Model, Browser Approximation. Never write "reference", "preset" or "volume" (for an image) in the UI.
- **The Baseline Scan is fixed** at `t1_s01_n00_i00`. Comparison Scans are Standard Model, T1, and differ from it in exactly one Imaging Condition.
- **Analysis rules** are R1–R7 in `docs/preregistration.md`. No analysis may run on real data while that file has uncommitted changes. Any later change goes in its "Deviations" section.
- **Missing or inapplicable values** are blank in CSV, `null` in JSON, and a grey dash in the UI. Never 0.
- **Citations:** every page footer, and the report, poster and video, carry the BrainWeb citations from `DATA_TERMS.md`. That is the condition of the permission.
- **Authorship line** (README, About & Methods, footer): "Built with Claude (an AI coding assistant). Aarush Ghadia chose the topic, directed the project, and studied the methods and results." Never "I built" or "I developed".
- **No image data in this repo:** `.mnc*` and `.nii*` files never get committed. Display copies reach the public site only through the website repo.
- **NiiVue:** pin `@niivue/niivue` and `@niivue/nvreact` to one exact `1.0.0-rc.N` (no `^`, no `@next`). Check every API name against https://niivue.com/docs/ (the guide, sync and nv-react pages) before using it. Don't invent method names (SRS §9).
- **Base path:** Vite `base: '/neurolens/'`. Routes are hash routes (`#/explore`, `#/quality`, `#/findings`, `#/about`, `#/report`), so a refresh works on a static host (NFR-08).
- **BrainWeb server etiquette:** one request at a time, 5 s apart. User-Agent `neurolens-data-script`. Identity fields left blank. **Ask the user before the first real download run.**
- **Design:** follow the `data-terminal` sheet and `references/app-screens.md`: dark ground `#171719`, cards `#131217`, one 1px accent line as the only selection mark, colour budget under 3% except image pixels, tabular figures, no gradients, glows, emoji, icon chips or sparklines. Run `lint.mjs --app` and `inspect.mjs --app` with 0 FAIL before any screen task is done. Use the `emil-design-eng` skill for interaction feedback, and `web-design-guidelines` for the accessibility review in Task 17.
- **Face (chosen):** every figure (CNR, NRMSE, mm coordinates, voxel values, mL) is set in IBM Plex Mono, as the style's stated decision, the way a scanner console reads out. Text is in Public Sans. Report this as an intentional `mono` use.
- **Signature element (chosen):** the **Noise Ladder**, the same cropped slice at 0, 1, 3, 5, 7 and 9% noise, side by side, each with its CNR beneath it. It is the lead of the Quality Lab and the hero figure of Findings.
- **Overlay hues** (data, not chrome): GM orange, WM blue, CSF teal (FR-203), each checked for ≥ 3:1 against `#171719`. The selection accent must not be the WM blue. Pick an accent from the scanner world that differs from all three overlay hues and isn't violet or indigo.
- **Performance budgets** (Task 17 enforces them):
  - Findings and About initial JS ≤ 120 KB gzip, with no NiiVue on those routes.
  - The NiiVue chunk is lazy-loaded on Explore and the Quality Lab only.
  - No single display file over 12 MB.
  - Time to the first rendered Baseline slice on Explore is ≤ 3.0 s under Playwright with a cold cache throttled to 20 Mbps down and 40 ms latency.
  - Measured values are recorded in `docs/performance.md`, not claimed.

## Review Focus

1. **Rapid scan switching:** choosing 3%, then 9%, quickly must end on 9%. A late 3% response must never overwrite it. Test in Task 10.
2. **A slow or failed asset fetch:** the panel shows the scan's last good state plus an inline error with Retry (AC-13). It never shows a blank canvas or a full-screen error. Test in Task 9.
3. **Phone at 390 px, including iOS Safari's WebGL limits:** one viewer canvas at a time and a plane selector (§8 responsive). The Quality Lab swaps panes instead of rendering two canvases. Test in Task 10.
4. **No WebGL2:** a readable fallback message, and Findings and About still work (NFR-01). Test in Task 9.
5. **Null metrics:** an NRMSE that is `incomparable_scaling` or `not_applicable_thickness`, or a null CNR, appears as a gap in charts and a dash in tables, never as 0 (AC-14). Test in Task 11.

---

## Phase A: data and analysis (Python)

### Task 1: Manifest and project scaffolding

**Files:**
- Create: `requirements.txt`, `pytest.ini`, `pipeline/__init__.py`, `pipeline/manifest.py`, `data/manifest.json`, `tests/python/test_manifest.py`
- Modify: `.gitignore` (add `.taste-skill/inspect/`, `.taste-skill/before/`, `.taste-skill/after/`, `results/figures/*.png` stays tracked)

**Interfaces:**
- Produces: `Asset` (frozen dataclass), `load_manifest(path: Path = MANIFEST) -> list[Asset]`, `save_manifest(assets: list[Asset], path: Path = MANIFEST) -> None`, `get_asset(assets, asset_id: str) -> Asset`, `BASELINE_ID = "t1_s01_n00_i00"`.
- `Asset` fields:
  - `id: str`
  - `kind: Literal["scan","tissue_fuzzy","tissue_discrete"]`
  - `model: str` (`"standard"` or `"subject04"`, `"subject05"`, `"subject06"`, `"subject18"`)
  - `modality: str | None`, `thickness_mm: int | None`, `noise_pct: int | None`, `inu_pct: int | None`
  - `tissue: Literal["gm","wm","csf"] | None`
  - `download_alias: str`, `archive_member: str | None`, `priority: Literal["P0","P1","P2"]`
  - filled by later tasks, `None` until then: `retrieved_on`, `raw_filename`, `sha256`, `minc_version`, `shape`, `voxel_spacing_mm`, `start_mm`
  - `output_filename: str`
  - `public_redistribution_status: str = "permitted_with_citation"`

**Asset inventory** (write all of these into `data/manifest.json`):
- 12 Scans from SRS §5. Alias format: `"{T1|T2|PD} ICBM normal {t}mm pn{n} rf{i}"`, for example `"T1 ICBM normal 3mm pn0 rf0"`.
- `tissue_discrete`, `tissue_gm`, `tissue_wm` and `tissue_csf`. Aliases `phantom_1.0mm_normal_{crisp,gry,wht,csf}`.
- `tissue_gm_s03`, `tissue_wm_s03`, `tissue_gm_s05`, `tissue_wm_s05`, `tissue_gm_s09` and `tissue_wm_s09`. Alias `phantom_{3,5,9}.0mm_normal.tar`. `archive_member` stays `null` until Task 3 discovers it.
- For each of subjects 04, 05, 06 and 18 (P2): `subjNN_t1`, `subjNN_discrete`, `subjNN_gm`, `subjNN_wm` and `subjNN_csf`. Aliases `subjectNN_{t1w,crisp,gry,wht,csf}`.

- [ ] **Step 1:** Write `tests/python/test_manifest.py`:
  - `test_manifest_ids_unique`
  - `test_baseline_present`: `get_asset(a, BASELINE_ID)` has T1, 1, 0, 0
  - `test_scan_inventory_matches_srs`: the 12 Scan ids from SRS §5, exactly
  - `test_every_asset_has_alias_and_output`
  - `test_roundtrip`: save then load gives equal lists
- [ ] **Step 2:** Run `pytest tests/python/test_manifest.py -v`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `pipeline/manifest.py` and write `data/manifest.json`. Pin `nibabel`, `numpy`, `scipy`, `pytest` and `requests` in `requirements.txt` at the versions `pip install` resolves today (record them with `pip freeze | grep -iE '^(nibabel|numpy|scipy|pytest|requests)=='`).
- [ ] **Step 4:** Run `pytest tests/python -v`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(pipeline): asset manifest`.

### Task 2: BrainWeb download script

**Files:**
- Create: `pipeline/download.py`, `scripts/download_brainweb.py` (CLI), `tests/python/test_download.py`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `form_fields(alias: str) -> dict[str,str]`
  - `download_asset(asset: Asset, raw_dir: Path, session: requests.Session, *, delay_s: float = 5.0) -> Asset`. It returns the Asset with `raw_filename`, `sha256`, `retrieved_on` (ISO date) and `minc_version` filled in.
  - `minc_version(path: Path) -> Literal["MINC1","MINC2"]`. It reads the first 4 bytes after gunzip: `b"CDF\x01"` means MINC1 and `b"\x89HDF"` means MINC2. Anything else raises `ValueError`.
  - CLI: `python scripts/download_brainweb.py [--priority P0,P1,P2] [--dry-run]`.
- Endpoint: `POST https://brainweb.bic.mni.mcgill.ca/cgi/brainweb1` with these fields:
  - `do_download_alias=<alias>`, `format_value=minc`, `zip_value=gnuzip`
  - `who_name=""`, `who_institution=""`, `who_email=""`
  - `download_for_real="[Start download!]"`
- Before each POST, `GET https://brainweb.bic.mni.mcgill.ca/cgi/brainweb1?alias=<url-encoded alias>&download=1`. Assert status 200 and that the body contains `do_download_alias`, so a wrong alias fails loudly.
- Tar aliases are saved as `.tar` (with `zip_value=none`). Everything else is `.mnc.gz`.
- Assets whose `sha256` already matches the file on disk are skipped, so the script can be re-run safely.

- [ ] **Step 1:** Write tests that need no network:
  - `test_form_fields_blank_identity`: all three `who_*` fields are `""`, and `format_value == "minc"`
  - `test_minc_version_detects_minc1` and `test_minc_version_detects_minc2`, on tiny gzipped byte fixtures written in the test
  - `test_minc_version_rejects_other`
  - `test_skip_when_sha_matches`, with a fake session that fails if it is called
- [ ] **Step 2:** Run `pytest tests/python/test_download.py -v`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use a `requests.Session` with the header `User-Agent: neurolens-data-script`. Sleep `delay_s` between requests. Write the updated Assets back with `save_manifest`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then `python scripts/download_brainweb.py --dry-run` prints 19 P0+P1 requests (12 scans, 4 one-millimetre maps, 3 tars) and makes no network calls.
- [ ] **Step 5:** Commit: `feat(pipeline): BrainWeb download script`.
- [ ] **Step 6:** **Stop and ask the user** before running `python scripts/download_brainweb.py --priority P0,P1`. After approval, run it. Expected: 19 files in `data/raw/`, and `minc_version` recorded for each. If any file is `MINC2`, add `h5py` to `requirements.txt` before Task 3. Commit the updated `data/manifest.json` with the message `data: record BrainWeb retrieval metadata`.

### Task 3: Convert and validate

**Files:**
- Create: `pipeline/convert.py`, `scripts/convert_minc.py`, `scripts/validate_data.py`, `tests/python/test_convert.py`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces:
  - `load_real(path: Path) -> nib.spatialimages.SpatialImage`. This is `nib.load` with MINC scaling applied through `get_fdata()`. Never read `dataobj` bytes directly.
  - `convert_asset(asset: Asset, raw_dir: Path, out_dir: Path) -> Asset`. It fills `shape`, `voxel_spacing_mm` and `start_mm`, and writes `out_dir/<output_filename>`.
  - `validate(asset: Asset, img) -> list[str]`, which returns problems and is empty when valid.
  - `extract_member(tar_path: Path, tissue: str, out: Path) -> str`, which returns the member name.
- Dtypes:
  - Scans are float32.
  - Discrete maps are uint8 from `np.rint`. Values must be within 0–9 for the standard model and 0–11 for subjects.
  - Fuzzy maps are float32 within [-1e-3, 1+1e-3], clipped to [0,1].
- Validation rules:
  - All values are finite and the affine is non-singular.
  - The header voxel sizes match `{1, 1, thickness}` for Standard Model Scans.
  - The world position of voxel (0,0,0) matches (−90, −126, −72) within 0.5 mm for every Standard Model Asset, whatever its axis order.
  - The orientation codes are recorded.

- [ ] **Step 1:** Write the tests on synthetic NIfTI and MINC-like inputs built in the test:
  - `test_discrete_stays_integer`: labels {0..9} survive as uint8
  - `test_fuzzy_clipped_to_unit`
  - `test_validate_flags_singular_affine`
  - `test_validate_flags_wrong_start`
  - `test_validate_accepts_thick_spacing`: spacing (1,1,3) with start (−90,−126,−72) passes
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. In `extract_member`, find the member whose name contains `gry` or `wht`, and record it in `archive_member`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then run `python scripts/convert_minc.py && python scripts/validate_data.py`. Expected: "19 assets valid". Record the shapes and spacings in the manifest.
- [ ] **Step 5:** Commit: `feat(pipeline): MINC to NIfTI conversion and validation`.

### Task 4: Metric functions

**Files:**
- Create: `pipeline/metrics.py`, `tests/python/test_metrics.py`

**Interfaces:**
- Produces:
  - `tissue_region(fuzzy: np.ndarray, threshold: float = 0.9) -> np.ndarray` (bool)
  - `cnr(scan, gm_region, wm_region) -> tuple[float | None, str]`. Status is one of `"ok"`, `"empty_region"` or `"zero_variance"`. Uses population variance (ddof=0).
  - `brain_mask(discrete, labels=(1, 2, 3, 8)) -> np.ndarray` (bool)
  - `nrmse_denominator(baseline, mask) -> float`. This is P99 − P1 of the baseline inside the mask, using `np.percentile` with the default linear method.
  - `nrmse(baseline, comparison, mask, denom) -> tuple[float | None, str]`
  - `is_comparable(baseline, comparison, wm_region, tol=0.05) -> bool`
  - `tissue_volume_ml(fuzzy, voxel_volume_mm3) -> float`
  - `discrete_volume_ml(discrete, label, voxel_volume_mm3) -> float`

- [ ] **Step 1:** Write the tests with exact values:
  - `test_cnr_known`: GM voxels [10, 12] and WM voxels [20, 22] give `(10.0, "ok")`
  - `test_cnr_zero_variance` (AC-12): GM [5, 5] and WM [5, 5] give `(None, "zero_variance")`
  - `test_cnr_empty_region`
  - `test_brain_mask_labels`: labels 1, 2, 3 and 8 are in, and 0, 4, 5, 6, 7 and 9 are out
  - `test_nrmse_self_is_zero` (AC-07): `nrmse(x, x, m, d)[0] == pytest.approx(0, abs=1e-9)`
  - `test_nrmse_known`: baseline 0..100 linear, comparison = baseline + 5 gives RMSE 5, divided by (P99 − P1)
  - `test_nrmse_zero_denominator` gives `(None, "zero_variance")`
  - `test_comparable_within_5pct` (median 100 vs 104.9 is True) and `test_incomparable_beyond_5pct` (100 vs 105.1 is False)
  - `test_volume_eight_voxels` (AC-06): eight voxels at fraction 1.0 and 1 mm³ give `0.008` mL
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(pipeline): pre-registered metric functions (R1-R6)`.

### Task 5: Run the pre-registered analysis

**Files:**
- Create: `pipeline/analyze.py`, `scripts/analyze_quality.py`, `tests/python/test_analyze.py`
- Output: `results/metrics.csv`, `results/metrics.json`, `results/tissue_volumes.json`

**Interfaces:**
- Consumes: Tasks 1, 3 and 4.
- Produces:
  - `MetricRow` (dataclass) with fields `asset_id, comparison_type ("self"|"noise"|"thickness"|"inu"), modality, thickness_mm, noise_pct, inu_pct, n_gm_voxels, n_wm_voxels, n_mask_voxels, cnr, nrmse, analysis_status`, in the SRS §7 CSV order.
  - `run_analysis(assets, processed_dir) -> list[MetricRow]`
  - `assert_preregistration_committed() -> None`. It raises if `git status --porcelain docs/preregistration.md` is non-empty, or if `git log -1 --format=%H -- docs/preregistration.md` is empty.
- Rows:
  - Self (0% noise), noise 1/3/5/7/9, thickness 3/5/9, and INU 20.
  - Thickness rows compute CNR with that thickness's Fuzzy Tissue Maps and set `nrmse=None` and `analysis_status="not_applicable_thickness"` (R1 and R2).
  - When `is_comparable` is False, the row gets `nrmse=None` and `analysis_status="incomparable_scaling"` (R3).
  - R6: if the self NRMSE is ≥ 1e-9, the run aborts.
  - JSON values are `null` and CSV cells are blank, never 0.
- `tissue_volumes.json`: Standard Model GM, WM and CSF in mL from the 1 mm fuzzy maps, plus `percent_of_sum` (FR-205).

- [ ] **Step 1:** Write the tests:
  - `test_refuses_uncommitted_preregistration`: use a temporary git repo fixture
  - `test_thickness_rows_have_no_nrmse`
  - `test_null_written_as_blank_csv_and_null_json`
  - `test_self_row_zero_nrmse`: on a tiny synthetic processed directory
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit and push all changes so far, so the pre-registration and R7 are publicly timestamped **before** the first real run.
- [ ] **Step 6:** Run `python scripts/analyze_quality.py`. Expected: 11 rows, the self NRMSE is 0, and there are no exceptions. Read the numbers. If any R-rule was not followed as written, add a dated entry to "Deviations" (never edit the rules above it).
- [ ] **Step 7:** Commit `results/` with the message `results: pre-registered analysis run`, and push.

### Task 6: Web display export

**Files:**
- Create: `pipeline/export_web.py`, `scripts/export_web.py`, `tests/python/test_export_web.py`
- Output (git-ignored): `public/data/*.nii.gz` and `public/data/manifest.json`

**Interfaces:**
- Consumes: Tasks 1, 3 and 5.
- Produces:
  - `quantize_scan(data: np.ndarray, vmin: float, vmax: float) -> tuple[np.ndarray (uint8), float slope, float inter]`
  - `export(assets, processed_dir, out_dir) -> list[dict]`, the web manifest.
- Each web manifest record: `{id, kind, model, modality, thicknessMm, noisePct, inuPct, tissue, url, bytes, shape, spacingMm, calMin, calMax}`.
- Display copies:
  - **Scans** are uint8 with **one shared scale per Modality** across all of that Modality's Scans. `vmin` and `vmax` are the 0.5th and 99.9th percentiles pooled across those Scans inside the Brain Mask's bounding box. The scale is written into NIfTI `scl_slope` and `scl_inter`, so hover values stay in real units, and the shared window satisfies FR-310.
  - **Fuzzy maps** are uint8 with slope 1/255.
  - **Discrete maps** are uint8 and unscaled.
  - The affine is preserved exactly.
  - Filenames are `<id>.<first 8 hex of sha256>.nii.gz`, so they can be cached as immutable.
- Fail if any file exceeds 12 MB.

- [ ] **Step 1:** Write the tests:
  - `test_quantize_roundtrip_error`: max absolute error ≤ slope/2
  - `test_shared_scale_identical_for_all_t1`
  - `test_affine_preserved`
  - `test_filename_has_hash`
  - `test_size_guard_raises`
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS. Run `python scripts/export_web.py`. Record each file's size in `docs/performance.md`.
- [ ] **Step 5:** Commit: `feat(pipeline): web display export`.

---

## Phase B: the app

Every screen task ends with the same design gate. Run it from the repo root against `npm run preview` (`http://localhost:4173/neurolens/`):

```bash
S=~/.claude/skills/design-taste-frontend
node $S/scripts/lint.mjs --app src
node $S/scripts/inspect.mjs --app "http://localhost:4173/neurolens/#/<route>"
```

The task passes when there are 0 FAIL at 1440, 768 and 390. Every WARN is either fixed or defended in one sentence in the commit body. Open every screenshot, then answer the seven critique questions from `references/app-screens.md` §2.7 in `docs/design-notes.md`. Fix the worst three, and do at most three rounds.

### Task 7: App foundation

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css` (the sheet's tokens plus the overlay hues and the accent), `src/styles/app.css` (copied from the skill's `assets/app.css`), `src/vendor/charts.js` (copied from the skill's `assets/charts.js`), `public/fonts/*.woff2` (Public Sans 400/500/600/700 and IBM Plex Mono 400, Latin subset), `src/lib/router.ts`, `src/lib/manifest.ts`, `src/lib/metrics.ts`, `src/lib/manifest.test.ts`, `playwright.config.ts`

**Interfaces:**
- Produces:
  - `type WebAsset` (as in Task 6's record, camelCase).
  - `loadWebManifest(): Promise<WebAsset[]>`, which fetches `${import.meta.env.BASE_URL}data/manifest.json`.
  - `BASELINE_ID`.
  - `comparisonScans(assets: WebAsset[]): WebAsset[]`, sorted noise, then thickness, then INU.
  - `changedCondition(a: WebAsset): 'noise' | 'thickness' | 'inu' | null`.
  - `useRoute(): Route`, with `type Route = 'explore' | 'quality' | 'findings' | 'about' | 'report'` and a default of `'explore'`.
  - `metrics: MetricRow[]`, a build-time `import` of `results/metrics.json`, so it costs no fetch.
  - `formatMetric(v: number | null, digits: number): string`, which returns `'—'` for null.

- [ ] **Step 1:** Write `src/lib/manifest.test.ts`:
  - `comparisonScans excludes T2, PD, baseline and subject models`
  - `changedCondition(t1_s03_n00_i00) === 'thickness'`
  - `changedCondition(t1_s01_n03_i20) === null` (two conditions changed)
  - `formatMetric(null, 2) === '—'`
  - `formatMetric(0, 2) === '0.00'`
- [ ] **Step 2:** Run `npx vitest run`. Expected: FAIL.
- [ ] **Step 3:** Scaffold with `npm create vite@latest . -- --template react-ts` into the existing repo, keeping the existing files. Add Vitest and Playwright. Pin NiiVue and nvreact exactly. Fonts are self-hosted with `font-display: swap` and `<link rel=preload>` for Public Sans 400. Don't use Google Fonts at runtime.
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS. Run `npm run build`. Expected: success, with `dist/` asset URLs prefixed `/neurolens/`.
- [ ] **Step 5:** Commit: `feat(app): foundation, tokens, manifest and metrics libs`.

### Task 8: Shell

**Files:**
- Create: `src/components/Shell.tsx`, `src/components/ProductMark.tsx` (an SVG monogram drawn from the three-plane crosshair idea, in the accent), `src/components/CitationFooter.tsx`, `src/pages/*.tsx` (stubs with an h1 and the one-line finding slot)

**Interfaces:**
- Produces:
  - `<Shell route={Route}>{children}</Shell>`. This is an icon rail 55 px wide with the product mark at the top and four destinations: Explore Brain, Quality Lab, Findings, About & Methods. Each icon is a 16 px outline with a tooltip and an `aria-label`. The active item is a 1px accent bar on the rail's border, as wide as the icon.
  - On a phone, the rail becomes a bottom bar with short labels.
  - `<CitationFooter />` carries the "Simulated normal-brain MRI from BrainWeb" line, the short citation list linking to `DATA_TERMS.md` on GitHub, and the authorship line.

- [ ] **Step 1:** Write Playwright test `tests/e2e/shell.spec.ts`:
  - each hash route renders its h1
  - refreshing on `#/findings` stays on Findings (NFR-08)
  - at 390 px the rail is not visible and the bottom bar is
  - every page has `CitationFooter` text containing "BrainWeb"
- [ ] **Step 2:** Run `npx playwright test shell`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use the "simulated normal-brain MRI" status line in the header (NFR-05).
- [ ] **Step 4:** Run the test. Expected: PASS. Then run the **design gate** on every route.
- [ ] **Step 5:** Commit: `feat(app): shell with icon rail, product mark, citation footer`.

### Task 9: Explore Brain (P0: FR-101–106 and FR-201–204)

**Files:**
- Create: `src/components/MriViewer.tsx`, `src/components/TissueControls.tsx`, `src/components/ScanMetadata.tsx`, `src/components/ViewerState.tsx` (loading, error and no-WebGL states), `src/lib/webgl.ts`, `src/pages/Explore.tsx` (lazy route), `tests/e2e/explore.spec.ts`

**Interfaces:**
- Consumes: Tasks 7–8.
- Produces:
  - `<MriViewer volumes={NvVolume[]} sliceType={'multiplanar'|'axial'|'coronal'|'sagittal'} calMin calMax onLocation={(mm: [number,number,number], value: number|null) => void} />`, built on `@niivue/nvreact` `NvViewer`. `NvVolume` is nvreact's volume descriptor: `{url, colormap, calMin, calMax, opacity}`.
  - `hasWebGL2(): boolean`.
  - `<TissueControls value={{gm,wm,csf: boolean, opacity: number}} onChange />`.
  - `<ScanMetadata asset={WebAsset} />`.
- Explore Brain shows:
  - The Baseline Scan in multiplanar view with orientation labels.
  - The crosshair position in mm and the voxel value, in Plex Mono.
  - The Fuzzy Tissue Map overlays for GM, WM and CSF, each a single-hue colormap with a threshold of 0.05 (calMin), plus a legend and an opacity slider.
  - Brightness and contrast via calMin and calMax, with a Reset button.
  - Keyboard slice navigation plus a slider for each plane (FR-103).
  - Before the overlays are attached, a check that each overlay's grid and affine equal the Baseline Scan's. On a mismatch, show "Tissue Map does not line up with this Scan" and don't draw it (FR-204, AC-10).
  - Phone: one plane at a time, with a plane selector.

- [ ] **Step 1:** Write `tests/e2e/explore.spec.ts`:
  - AC-01: the canvas is non-blank (sample pixel variance > 0) and the metadata text shows `181 × 217 × 181` and `1.00 × 1.00 × 1.00 mm`
  - AC-02: pressing ArrowUp in the axial plane changes the displayed z (mm) by +1.0
  - AC-03: changing contrast and then pressing Reset restores the initial calMin and calMax text
  - AC-04: toggling GM shows a legend entry "Gray matter" and the opacity slider is enabled
  - AC-10: with a route-mocked overlay manifest entry whose `spacingMm` is `[2,2,2]`, the mismatch message appears and no overlay is drawn
  - AC-13: with the scan URL aborted via `page.route`, an inline error with a Retry button appears, and the page has no uncaught error
  - Review Focus 2: after Retry succeeds, the canvas renders
  - Review Focus 4: with `HTMLCanvasElement.prototype.getContext` stubbed to return null for `webgl2`, the fallback text appears and the Findings link still works
- [ ] **Step 2:** Run `npx playwright test explore`. Expected: FAIL.
- [ ] **Step 3:** Implement. Load NiiVue only through `React.lazy` on this route. Register a single-hue colormap for each overlay with nvreact's colormap API, checked in the docs. The AC-05 label check lives in the Python tests (Task 3) and in the legend copy: label 1 is CSF, 2 is Gray matter, 3 is White matter, and the rest are "other tissue", never shown as brain.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/explore`.
- [ ] **Step 5:** Commit: `feat(app): Explore Brain viewer with tissue overlays`.

### Task 10: Quality Lab (P0: FR-301–307)

**Files:**
- Create: `src/components/ComparisonPair.tsx`, `src/components/ComparisonSelector.tsx`, `src/components/NoiseLadder.tsx`, `src/components/MetricReadout.tsx`, `src/lib/latest.ts`, `src/pages/QualityLab.tsx`, `src/lib/latest.test.ts`, `tests/e2e/quality.spec.ts`

**Interfaces:**
- Consumes: Tasks 7 and 9.
- Produces:
  - `latestOnly<T>(): (p: Promise<T>) => Promise<T | typeof STALE>`, which guards against responses arriving out of order.
  - `<ComparisonPair baseline={WebAsset} comparison={WebAsset} plane />`. This is two nvreact viewers in one `NvScene`, linked with `scene.setBroadcasting(true, { crosshair: true, '2d': true })`, with the same fixed calMin and calMax from the web manifest (FR-310). Check the option names in the docs.
  - `<ComparisonSelector assets onSelect />`. It lists only `comparisonScans(...)`, grouped by Imaging Condition. Each entry shows its settings and what changed (FR-305). Anything not in the manifest is disabled with "Not downloaded" (AC-11).
  - `<NoiseLadder rows={MetricRow[]} crop />`, the signature element.
  - `<MetricReadout row={MetricRow} />`, showing CNR, NRMSE and the voxel counts with a dash for null and the status in words.
- Layout:
  - The title row reads "Quality Lab" with a one-line finding taken from `metrics` (for example, CNR at 9% noise compared with the Baseline Scan, with both numbers shown).
  - The Noise Ladder comes first, about 280 px tall.
  - Then the ComparisonPair, with the plane selector and Reset in one control row.
  - Then the MetricReadout.
  - On a phone, a toggle swaps Baseline and Comparison in **one** canvas.

- [ ] **Step 1:** Write `src/lib/latest.test.ts` (`resolves only the most recent promise`). Write `tests/e2e/quality.spec.ts`:
  - AC-08: selecting 5% noise loads `t1_s01_n05_i00`, and the settings line reads "T1 · 1 mm · noise 5% · INU 0%" with "noise" marked as changed
  - AC-09: with 3 mm selected, moving the crosshair to z = +12.0 mm in the Baseline Scan shows z = +12.0 mm in the Comparison Scan, and the Comparison spacing text reads `3.00 mm`
  - AC-11: an entry not in the manifest is disabled with "Not downloaded"
  - AC-07: choosing the Baseline Scan itself shows NRMSE `0.000`
  - Review Focus 1: select 3% and then 9% within 50 ms while the 3% response is delayed by 800 ms; the final readout is 9%
  - Review Focus 3: at 390 px only one `canvas` exists
  - Reset restores 0% noise and the axial plane at the centre slice
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. Lazy-load each Comparison Scan, and prefetch it on pointerenter or focus of its selector entry. Draw the Noise Ladder crops from the display copies at one fixed axial slice (z = 0 mm), using the shared window.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/quality`.
- [ ] **Step 5:** Commit: `feat(app): Quality Lab with linked comparison and Noise Ladder`.

### Task 11: Findings (P0: FR-401–403 and FR-306)

**Files:**
- Create: `src/components/charts/BarChart.tsx` (a wrapper around `Charts.bars` from `src/vendor/charts.js`), `src/components/MetricsTable.tsx`, `src/pages/Findings.tsx`, `src/components/charts/BarChart.test.tsx`, `tests/e2e/findings.spec.ts`

**Interfaces:**
- Consumes: Task 7 (`metrics`, `formatMetric`) and Task 10 (`NoiseLadder`).
- Produces: `<BarChart labels={string[]} values={(number|null)[]} highlight? format title />`. A null value draws no bar. Noise levels are discrete conditions, so they are categorical bars, never a line.
- Content, in reading order:
  1. The h1 "Findings", with the one-line finding computed from the data.
  2. The Noise Ladder.
  3. CNR versus noise, as bars.
  4. NRMSE versus noise, as bars.
  5. Thickness: CNR and pure-voxel counts per thickness, as bars, with the note "NRMSE not applicable: would require resampling".
  6. INU 0 versus 20.
  7. The metrics table: right-aligned tabular figures, a dash for null, and the status in words.
  8. A limitations block (pre-registration § "Limitations").
  9. The H1–H3 outcomes in plain words, stated as supported or not supported by these numbers, with no significance claims.
- Prose is in Public Sans at 16 px with a measure of 65–72 characters. It's a reading screen, so the 13 px app body doesn't apply to prose.

- [ ] **Step 1:** Write the tests:
  - `BarChart.test.tsx`: with `values [1, null, 3]`, two `rect` bars are drawn and the second slot has none (AC-14, Review Focus 5)
  - `findings.spec.ts` AC-14: every plotted value's `aria-label` text equals the matching `results/metrics.json` value, formatted to the same digits
  - `findings.spec.ts`: a thickness row shows "—" for NRMSE
  - `findings.spec.ts` AC-17: the page contains "simulated" and contains no "diagnos", "detect" or "patient" (except inside the sentence "no patients")
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. Every number on the page comes from `metrics`. Don't type any number into the copy.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/findings`.
- [ ] **Step 5:** Commit: `feat(app): Findings from pre-registered results`.

### Task 12: About & Methods (P0: FR-404, FR-405 and FR-206)

**Files:**
- Create: `src/pages/About.tsx`, `src/content/about.md` (imported as raw text and rendered with a minimal markdown-to-JSX function, so no markdown library is needed), `tests/e2e/about.spec.ts`

**Content:**
- What a voxel is, what the three planes are, and how T1, T2 and PD differ.
- What GM, WM and CSF are, with one function of each (FR-206).
- What noise, slice thickness and INU do to an image.
- How CNR and NRMSE are defined, with the formulas from R1 and R2.
- The method summary and how to reproduce the analysis (the commands from Tasks 2–6).
- The Alzheimer's research context, kept clearly separate from these simulated normal-brain results (FR-403).
- The authorship line, `DATA_TERMS.md` citations in full, and a link to the source repo.
- Answers to the SRS §13 questions, written for a 10th-grade reader.

- [ ] **Step 1:** Write `about.spec.ts`:
  - all six BrainWeb citations render
  - the authorship line renders exactly
  - the formulas are present as text
  - the links to the GitHub repo and `DATA_TERMS.md` resolve (status 200 via `request.get`)
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Write the content and the page.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/about`.
- [ ] **Step 5:** Commit: `feat(app): About & Methods`.

---

## Phase C: P1 and P2

### Task 13: P1 extras

**Files:**
- Modify: `src/pages/Explore.tsx`, `src/pages/QualityLab.tsx`, `src/pages/Findings.tsx`
- Create: `src/components/ModalitySwitch.tsx`, `src/components/TissueVolumes.tsx`, `src/components/WipeCompare.tsx`, `src/lib/csv.ts` with `src/lib/csv.test.ts`, `tests/e2e/p1.spec.ts`

**Scope:**
- **FR-107:** zoom and pan in Explore and the Quality Lab using NiiVue's built-in 2D pan/zoom. In the Quality Lab, zoom and pan stay synced through the `'2d'` sync option, and the crosshair position is kept.
- **FR-108:** a Modality switch for T1, T2 and PD in Explore only, each with a two-sentence explanation of its contrast.
- **FR-205:** Tissue Volumes in mL and as a percentage of GM+WM+CSF, from `results/tissue_volumes.json`, under the viewer.
- **FR-308:** 1% and 7% noise, 5 mm and 9 mm thickness, and 20% INU appear automatically in the selector, because they're in the manifest.
- **FR-309:** a before/after wipe in the Quality Lab. One canvas shows the Comparison Scan with the Baseline Scan clipped from the left by the wipe position. This uses NiiVue's two-volume blend if the docs confirm it supports this; otherwise it's a toggle.
- **FR-310:** the shared window is already enforced. Add the label "Same display window for both Scans".
- **FR-406:** a "Download CSV" control on Findings, built from `metrics` with a blank cell for null.

- [ ] **Step 1:** Write the tests:
  - `csv.test.ts`: `toCsv` writes null as an empty cell and its header equals the SRS §7 field list exactly
  - `p1.spec.ts`: zooming the Baseline pane zooms the Comparison pane and leaves the crosshair mm text unchanged;
  - `p1.spec.ts`: the T2 explanation appears when T2 is chosen; the Tissue Volume GM text equals `tissue_volumes.json` to one decimal; the downloaded CSV's bytes equal `results/metrics.csv`
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on the three changed routes.
- [ ] **Step 5:** Commit: `feat(app): P1 modality switch, tissue volumes, wipe, CSV`.

### Task 14: Browser Approximations and 3D view (P2: FR-311 and FR-109)

**Files:**
- Create: `src/lib/approximate.ts`, `src/lib/approximate.test.ts`, `src/components/ApproximationPanel.tsx`
- Modify: `src/pages/QualityLab.tsx`, `src/pages/Explore.tsx`

**Interfaces:**
- `addRicianNoise(data: Float32Array, sigma: number, seed: number): Float32Array`. It adds Gaussian noise to a real and an imaginary channel and takes the magnitude, using a seeded mulberry32 RNG. `sigma` is the percentage of the Baseline Scan's WM median, matching BrainWeb's T1 definition.
- `gaussianBlurZ(data, shape, fwhmMm, spacingMm): Float32Array`, separable along z only.
- `applyInu(data, shape, pct: number): Float32Array`, a smooth multiplicative field of `1 + pct/100 · sin(π·x/X)·sin(π·y/Y)` (stated as approximate).

**Rules:**
- The panel heading is "Browser Approximation", and every pane showing one carries "Approximation made in your browser, not a BrainWeb simulation".
- Results never appear on Findings.
- The work runs in a Web Worker so the UI stays responsive.
- The 3D view (FR-109) is a "3D" option in Explore's plane selector using NiiVue's render slice type. It's desktop only.

- [ ] **Step 1:** Write `approximate.test.ts`:
  - same seed gives identical output
  - `addRicianNoise(x, 0, s)` equals `x`
  - `applyInu(ones, shape, 0)` equals `ones`
  - `gaussianBlurZ` preserves the sum within 1e-3 relative
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/quality` and `#/explore`.
- [ ] **Step 5:** Commit: `feat(app): Browser Approximations and 3D view`.

### Task 15: Additional Anatomical Models (P2)

**Files:**
- Modify: `pipeline/export_web.py`, `src/pages/Explore.tsx`
- Create: `src/components/ModelSwitch.tsx`, `src/lib/labels.ts`, `src/lib/labels.test.ts`

**Scope:**
- Download and convert the P2 Assets. **Ask before the download run**, the same way as Task 2 Step 6.
- Export the four subjects. Each subject's T1 is on its own 1 mm grid. Its 0.5 mm Tissue Maps are drawn as overlays, which NiiVue resamples onto the background grid. Check that in the docs.
- The legend follows each model's label scheme through `labelScheme(model): Record<number,string>`. Standard has 10 labels, 0–9, and subjects have 12, 0–11.
- When a non-Standard Model is selected, Explore shows "Experiments use the Standard Model only", and the Quality Lab link stays on the Standard Model.
- Cite Aubert-Broche 2006 on the page whenever a subject model is shown.

- [ ] **Step 1:** Write `labels.test.ts`: `labelScheme('standard')[8] === 'Glial matter'`; `labelScheme('subject04')[8] === 'Vessels'`; `labelScheme('subject04')` has no 'Glial matter'.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/explore`.
- [ ] **Step 5:** Commit: `feat: four additional Anatomical Models in Explore Brain`.

### Task 16: Atlas gate and report (P2: FR-207 and FR-408)

**Files:**
- Create: `pipeline/atlas.py`, `scripts/verify_atlas.py`, `tests/python/test_atlas.py`, `src/pages/Report.tsx`, `src/styles/print.css`

**Interfaces:**
- `gate_geometry(atlas_img, standard_img) -> bool`. The shape and affine must be equal within 1e-4.
- `gate_overlap(atlas_labels, cortical_ids: set[int], discrete) -> float`, the fraction of cortical atlas voxels in labels {2, 3}.
- `run_gates(...) -> dict`. It writes `results/atlas_gate.json` with `{geometry, overlap, threshold: 0.85, visual: "pending", shipped}`.
- **Visual gate:** save three orthogonal overlays to `results/figures/atlas_check_{axial,coronal,sagittal}.png` using matplotlib, which is added to requirements only for this task. Open each one and record `visual: "pass"` or `"fail"` with a sentence.
- **AAL3:** download the 1 mm file from https://www.gin.cnrs.fr/en/tools/aal/ by hand, or by script if the page allows plain GET. **Ask first.** Cortical ids are those whose AAL3 names aren't cerebellar, vermis, thalamic or basal-ganglia labels, listed in `pipeline/atlas.py` from the AAL3 label file.
- **If shipped:** an "Approximate region (AAL3 atlas)" overlay on the Standard Model only, with a hover readout of the region name, and an About & Methods paragraph on the hippocampus and Alzheimer's context (no disease claims).
- **If not shipped:** About & Methods reports "attempted, alignment insufficient" with the measured overlap.
- **Report (FR-408):** `#/report` is a printable page of the question, methods, metrics table, the two noise bar charts, Noise Ladder crops, limitations and citations. `print.css` sets A4 and US Letter page breaks.

- [ ] **Step 1:** Write the tests: `test_gate_geometry_rejects_shifted_affine`; `test_gate_overlap_known` (4 of 5 cortical voxels in GM/WM gives 0.8, which fails 0.85).
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. Run the gates. Record the outcome. Implement the report page.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then the design gate on `#/report`, plus a Playwright `page.pdf()` smoke test that produces 2–4 pages.
- [ ] **Step 5:** Commit: `feat: atlas alignment gate (R7) and printable report`.

---

## Phase D: ship

### Task 17: Performance and design gate (whole app)

**Files:**
- Create: `tests/e2e/perf.spec.ts`, `scripts/check_dist.mjs`, `docs/performance.md`

**Rules:**
- `check_dist.mjs` fails if:
  - any `dist/assets/*.js` reachable from the Findings route totals more than 120 KB gzip, or that route pulls in a NiiVue chunk
  - any `dist/data/*` file is over 12 MB
  - any `.mnc` file is present
- `perf.spec.ts` uses CDP `Network.emulateNetworkConditions` at 20 Mbps down and 40 ms latency, with a cold cache. It measures from navigation to the first non-blank Baseline canvas on `#/explore` and asserts ≤ 3000 ms. It writes the measured number to `docs/performance.md`.
- Netlify headers for the site, written in Task 18: `/neurolens/data/*` and `/neurolens/assets/*` get `Cache-Control: public, max-age=31536000, immutable`.

- [ ] **Step 1:** Write both checks. Run them. Expected: FAIL or PASS as found. Record the results.
- [ ] **Step 2:** Fix until both pass. Options, in order: lazy routes, smaller display copies (crop the empty background to the Brain Mask's bounding box plus a 10 mm margin while preserving the affine), and prefetch on intent.
- [ ] **Step 3:** Run the full design gate on all six routes. Run the `web-design-guidelines` skill review over `src/` and fix all accessibility findings: focus visible, labels, contrast ≥ 4.5:1, keyboard paths (AC-16).
- [ ] **Step 4:** Run `npx vitest run && npx playwright test && pytest`. Expected: all PASS.
- [ ] **Step 5:** AC-18 reproduction. In a fresh clone in the scratchpad, follow the README: install, `download_brainweb.py` (reusing `data/raw` by copying it in; no new requests), `convert_minc.py`, then `analyze_quality.py`. Assert that every value in the new `results/metrics.json` equals the committed one within 1e-6. Record the result in `docs/performance.md`.
- [ ] **Step 6:** Commit: `perf: budgets enforced; design and a11y gate`.

### Task 18: Deploy to aarushghadia.com

**Files:**
- Website repo (`../AarushGhadia.com`): `app/public/neurolens/**` (the copied `dist/`), `app/src/data/research.ts` (a new entry), `app/public/home/thumbs/neurolens.webp` (480×480, a Noise Ladder crop with no text), `app/public/_headers` or `netlify.toml` headers (Task 17's cache rule)

- [ ] **Step 1:** Run `npm run build && node scripts/check_dist.mjs`, then copy `dist/` to `../AarushGhadia.com/app/public/neurolens/`.
- [ ] **Step 2:** Add the `research.ts` entry following `03-BUILD-SPEC.md`. Its text is truthful: "An interactive lab for simulated brain MRI image quality, built with an AI coding assistant." Generate the thumbnail.
- [ ] **Step 3:** In the site repo, run `cd app && npm install && npm run build`, then serve `app/dist` and run Playwright against `http://localhost:4173/neurolens/` (the shell, explore and findings specs). Expected: PASS.
- [ ] **Step 4:** **Ask the user** before committing and pushing the website repo. After approval, push with the `gh auth switch` method in `06-DEPLOY-AND-OPERATIONS.md`. Check that the newest deploy is `state: ready`, open `https://aarushghadia.com/neurolens/`, and run the e2e smoke tests against the live URL.
- [ ] **Step 5:** Commit any NeuroLens-side changes with the message `chore: deploy`. Record the live performance number in `docs/performance.md`.

### Task 19: Poster, video, README and study guide (FR-407, deliverables)

**Files:**
- Create: `README.md`, `docs/poster/poster.html` (print to `docs/poster/poster.pdf`), `tests/e2e/demo-video.spec.ts` (writes `docs/video/neurolens-demo.webm`), `docs/study-guide.md`

**Scope:**
- **README:** what NeuroLens is, the live link, the authorship line, how to reproduce (Tasks 2–6 commands), the citations, the license (MIT for code; data under `DATA_TERMS.md`).
- **Poster:** one page, built with the **page** run of design-taste-frontend (the poster is read, not worked in), sharing the app's palette and type. Its images are real BrainWeb slices and the Noise Ladder, its charts come from `metrics`, and it carries the citations. Gate: `inspect.mjs` 0 FAIL on `poster.html`.
- **Video:** a scripted Playwright walk-through (Explore, then overlays, then the Quality Lab at 9%, then Findings) at 1440×900, about 2 minutes, with captions as on-page text overlays. No voiceover. Aarush may record one himself.
- **Study guide:** a 10th-grade explanation of every SRS §13 question and of each pre-registration rule, plus "questions a reviewer may ask" with honest answers, including "What did you build versus the AI?"

- [ ] **Step 1:** Write `demo-video.spec.ts` with `video: { mode: 'on', size: { width: 1440, height: 900 } }`. Assert each step's h1 is visible.
- [ ] **Step 2:** Run it. Expected: PASS, and the `.webm` exists.
- [ ] **Step 3:** Write the README, poster and study guide. Run the poster design gate.
- [ ] **Step 4:** Commit: `docs: README, poster, demo video, study guide`. Push.
