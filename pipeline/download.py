"""Download BrainWeb Assets listed in the manifest.

BrainWeb's download page is a plain HTML form. We submit it exactly as a
browser would, with the optional name/institution/email fields left blank,
one request at a time and 5 seconds apart to be polite to McGill's server.
"""
from __future__ import annotations

import datetime as dt
import gzip
import hashlib
import tarfile
import time
from dataclasses import replace
from pathlib import Path
from typing import Literal

from pipeline.manifest import Asset

ENDPOINT = "https://brainweb.bic.mni.mcgill.ca/cgi/brainweb1"
USER_AGENT = "neurolens-data-script"


def form_fields(alias: str) -> dict[str, str]:
    """The POST fields BrainWeb's own download form sends."""
    return {
        "do_download_alias": alias,
        "format_value": "minc",
        # Tar archives (thick-slice fuzzy models) are already a bundle.
        "zip_value": "none" if alias.endswith(".tar") else "gnuzip",
        "who_name": "",
        "who_institution": "",
        "who_email": "",
        "download_for_real": "[Start download!]",
    }


def raw_name(asset: Asset) -> str:
    """Local file name. Assets that share a tar archive share its file."""
    if asset.download_alias.endswith(".tar"):
        return asset.download_alias
    return f"{asset.id}.mnc.gz"


def minc_version(path: Path) -> Literal["MINC1", "MINC2"]:
    """MINC1 files are netCDF ('CDF\\x01'); MINC2 files are HDF5 ('\\x89HDF')."""
    opener = gzip.open if str(path).endswith(".gz") else open
    with opener(path, "rb") as f:
        magic = f.read(4)
    if magic == b"CDF\x01":
        return "MINC1"
    if magic == b"\x89HDF":
        return "MINC2"
    raise ValueError(f"{path.name}: not a MINC file (starts with {magic!r})")


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _record(asset: Asset, path: Path) -> Asset:
    version = None if tarfile.is_tarfile(path) else minc_version(path)
    return replace(
        asset,
        raw_filename=path.name,
        sha256=_sha256(path),
        retrieved_on=asset.retrieved_on or dt.date.today().isoformat(),
        minc_version=version,
    )


def download_asset(asset: Asset, raw_dir: Path, session, *, delay_s: float = 5.0,
                   reuse_existing: bool = False) -> Asset:
    """Fetch one Asset into raw_dir and return it with its file metadata filled in.

    Skips the network when the file on disk already matches the recorded sha256,
    or when reuse_existing is set (a tar archive fetched earlier in the same run).
    """
    path = Path(raw_dir) / raw_name(asset)
    if path.exists() and (reuse_existing or (asset.sha256 and _sha256(path) == asset.sha256)):
        return asset if asset.sha256 == _sha256(path) else _record(asset, path)

    # Confirm the alias exists before asking for the file, so a typo fails loudly.
    check = session.get(ENDPOINT, params={"alias": asset.download_alias, "download": "1"}, timeout=60)
    if check.status_code != 200 or "do_download_alias" not in check.text:
        raise RuntimeError(f"{asset.id}: BrainWeb has no download page for alias {asset.download_alias!r}")
    time.sleep(delay_s)

    resp = session.post(ENDPOINT, data=form_fields(asset.download_alias), timeout=600, stream=True)
    resp.raise_for_status()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".part")
    with open(tmp, "wb") as f:
        for chunk in resp.iter_content(1 << 20):
            f.write(chunk)
    tmp.rename(path)
    time.sleep(delay_s)
    return _record(asset, path)  # _record raises if the server sent HTML instead of data
