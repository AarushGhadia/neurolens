"""Convert every downloaded Asset in data/raw/ to NIfTI in data/processed/.

Usage: python scripts/convert_minc.py [--priority P0,P1]
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.convert import convert_asset  # noqa: E402
from pipeline.manifest import ROOT, load_manifest, save_manifest  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--priority", default="P0,P1")
    wanted = set(ap.parse_args().priority.split(","))
    assets = load_manifest()
    out = []
    for a in assets:
        if a.priority in wanted and a.raw_filename:
            a = convert_asset(a, ROOT / "data" / "raw", ROOT / "data" / "processed")
            print(f"  {a.id}: shape {a.shape} spacing {a.voxel_spacing_mm} start {a.start_mm}")
        out.append(a)
    save_manifest(out)


if __name__ == "__main__":
    main()
