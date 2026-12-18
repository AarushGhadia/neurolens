# NeuroLens: handoff

**Read this first in any new session.** Last updated: 2026-12-18, after Task 5 code.

## Where things stand

- **Goal:** NeuroLens is live at `aarushghadia.com/neurolens/` before the UNC PRIMES **priority deadline, 2026-12-31 11:59 PM ET**, with the full SRS scope (P0+P1+P2).
- **Plan:** `docs/superpowers/plans/2026-12-18-neurolens.md` has 19 tasks on a dated schedule. It is being executed natively (superpowers:executing-plans) on branch **`build/neurolens-v1`**, which is pushed to `AarushGhadia/neurolens`.
- **Ledger** (git-ignored, the source of truth for task status): `.superpowers/sdd/2026-12-18-neurolens/progress.md`. Tasks with a `Task N: complete` line are done. Don't redo them; trust `git log` too.
- **Progress:**
  - Done: Task 1 (manifest), Task 4 (metrics).
  - Code done and tested on synthetic data:
    - Task 2 (download). The real run is blocked: waiting for the user's OK.
    - Task 3 (convert/validate). Step 4 needs the real data.
    - Task 5 (analysis runner). Steps 6–7, the real run and committing the results, need the data.
  - Next after the data: Task 6 (web export), then Phase B (the app).
- **Python:** `.venv` (Python 3.13). Run tests with `.venv/bin/pytest`; 43 pass at last count.

## Decisions already made (don't relitigate)

- **Authorship:** Claude writes everything. The disclosure line is fixed: "Built with Claude (an AI coding assistant). Aarush chose the topic, directed the project, and studied the methods and results." Never write "I built" for Aarush.
- **BrainWeb permission:** hosting allowed with citation (`DATA_TERMS.md`, ADR-0004). Image data is never committed to this repo.
- **Vocabulary:** `GLOSSARY.md`. Analysis rules: `docs/preregistration.md` R1–R7. Change them only through its "Deviations" section after the first real run.
- **Viewer:** NiiVue 1.0 release candidate pinned exactly, plus `@niivue/nvreact` (ADR-0002).
- **Design:** design-taste-frontend `data-terminal` app style, seed 857766266 (`.taste-skill/direction.json`). Figures are set in IBM Plex Mono. The signature element is the Noise Ladder. There's no Plotly; charts use the skill's `charts.js`.
- **Deploy:** a static copy into the `../AarushGhadia.com` repo under `app/public/neurolens/`, with a `research.ts` entry.

## Ask the user before

1. The first BrainWeb download run (Task 2 Step 6) and the P2 subject downloads (Task 15).
2. The AAL3 atlas download (Task 16).
3. Any push to the website repo `AarushGhadia/aarushghadia.com` (Task 18).
4. Merging `build/neurolens-v1` into `main`.

Routine pushes to `AarushGhadia/neurolens` are pre-approved. To push, run `gh auth switch -h github.com -u AarushGhadia`, then `git -c credential.helper='!gh auth git-credential' push`, then switch back with `gh auth switch -h github.com -u vishalghadia`.

## Facts learned (saves re-research)

- **BrainWeb download:** `POST https://brainweb.bic.mni.mcgill.ca/cgi/brainweb1` with the fields `do_download_alias`, `format_value=minc`, `zip_value=gnuzip` (`none` for tar files), blank `who_*`, and `download_for_real=[Start download!]`.
- **Thick-slice grids:** 181×217×{181,60,36,26,20}, start (−90, −126, −72), slices along Z. T1 noise % is relative to white matter.
- **NiiVue 1.0 can't read MINC.** We serve NIfTI display copies.
- **PRIMES application:** three answers of up to 200 words each, a transcript, and one recommendation. There is no project write-up slot.
