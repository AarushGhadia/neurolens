"""Write display copies and public/data/manifest.json for the web app.

Usage: python scripts/export_web.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.export_web import export  # noqa: E402
from pipeline.manifest import ROOT, load_manifest  # noqa: E402


def main() -> None:
    records = export(load_manifest(), ROOT / "data" / "processed", ROOT / "public" / "data")
    for r in records:
        print(f"  {r['id']:18} {r['bytes'] / 1e6:6.2f} MB  {r['shape']}  {r['spacingMm']}")
    print(f"{len(records)} files, {sum(r['bytes'] for r in records) / 1e6:.1f} MB total")


if __name__ == "__main__":
    main()
