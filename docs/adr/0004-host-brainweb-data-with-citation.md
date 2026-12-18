---
status: accepted
---

# Host BrainWeb data on the site; supersedes ADR-0001 and ADR-0003

On 2026-12-18 a BrainWeb maintainer replied that NeuroLens's "only obligation is to include the references listed on the main page in any published work" (see `DATA_TERMS.md`). The local-first design (ADR-0001) and the in-browser MINC reader (ADR-0003) existed only because permission was uncertain, so both are retired. Converted NIfTI **Scans** and **Tissue Maps** are now served from the website build, and the default view is the real **Baseline Scan**. The Demo Phantom and local-file loading are dropped. Neither was in the original SRS scope.

## Consequences

- Image data is still never committed to this source repository. `scripts/` rebuilds it from BrainWeb downloads (NFR-09), and the site build carries it to `aarushghadia.com/neurolens/data/`.
- Every page, and every published figure, poster, video or report, carries the BrainWeb citations. That is the condition of the permission.
- Browser Approximations (FR-311) apply to real Scans and keep their "not a BrainWeb simulation" labeling.
