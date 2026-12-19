# Decisions log

Every judgment call made while building NeuroLens, in order, each with what it costs if wrong. These are the `Ruling:` and deferred-minor lines from the build ledger (git-ignored), copied here so they are public and permanent. Plan: `docs/superpowers/plans/2026-12-18-neurolens.md`.

## Rulings

- Setup: Ruling: work on branch build/neurolens-v1 (not main), pushed per standing approval — skill forbids implementing on main without consent; merging to main is asked at the end — cost if wrong: one extra merge step.
- Setup: Ruling: Python 3.13 venv (.venv) instead of plan's 3.12 — only 3.13 is installed; NiBabel/NumPy support it — cost if wrong: pin a different interpreter later.
- Task 2: steps 1-5 done (commit edb0ddf); step 6 (real download) awaits user approval. Ruling: run Task 4 (pure functions) and Task 3 steps 1-3 before asking, so the stop costs no time — cost if wrong: none.
- Task 3: steps 1-3 done (commit ab13908); step 4 needs real data. Ruling: test_validate_flags_singular_affine uses a rank-deficient affine — nibabel refuses an all-zero affine at construction — cost if wrong: none.
- Task 5: Ruling: plan said 11 rows; the inventory yields 10 (self + 5 noise + 3 thickness + 1 INU) — plan miscount — cost if wrong: none.
- Task 6: Ruling: shared scan scale uses pooled P0.5/P99.9 over whole arrays (not the Brain Mask bbox) — keeps scalp/fat unclipped so hover values outside the brain stay correct — cost if wrong: slightly coarser 8-bit step (~4.7 units).
- Task 6: Ruling: tissue overlays load on demand (off at first paint) so the first-slice budget covers the Baseline only — cost if wrong: a short delay when first toggling an overlay.
- Task 7: Ruling: build script uses 'tsc --noEmit -p .' not 'tsc -b' (single tsconfig, no project refs) — cost if wrong: none. Ruling: WM overlay #8db4ff kept distinct from accent #4a8ad6 — cost if wrong: retune hue.
- Task 8: design gate 0 FAIL; WARNs hero-void/unused-canvas/blank-gap are empty stub pages (filled by Tasks 9-12); mono WARN is the style's figure decision. Ruling: added 'unknown route falls back to Explore' and aria-current e2e tests beyond brief — cost: none.
- Task 9: Ruling: NiiVue used directly (@niivue/niivue/webgl2) via own MriViewer wrapper instead of nvreact NvViewer — NvViewer hides the instance needed for keyboard stepping, slider mm and broadcastTo; ADR-0002 addendum — cost if wrong: re-wrap later, API identical underneath.
- Task 9: Ruling: web manifest now records each Asset's affine (export_web + test) so FR-204 compares grid position, not just size/spacing — cost if wrong: none.
- Task 9: Ruling: page file is src/pages/ExplorePage.tsx (Task 8 stub name), not Explore.tsx — cost: none.
- Task 9: Ruling: Brightness/Contrast map to window centre shift and width % around the shared export window; Reset restores it — cost if wrong: retune ranges.
- Task 10: Ruling: default Comparison Scan is 9% noise (not the Baseline itself) and Reset returns to it — the first view should show the effect the finding line states; brief's "Reset restores 0% noise" read as "restores the default" — cost if wrong: one constant.
- Task 10: Ruling: Noise Ladder crops pre-rendered by the pipeline (pipeline/ladder.py, 6 PNGs, 24 KB) from full-precision processed Scans with the Baseline window opened 25% at the top, not decoded in-browser from display copies — speed; picture only, never measured — cost if wrong: none.
- Task 10: Ruling: latestOnly/latest.ts not created — MriViewer's serialised reconcile queue plus a post-load staleness check covers out-of-order loads; Review Focus 1 e2e test proves it — cost if wrong: add helper later.
- Task 10: Ruling: two NiiVue instances linked with broadcastTo({crosshair, '2d'}) both ways; the comparison viewer does not snap to voxel centres so a 3 mm Scan follows the Baseline's exact mm — cost if wrong: none.
- Task 10: Ruling: selector includes "Baseline itself (self-check)" for AC-07 — cost: none.
- Task 11: Ruling: charts are an own React SVG BarChart (src/components/charts/BarChart.tsx) following charts.js rules, not a wrapper around charts.js — testable in jsdom (null → no bar), no imperative DOM; src/vendor/charts.js removed — cost if wrong: none.
- Task 11: Ruling: thickness panel shows pure GM+WM tissue volume (mL = voxels × thickness mm³ /1000) beside raw counts in the table — raw counts fall partly because thick grids have fewer voxels; volume is the fair comparison; H2 judged on both counts and volume — cost if wrong: copy change.
- Task 11: Ruling: footer reworded to "Every image is simulated and no patients were scanned" so AC-17's "no patients" exception holds — cost: none.
- Task 12: Ruling: citations and authorship line rendered from the page component (not about.md) so they carry stable ids for tests and stay identical to DATA_TERMS.md — cost: none.
- Task 12: Ruling: SRS §13 question "what would he like to extend with ML at PRIMES" deliberately NOT answered on the site — it is Aarush's own answer for his application — cost: none.
- Task 12: Ruling: live-link e2e runs on desktop only and skips on GitHub 429; link existence verified with `gh api` (repo public, DATA_TERMS.md present on main) — cost if wrong: a dead link not caught in CI.
- Task 13: Ruling: wipe (FR-309) built as two linked canvases stacked in one cell with CSS clip-path on the Baseline, not a NiiVue blend — NiiVue 1.0 docs show no wipe/blend primitive; clip-path also clips hit-testing so clicks right of the line reach the Comparison viewer — cost if wrong: none visible (pixel-aligned because both share grid, canvas size and synced 2D pan/zoom).
- Task 13: Ruling: wipe offered only when gridMismatch(baseline, comparison) is null (noise, INU); disabled with a stated reason for thick-slice Scans, whose coronal/sagittal field of view differs by ~1 mm — cost if wrong: one less view for thickness, side by side remains.
- Task 13: Ruling: no wipe on phones — phone stays single-canvas (Review Focus 3); its Baseline/Comparison toggle is the brief's fallback — cost: none.
- Task 13: Ruling: CSV served as a data: URI built by toCsv from bundled metrics; float columns (cnr, nrmse) written Python-style (0.0) so bytes equal results/metrics.csv — cost if wrong: test catches drift.
- Task 13: Ruling: Explore hint corrected — with secondaryDragMode pan, NiiVue's wheel zooms (docs: "If either drag mode is pan … the wheel zooms"), so "scroll moves slices" was wrong since Task 8 — cost: none.
- Task 13: Ruling: modality switch keeps one window logic (brightness/contrast relative to each Scan's own shared window); tissue maps stay valid for T2/PD (same grid, checked by gridMismatch on the active Scan).
- Task 13: Ruling: chart and pane-label text 13px on phones (tiny-text WARN) — cost: none.
- Task 14: Ruling: approximation output is a float32 NIfTI written by src/lib/nifti.ts (source header kept for geometry) and loaded via a blob: URL named approximation.nii — NiiVue picks the reader from `name` (docs), so no NiiVue internals are touched — cost if wrong: none.
- Task 14: Ruling: worker fetches the Baseline display copy and the WM Fuzzy Tissue Map itself (HTTP cached) and takes sigma = pct/100 × median(Baseline where WM ≥ 0.9), the R1 WM region — computed on the 8-bit display copy in real units; acceptable for an approximation — cost: sigma differs slightly from full-precision.
- Task 14: Ruling: approximations live in the Quality Lab's Comparison pane (wipe allowed: same grid) rather than a separate viewer; MetricReadout replaced by "Not measured"; chart highlight cleared — cost: none.
- Task 14: Ruling: blur keeps the 1 mm grid (stated in the label "grid stays 1 mm"); gaussianBlurZ renormalises weights per source voxel so the total is kept exactly.
- Task 14: Ruling: 3D opens with one clip plane [0.1, 180, 20] and clipPlaneColor alpha −0.05 (cut surface shaded, no sheet) so the brain shows rather than the scalp/face; a 3-plane cutaway was tried and rejected (artifacts, wrong side) — cost: cosmetic.
- Task 14: Ruling: e2e waits for the viewers before asking for an approximation and allows 30 s — on software GL the worker competes with two loading viewers (measured 1.6 s when idle) — cost: a slow regression would hide under 30 s.
- Task 16: Ruling: shipping is decided by record_visual() after the three overlays are looked at — run_gates always writes shipped:false with visual:"pending" — cost: none.
- Task 16: Ruling: cortical ids exclude AAL3 names starting Cerebellum, Vermis, Thal, Caudate, Putamen, Pallidum, N_Acc, VTA, SN_, Red_N, LC_, Raphe; hippocampus and amygdala stay (gray matter in BrainWeb) — cost if wrong: overlap figure shifts slightly.
- Task 16: Ruling: report title shortened to "NeuroLens: MRI quality report" (two-line rule at 390px); Question/Method and Limitations/Citations side by side on wide screens only.
- Task 16: Ruling: gate_geometry compares grids after nib.as_closest_canonical on both (BrainWeb conversions store z,y,x; AAL3 x,y,z) — a transpose/flip is lossless, not the resampling R7 forbids; tested both ways — cost if wrong: none (raw-affine compare would fail on storage order alone).
- Task 15: Ruling: subject fuzzy maps fail nibabel (trailing 'rootvariable' scalar declared at EOF) — load_real pads 8 zero bytes and rereads from memory; image bytes untouched, validate passes on all 20 — cost if wrong: a subject map misread (visual overlay check on subj04 shows GM on cortex).
- Task 15: Ruling: plan said ship 0.5 mm maps for NiiVue to resample — shipped them 2x2x2-averaged to 1 mm instead (exact for fractions, ~1.5 MB each instead of ~8x) — cost if wrong: slightly blockier subject overlays.
- Task 15: Ruling: subject T1 (181x256x256, start -127.75) cropped to the tissue maps' box → 181x217x181, 5.6 MB — the rest is outside the defined anatomy — cost if wrong: neck/face cut off (none visible in screenshots).
- Task 15: Ruling: FR-204 exact grid kept for the Standard Model; subjects use sameSpace (extents within one voxel) since NiiVue docs: "Every later volume is an overlay: it is resampled onto the background grid" — cost if wrong: a 0.25 mm display offset on subjects.
- Task 15: Ruling: label names verified from the files' own MINC history (mrisim -fuzzy bck:0 … marrow:11) and np.unique (0-11 present), not the website — cost if wrong: one label renamed.
- Task 15: Ruling: about.spec contents-jump flaked once under full-suite load (smooth scroll); test now emulates reduced motion (instant jump) — 3/3 and 2x repeat pass — cost if wrong: smooth-scroll branch untested in e2e.
- Task 17: Ruling: brief says six routes; the router has five (explore, quality, findings, about, report) — gated all five — cost if wrong: none.
- Task 17: Ruling: vite preview serves .nii.gz with Content-Encoding gzip (the browser inflates it, and the throttle counts 7.1 MB); a preview-only plugin now serves them raw with long-cache headers, as Netlify will (Task 18 _headers) — cost if wrong: the perf test measures a server that differs from production.
- Task 17: Ruling: perf test clears the cache but does not disable it (a cold start, while the cache-warming download can still be reused) — cost if wrong: none for a first visit.
- Task 17: Ruling: perf measured as the median of 3 cold loads, each in a fresh context, in its own Playwright project that depends on desktop and phone (runs alone) — single idle samples were 2.83–3.09 s, and inside the full suite it read 5.2 s from CPU contention — cost if wrong: a borderline regression hidden by the median (all 3 raw runs are written to docs/performance.json).
- Task 17: Ruling: the brief's crop option was rejected: the brain box + 10 mm saves only 12% and cuts the scalp; the head fills the grid, so no air-only crop exists. Instead: warmed bytes are passed to NiiVue as a blob URL, and display copies use gzip level 9 (3.99 → 3.83 MB) — cost if wrong: none.
- Task 18: Ruling: the brief's cache rule "/neurolens/data/* immutable" would freeze manifest.json and ladder.json (fixed names), so after an update returning visitors would load deleted hashed files — immutable is applied only to hashed paths (assets/*, data/ladder/*, data/*.nii.gz); *.nii.gz also gets Content-Type application/octet-stream — cost if wrong: one extra revalidation for manifest.json per visit.
- Task 19: Ruling: demo-video spec runs only with DEMO_VIDEO=1 (it takes 2+ minutes and writes a committed file) — cost if wrong: the video can drift from the app until someone re-records it.
- Task 19: Ruling: the study guide does not answer the SRS "what would you like to learn with ML at PRIMES" question for Aarush; it lists directions for him to choose from — it must be his own words (SRS §14).
- Task 19: Ruling: the poster is generated (scripts/build_poster.py from results/metrics.json, atlas_gate.json, tissue_volumes.json; images by scripts/build_poster_images.py; PDF by scripts/print_poster.mjs as one 1440 × 5401 px page) so no figure is hand-typed — cost if wrong: none beyond three small scripts.
- Final: Ruling: no WebKit Playwright project — WebKit is not installed and installing it is a new external download (ask-first); context loss is tested in Chromium via WEBGL_lose_context instead — cost if wrong: an iOS-only WebGL bug ships untested; ask the user whether to add WebKit.
- Final: Ruling: copy fixes to README, poster, study guide and preregistration Deviations (findings 4, 5) are verified by regenerating the poster from results and checking each changed figure against results/metrics.json, not by a unit test — a test of prose would assert the prose — cost if wrong: a wording slip in docs.
- Final: Ruling: no loseContext() in the viewer's unmount cleanup — under React StrictMode (dev) the effect re-runs on the same canvas, whose context would then be dead; contexts are freed by GC on unmount — cost if wrong: on iOS, many quick route changes could hit the live-context limit (the lost-context Retry now recovers).
- Final: Ruling: no separate RED run for the video assertion — a RED run is a 2.5-minute recording of the old cards that would only show the citation was missing, which the reviewer already showed — cost if wrong: none material.
- Final: merged build/neurolens-v1 into main (e1fe77e), pushed. Ruling: this workspace (ledger) is kept, not deleted — HANDOFF and memory point at it and the user asked for records that survive token loss — cost if wrong: a git-ignored folder stays on disk.

## Deferred minor findings (final review), all fixed 2026-12-19

The final review left these 13 minor findings. Each was fixed on 2026-12-19 on branch `fix/deferred-minors`; code fixes have a test that failed first.

- The Review Focus 1 Quality test was weak: 9% was already loaded before the clicks, and nothing checked the slow request happened. **Fixed in de52ae7:** the test ends on a different Scan and waits for the slow request to start and finish. With the race guard removed, it fails.
- The subject viewer's screen-reader label said "no noise", though subjects have no noise setting. **Fixed in 23343cb.**
- A browser without WebGL2 still downloaded the viewer code and the Baseline Scan on Explore. **Fixed in 17dfb9b and 21b3a39** (the page's own warm-up needed the same guard).
- The cut-MINC fallback padded any netCDF file by 8 bytes without checking that the cut lay past the image data. **Fixed in fd5a4f5:** the stored image is read with two different stand-in bytes, and the file is refused if they differ. All 12 real subject maps that use the fallback still match `data/processed`.
- `check_dist.mjs` budgeted only the Findings JavaScript. **Fixed in 34edeb5:** it now also checks About & Methods and Report.
- `docs/performance.md` figures differed from `performance.json`, and the slow first cold load was not stated plainly. **Fixed in ee805f7.**
- HANDOFF.md and the plan quoted the authorship line as "Aarush chose…". **Fixed in ad9dfdc:** they now use the full name.
- The README reproduction steps stopped at P0 and P1. **Fixed in ee805f7:** they now cover the P2 subject models and the manual atlas-gate steps.
- `export_web` deleted the old display copies before writing new ones, so a failure partway left a stale manifest. **Fixed in 181a032:** new copies are written first, the manifest is swapped in whole, and only then are old copies removed.
- The website's `netlify.toml` had no CSP or X-Content-Type-Options for `/neurolens/*`. **Fixed in d08f905** (the policy, tested across the whole app) and in the website repo's `netlify.toml`.
- The Findings verbs ("fell at every step") were typed rather than derived from the data. **Fixed in 4902138:** `change()` and `everyStep()` now choose the words.
- The Noise Ladder pictures had no Retry. **Fixed in ac40724.**
- The `.taste-skill/` subfolders were untracked and not ignored. **Fixed in ad9dfdc:** they are now ignored, and the poster's `direction.json` is tracked.
