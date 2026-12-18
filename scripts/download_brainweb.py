"""Download the BrainWeb Assets in data/manifest.json into data/raw/.

Usage: python scripts/download_brainweb.py [--priority P0,P1] [--dry-run]
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import requests  # noqa: E402

from pipeline.download import USER_AGENT, download_asset, raw_name  # noqa: E402
from pipeline.manifest import ROOT, load_manifest, save_manifest  # noqa: E402

RAW = ROOT / "data" / "raw"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--priority", default="P0,P1")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    wanted = set(args.priority.split(","))

    assets = load_manifest()
    todo = [a for a in assets if a.priority in wanted]
    aliases = list(dict.fromkeys(a.download_alias for a in todo))
    print(f"{len(todo)} assets, {len(aliases)} download requests")
    if args.dry_run:
        for al in aliases:
            print("  would request:", al)
        return

    session = requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    fetched: set[str] = set()
    by_id = {a.id: a for a in assets}
    for a in todo:
        updated = download_asset(a, RAW, session, reuse_existing=raw_name(a) in fetched)
        fetched.add(raw_name(a))
        by_id[a.id] = updated
        save_manifest([by_id[x.id] for x in assets])  # save after each file, so a failure keeps progress
        print(f"  {a.id}: {updated.raw_filename} {updated.minc_version or 'tar'} {updated.sha256[:12]}")


if __name__ == "__main__":
    main()
