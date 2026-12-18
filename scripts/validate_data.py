"""Re-check every converted Asset in data/processed/ against the manifest.

Usage: python scripts/validate_data.py [--priority P0,P1]
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import nibabel as nib  # noqa: E402
import numpy as np  # noqa: E402

from pipeline.convert import validate  # noqa: E402
from pipeline.manifest import ROOT, load_manifest  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--priority", default="P0,P1")
    wanted = set(ap.parse_args().priority.split(","))
    bad, good = 0, 0
    for a in load_manifest():
        if a.priority not in wanted:
            continue
        path = ROOT / "data" / "processed" / a.output_filename
        if not path.exists():
            print(f"  MISSING {a.id}"); bad += 1; continue
        img = nib.load(str(path))
        problems = validate(a, img)
        if tuple(img.shape[:3]) != tuple(a.shape or ()):
            problems.append(f"shape {img.shape} != manifest {a.shape}")
        print(f"  {a.id}: {'ok' if not problems else '; '.join(problems)}  {nib.aff2axcodes(img.affine)}")
        bad += bool(problems); good += not problems
    print(f"{good} assets valid, {bad} with problems")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
