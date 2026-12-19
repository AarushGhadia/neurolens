# Performance, design and accessibility checks

Measured 2026-12-18 and 2026-12-19 on the code now on `main`. Every check below is a script or test in the repository; rerun them to update this page.

## Load time

**Budget:** on a 20 Mbps, 40 ms connection with an empty cache, Explore Brain draws the Baseline Scan within 3.0 s of navigation.

**Result:** median **2.30 s** over three cold loads (3.14, 2.30 and 2.30 s), the figures in `docs/performance.json`, which the test rewrites on every run. Earlier runs gave 2.29, 2.32 and 3.05 s, and 2.29, 2.33 and 2.74 s.

**The first load in every set is slower and twice went over the budget** (3.14 s and 3.05 s; 2.74 s in the other set). The later loads in a set start with the browser and the test server already running. So the 3 s budget is met by the median, not by every single load.

A further run on 2026-12-19, while other programs kept the machine heavily loaded (load average 34 to 88), still met the budget: 3.52, 2.42 and 2.38 s, median 2.42 s. Again the first load was the slow one.

- **Live site:** on 2026-12-18, against https://aarushghadia.com/neurolens/ over the real internet with the same throttling: median **2.42 s** (3.27, 2.42 and 2.41 s); the first load was again the slowest and over 3 s. The live server sends the Scans unchanged (`application/octet-stream`, 3.83 MB, cached for a year). `manifest.json` revalidates on every visit.
- **How it is measured:** `tests/e2e/perf.spec.ts` in Chromium with software WebGL (SwiftShader). It sets Chrome DevTools network throttling (20 Mbps down, 40 ms latency), clears the cache, and times from navigation start until the viewer reports the Scan drawn. It also checks the canvas is not blank.
- **Why the median of three, run alone:** one load on a shared machine varies by about ±0.15 s. Run alongside the other tests, which also render WebGL in software, the same page measured over 5 s. So the test has its own Playwright project that starts only after every other test has finished.
- **What made it fast:**
  - When the first page is Explore, the viewer's code (577 KB compressed), the data list and the Baseline Scan (3.8 MB) start downloading together, before the page first draws. The downloaded Scan bytes go straight to the viewer, with no second request.
  - The display copies are written at maximum gzip compression, about 4% smaller.
  - The other pages never download the viewer.
- **What was considered and not done:**
  - Cropping the Scans to the brain plus 10 mm would save only about 12%, and it would cut off the scalp.
  - The head fills the whole grid, so no crop removes only empty air.
  - Setting the faint air around the head to zero would compress better, but it changes the picture, so it was not done.
- **Test server note:** `vite preview` sent `.nii.gz` files with `Content-Encoding: gzip`, so the browser unpacked them and the throttle counted 7.1 MB instead of 3.8 MB. A preview-only setting in `vite.config.ts` now sends them unchanged, as the live site does.

## Download budgets

`node scripts/check_dist.mjs`, after `npm run build`: **PASS**.

| Check | Budget | Measured |
| --- | --- | --- |
| JavaScript for the Findings page | ≤ 120 KB compressed, and no viewer code | 75.5 KB, no viewer code |
| JavaScript for About & Methods | ≤ 120 KB compressed, and no viewer code | 75.5 KB, no viewer code |
| JavaScript for the Report | ≤ 120 KB compressed, and no viewer code | 75.5 KB, no viewer code |
| Largest data file | ≤ 12 MB | 6.3 MB |
| MINC files in the build | none | none |

All display data is 90.5 MB in 38 files. Each visitor downloads only the files for what they open.

## Design

The design-taste inspector ran at 1440, 768 and 390 px wide: **0 FAIL** on all five pages.
- Explore Brain and About: 0 warnings.
- Quality Lab and Findings: 2 warnings each.
- Report: 1 warning.

The warnings are accepted for these reasons:
- Content below the fold is expected on long pages.
- Coloured data takes up less than 3% of the screen on pages that are mostly text.

## Accessibility

`tests/e2e/a11y.spec.ts`: **all pass**. It checks:
- On every page, each control reached with Tab shows a visible focus ring.
- On every page, all visible text has a contrast of at least 4.5:1 (3:1 for large text).
- The "Skip to content" link moves focus to the page content and stays on the same page. Before the fix, it sent every page to Explore Brain.

## Reproduction (AC-18)

**PASS.** The pipeline was rerun from a fresh clone in a temporary folder, on Python 3.13:
1. Install `requirements.txt`.
2. Copy in the already-downloaded `data/raw/`. The download script then made no requests: every file matched its recorded checksum, and the network was blocked as a safeguard.
3. Run `convert_minc.py`, `validate_data.py` (22 files valid) and `analyze_quality.py`.

The new `results/metrics.json` equals the committed one: 10 rows and 17 numbers, largest difference 0. `metrics.csv` came out byte-identical.

## Test totals

On 2026-12-19, after the deferred-minor fixes:
- Vitest: 54 passed.
- pytest: 74 passed.
- Playwright: 117 passed, 24 skipped, 0 failed. The skipped tests run on only one of the desktop and phone projects (or only when asked, such as the demo video). Every browser test now runs under the site's Content Security Policy.
