"""The dataset manifest: one record per BrainWeb Asset (see GLOSSARY.md).

data/manifest.json is the single source of truth for what NeuroLens downloads,
converts, analyzes and shows. Fields that come from the real files (sha256,
shape, spacing, ...) stay null until the pipeline fills them in; they are never
typed in by hand.
"""
from __future__ import annotations

import json
from dataclasses import asdict, dataclass, fields
from pathlib import Path
from typing import Literal, Optional

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "data" / "manifest.json"

# The one fixed Baseline Scan: T1, 1 mm, 0% noise, 0% INU on the Standard Model.
BASELINE_ID = "t1_s01_n00_i00"

Kind = Literal["scan", "tissue_fuzzy", "tissue_discrete"]


@dataclass(frozen=True)
class Asset:
    id: str
    kind: Kind
    model: str  # "standard" or "subject04", "subject05", ...
    modality: Optional[str]
    thickness_mm: Optional[int]
    noise_pct: Optional[int]
    inu_pct: Optional[int]
    tissue: Optional[Literal["gm", "wm", "csf"]]
    download_alias: str
    archive_member: Optional[str]
    priority: Literal["P0", "P1", "P2"]
    output_filename: str
    retrieved_on: Optional[str] = None
    raw_filename: Optional[str] = None
    sha256: Optional[str] = None
    minc_version: Optional[Literal["MINC1", "MINC2"]] = None
    shape: Optional[tuple[int, ...]] = None
    voxel_spacing_mm: Optional[tuple[float, ...]] = None
    start_mm: Optional[tuple[float, ...]] = None
    public_redistribution_status: str = "permitted_with_citation"


def _from_dict(d: dict) -> Asset:
    known = {f.name for f in fields(Asset)}
    d = {k: v for k, v in d.items() if k in known}
    for key in ("shape", "voxel_spacing_mm", "start_mm"):
        if d.get(key) is not None:
            d[key] = tuple(d[key])
    return Asset(**d)


def load_manifest(path: Path = MANIFEST) -> list[Asset]:
    return [_from_dict(d) for d in json.loads(Path(path).read_text())]


def save_manifest(assets: list[Asset], path: Path = MANIFEST) -> None:
    Path(path).write_text(json.dumps([asdict(a) for a in assets], indent=2) + "\n")


def get_asset(assets: list[Asset], asset_id: str) -> Asset:
    for a in assets:
        if a.id == asset_id:
            return a
    raise KeyError(asset_id)
