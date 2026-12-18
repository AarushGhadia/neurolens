"""Run the pre-registered analysis and write results/metrics.csv, metrics.json, tissue_volumes.json.

Refuses to run unless docs/preregistration.md is committed and unchanged.
Usage: python scripts/analyze_quality.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.analyze import assert_preregistration_committed, run_analysis, write_results  # noqa: E402
from pipeline.manifest import ROOT, load_manifest  # noqa: E402


def main() -> None:
    assert_preregistration_committed()
    rows, volumes = run_analysis(load_manifest(), ROOT / "data" / "processed")
    write_results(rows, volumes, ROOT / "results")
    for r in rows:
        print(f"  {r.asset_id:16} {r.comparison_type:9} cnr={r.cnr} nrmse={r.nrmse} {r.analysis_status}")
    print(f"{len(rows)} rows written to results/")


if __name__ == "__main__":
    main()
