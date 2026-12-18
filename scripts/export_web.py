"""Write display copies and public/data/manifest.json for the web app.

Usage: python scripts/export_web.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import json  # noqa: E402

from pipeline.export_web import export  # noqa: E402
from pipeline.ladder import export_ladder  # noqa: E402
from pipeline.manifest import ROOT, load_manifest  # noqa: E402


def main() -> None:
    records = export(load_manifest(), ROOT / "data" / "processed", ROOT / "public" / "data")
    for r in records:
        print(f"  {r['id']:18} {r['bytes'] / 1e6:6.2f} MB  {r['shape']}  {r['spacingMm']}")
    print(f"{len(records)} files, {sum(r['bytes'] for r in records) / 1e6:.1f} MB total")
    # Noise Ladder: the Baseline's shared window, opened 25% at the top so white matter is not flat white.
    base = next(r for r in records if r["id"] == "t1_s01_n00_i00")
    lo, hi = base["calMin"], base["calMax"]
    ladder = export_ladder(load_manifest(), ROOT / "data" / "processed", ROOT / "public" / "data", (lo, hi + 0.25 * (hi - lo)))
    (ROOT / "public" / "data" / "ladder.json").write_text(json.dumps(ladder, indent=2) + "\n")
    print(f"Noise Ladder: {len(ladder)} crops")


if __name__ == "__main__":
    main()
