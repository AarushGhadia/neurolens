# NeuroLens: handoff

**Read this first in any new session.** Last updated: 2026-12-18, Tasks 1–16 complete; Task 17 in progress (paused at the user's request, see below).

## Where things stand

- **Goal:** NeuroLens is live at `aarushghadia.com/neurolens/` before the UNC PRIMES **priority deadline, 2026-12-31 11:59 PM ET**, with the full SRS scope (P0+P1+P2).
- **Plan:** `docs/superpowers/plans/2026-12-18-neurolens.md` has 19 tasks on a dated schedule. It is being executed natively (superpowers:executing-plans) on branch **`build/neurolens-v1`**, which is pushed to `AarushGhadia/neurolens`.
- **Ledger** (git-ignored, the source of truth for task status, including every ruling): `.superpowers/sdd/2026-12-18-neurolens/progress.md`. Tasks with a `Task N: complete` line are done. Don't redo them; trust `git log` too.
- **Done: Phase A, Tasks 1–6.**
  - 19 BrainWeb files downloaded (all MINC1) and 22 Assets converted and validated.
  - The pre-registered analysis has run, and `results/` is committed and pushed. CNR goes 12.1, 11.0, 7.0, 4.7, 3.5, 2.8 for 0–9% noise. NRMSE goes 0 to 0.121. Thickness CNR is 5.7, 4.5 and 3.4 for 3, 5 and 9 mm. INU 20% gives CNR 7.0. No deviations.
  - Display copies are in `public/data/` (git-ignored). The Baseline Scan is 4.0 MB, and sizes are in `docs/performance.md`.
- **Done: Tasks 7–8.** The React app foundation and the shell (icon rail, citation footer, hash routes, lazy page chunks) are built, and the shell's Playwright tests pass.
- **Done: Tasks 9–10.** Explore Brain (three-plane viewer, tissue overlays, geometry check) and Quality Lab (Noise Ladder, linked comparison pair, metrics, charts) are built. Both pass their e2e tests and the design gate.
- **Done: Task 11.** Findings is built, every number on it comes from `results/metrics.json`, and H1–H3 are judged in code (`src/lib/findings.ts`).
- **Done: Task 12.** About & Methods is built, with its content in `src/content/about.md`.
- **Done: Task 13.** The P1 features are built: T1/T2/PD switch, tissue volumes, zoom (buttons, wheel and pinch), Quality wipe (same-grid Scans only), the shared-window note, and Download CSV.
- **Done: Task 14.** Browser Approximations (Web Worker, shown in the Quality Comparison pane and captioned) and the desktop 3D view.
- **Done: Task 16.** Printable report `#/report` (3 pages on A4/Letter). AAL3 atlas gate (R7) ran: geometry pass, overlap 84.0% < 85% threshold, visual pass, so **not shipped**; About reports "attempted, alignment insufficient" from `results/atlas_gate.json`.
- **Done: Task 15.** Subjects 04/05/06/18 in Explore (Anatomical Model switch, per-model label list, Aubert-Broche citation, "Experiments use the Standard Model only"). Subject fuzzy maps needed a MINC1 read fix (`load_real`, trailing scalar at EOF). Subject maps are shipped averaged to 1 mm; subject T1 cropped to 181×217×181. Display data now 93.7 MB over 38 files.
- **Task 17 in progress (BASE 3b1d910), paused.** Work-in-progress commit on the branch. State:
  - Done: `scripts/check_dist.mjs`. It passes: the Findings route is 74.8 KB gzip with no NiiVue, the largest data file is 6.31 MB, and there are no MINC files. It is checked to fail when pointed at the viewer chunk.
  - Done: the design gate on all 5 routes, 0 FAIL. Explore 0 WARN, Quality 2, Findings 2, Report 1, all defended. The brief says "six routes", but the router has five.
  - Done: speed-ups.
    - `App.tsx` starts the viewer chunk, the manifest and a cache-warming download of the Baseline Scan before the first render when the first page is Explore (`warmScan` in `src/lib/manifest.ts`; the manifest fetch is shared, a failure is forgotten).
    - `index.html` preloads `data/manifest.json`.
    - `vite.config.ts` has a preview-only plugin that serves `.nii.gz` raw, as `application/octet-stream` with long-cache headers like Netlify, because `vite preview` sent `Content-Encoding: gzip`.
  - **Not passing yet: `tests/e2e/perf.spec.ts`.** Throttled to 20 Mbps and 40 ms with a cold cache, Baseline drawn in 6.0–11.5 s against the 3 s budget. These numbers are **not trustworthy**: the machine's load average was 135, mostly a `llama-server` (AnythingLLM) process at 280% CPU. A bare throttled fetch of the 4 MB Scan took 3.7 s, when 20 Mbps should take 1.6 s. **Rerun when the machine is idle** (`PERF_DEBUG=1 npx playwright test perf --project desktop`). The main-thread block of about 1.1–1.4 s is NiiVue's chunk being evaluated, not the WebGL check (which takes 10 ms). If the test still fails when idle, the brief's next option is cropping the Standard Model display copies to the Brain Mask's bounding box plus 10 mm, keeping the affine (it must be the same crop for every Scan and Tissue Map, so the grids still match).
  - Written: `tests/e2e/a11y.spec.ts` (skip link, a focus ring for every Tab stop on 5 routes, text contrast ≥ 4.5:1). First run on desktop: 10 passed, 1 failed. Focus rings and contrast pass on all 5 routes; the skip-link test fails, as expected. **Known bug it targets:** the skip link `href="#main"` goes through the hash router, and `parseRoute` sends it to Explore. Fix: an onClick that calls preventDefault and focuses `main`.
  - Still to do: fix the a11y findings, then Step 4 (all suites), Step 5 (AC-18 fresh-clone reproduction), `docs/performance.md` (the perf test writes `docs/performance.json`; turn that into the .md), the commit `perf: budgets enforced; design and a11y gate`, and task-done 17.
- **After that:** Task 18 deploy (ask before the website push), Task 19 docs, then the final whole-branch review.
- **Screenshot helper:** `node scripts/dev-shot.mjs <url> <out.png>`. It waits for the viewer to be ready. `FULL=1` takes a full page, and `CLICK="Gray matter|..."` clicks those texts first.
- **App commands:**
  - `npm run build` builds into `dist/`. It copies `public/data`, so run `scripts/export_web.py` first.
  - `npx vitest run` runs the unit tests.
  - `npx playwright test` runs the browser tests and builds and serves on port 4173 itself.
  - Design gate:
    - `node ~/.claude/skills/design-taste-frontend/scripts/lint.mjs --app src`
    - `node ~/.claude/skills/design-taste-frontend/scripts/inspect.mjs --app "http://localhost:4173/neurolens/#/<route>"` (run `npx vite preview --port 4173` first)
- **NiiVue API notes:** `docs/notes/niivue-api.md`. Read them instead of re-fetching the docs.
- **Rebuilding the data on a fresh machine:** create the venv with `python3.13 -m venv .venv && .venv/bin/pip install -r requirements.txt`. Then run `scripts/download_brainweb.py` (contacts McGill: ask first), `scripts/convert_minc.py`, `scripts/validate_data.py`, `scripts/analyze_quality.py` and `scripts/export_web.py`.
- **Python:** `.venv` (Python 3.13). Run tests with `.venv/bin/pytest`; 51 pass.

## Decisions already made (don't relitigate)

- **Authorship:** Claude writes everything. The disclosure line is fixed: "Built with Claude (an AI coding assistant). Aarush chose the topic, directed the project, and studied the methods and results." Never write "I built" for Aarush.
- **BrainWeb permission:** hosting allowed with citation (`DATA_TERMS.md`, ADR-0004). Image data is never committed to this repo.
- **Vocabulary:** `GLOSSARY.md`. Analysis rules: `docs/preregistration.md` R1–R7. Change them only through its "Deviations" section after the first real run.
- **Viewer:** NiiVue `1.0.0-rc.304` pinned exactly, used directly via `@niivue/niivue/webgl2` in `src/components/MriViewer.tsx`. There is no nvreact (ADR-0002 addendum).
- **Design:** design-taste-frontend `data-terminal` app style, seed 857766266 (`.taste-skill/direction.json`). Figures are set in IBM Plex Mono. The signature element is the Noise Ladder. There's no Plotly; charts use the skill's `charts.js`.
- **Deploy:** a static copy into the `../AarushGhadia.com` repo under `app/public/neurolens/`, with a `research.ts` entry.

## Ask the user before

1. ~~The P2 subject downloads (Task 15).~~ Approved 2026-12-18.
2. ~~The AAL3 atlas download (Task 16).~~ Approved 2026-12-18.
3. Any push to the website repo `AarushGhadia/aarushghadia.com` (Task 18).
4. Merging `build/neurolens-v1` into `main`.

Routine pushes to `AarushGhadia/neurolens` are pre-approved. To push, run `gh auth switch -h github.com -u AarushGhadia`, then `git -c credential.helper='!gh auth git-credential' push`, then switch back with `gh auth switch -h github.com -u vishalghadia`.

## Facts learned (saves re-research)

- **BrainWeb download:** `POST https://brainweb.bic.mni.mcgill.ca/cgi/brainweb1` with the fields `do_download_alias`, `format_value=minc`, `zip_value=gnuzip` (`none` for tar files), blank `who_*`, and `download_for_real=[Start download!]`.
- **Thick-slice grids:** 181×217×{181,60,36,26,20}, start (−90, −126, −72), slices along Z. T1 noise % is relative to white matter.
- **NiiVue 1.0 can't read MINC.** We serve NIfTI display copies.
- **PRIMES application:** three answers of up to 200 words each, a transcript, and one recommendation. There is no project write-up slot.
