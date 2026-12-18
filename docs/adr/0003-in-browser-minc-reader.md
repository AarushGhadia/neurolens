---
status: superseded by ADR-0004
---

# Read BrainWeb MINC files in the browser with our own reader

NiiVue 1.0 dropped the MINC loader that 0.x had, and BrainWeb serves MINC by default. Under ADR-0001, visitors supply their own BrainWeb downloads, so NeuroLens includes a small in-browser MINC1 reader. It parses netCDF with `netcdfjs`, decompresses gzip with the browser's `DecompressionStream`, applies per-slice image-min/image-max real-value scaling, and checks geometry against the manifest. The result is a NIfTI image in memory, which is handed to NiiVue. A test on the real downloaded files requires the browser reader and `scripts/convert_minc.py` (NiBabel) to produce identical arrays and affines. Without that test, the viewer and the analysis could quietly disagree about intensities.

## Considered Options

- **Visitors run the Python converter first.** Rejected: almost no reviewer would do it.
- **BrainWeb "raw short" downloads with a header taken from the manifest.** Rejected: raw files are stretched to each file's own range, so intensities would not be comparable between files.

## Consequences

- If BrainWeb's files turn out to be MINC2 (HDF5) rather than MINC1, the reader needs `h5wasm` instead. The download script checks the file signature before the reader is written.
