# Performance record

Measured values only. Budgets are in the plan's Global Constraints.

## Display copies (Task 6, 2026-12-18)

8-bit NIfTI, gzip. One shared scale per Modality.

| Asset | MB | Grid (X×Y×Z) | Spacing (mm) |
|---|---:|---|---|
| t1_s01_n00_i00 | 4.00 | 181×217×181 | 1.0×1.0×1.0 |
| t1_s01_n01_i00 | 5.06 | 181×217×181 | 1.0×1.0×1.0 |
| t1_s01_n03_i00 | 5.69 | 181×217×181 | 1.0×1.0×1.0 |
| t1_s01_n05_i00 | 6.00 | 181×217×181 | 1.0×1.0×1.0 |
| t1_s01_n07_i00 | 6.19 | 181×217×181 | 1.0×1.0×1.0 |
| t1_s01_n09_i00 | 6.31 | 181×217×181 | 1.0×1.0×1.0 |
| t1_s03_n00_i00 | 1.50 | 181×217×60 | 1.0×1.0×3.0 |
| t1_s05_n00_i00 | 0.95 | 181×217×36 | 1.0×1.0×5.0 |
| t1_s09_n00_i00 | 0.55 | 181×217×20 | 1.0×1.0×9.0 |
| t1_s01_n00_i20 | 4.05 | 181×217×181 | 1.0×1.0×1.0 |
| t2_s01_n00_i00 | 4.72 | 181×217×181 | 1.0×1.0×1.0 |
| pd_s01_n00_i00 | 4.33 | 181×217×181 | 1.0×1.0×1.0 |
| tissue_discrete | 0.92 | 181×217×181 | 1.0×1.0×1.0 |
| tissue_gm | 0.99 | 181×217×181 | 1.0×1.0×1.0 |
| tissue_wm | 0.58 | 181×217×181 | 1.0×1.0×1.0 |
| tissue_csf | 0.69 | 181×217×181 | 1.0×1.0×1.0 |
| tissue_gm_s03 | 0.61 | 181×217×60 | 1.0×1.0×3.0 |
| tissue_wm_s03 | 0.41 | 181×217×60 | 1.0×1.0×3.0 |
| tissue_gm_s05 | 0.41 | 181×217×36 | 1.0×1.0×5.0 |
| tissue_wm_s05 | 0.30 | 181×217×36 | 1.0×1.0×5.0 |
| tissue_gm_s09 | 0.26 | 181×217×20 | 1.0×1.0×9.0 |
| tissue_wm_s09 | 0.20 | 181×217×20 | 1.0×1.0×9.0 |

Total: 54.7 MB. The first Explore load needs only the Baseline Scan (4.00 MB). The tissue overlays are fetched when they are switched on.
