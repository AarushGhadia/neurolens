import gzip
import hashlib
from dataclasses import replace
from pathlib import Path

import pytest

from pipeline.download import download_asset, form_fields, minc_version
from pipeline.manifest import BASELINE_ID, get_asset, load_manifest


def _gz(path: Path, payload: bytes) -> Path:
    with gzip.open(path, "wb") as f:
        f.write(payload)
    return path


def test_form_fields_blank_identity():
    f = form_fields("T1 ICBM normal 1mm pn0 rf0")
    assert f["who_name"] == f["who_institution"] == f["who_email"] == ""
    assert f["format_value"] == "minc"
    assert f["zip_value"] == "gnuzip"
    assert f["do_download_alias"] == "T1 ICBM normal 1mm pn0 rf0"
    assert f["download_for_real"] == "[Start download!]"


def test_form_fields_tar_uncompressed():
    assert form_fields("phantom_3.0mm_normal.tar")["zip_value"] == "none"


def test_minc_version_detects_minc1(tmp_path):
    assert minc_version(_gz(tmp_path / "a.mnc.gz", b"CDF\x01rest")) == "MINC1"


def test_minc_version_detects_minc2(tmp_path):
    assert minc_version(_gz(tmp_path / "b.mnc.gz", b"\x89HDF\r\n")) == "MINC2"


def test_minc_version_rejects_other(tmp_path):
    with pytest.raises(ValueError):
        minc_version(_gz(tmp_path / "c.mnc.gz", b"<html>"))


class ExplodingSession:
    def get(self, *a, **k):
        raise AssertionError("network used")

    post = get


def test_skip_when_sha_matches(tmp_path):
    raw = _gz(tmp_path / f"{BASELINE_ID}.mnc.gz", b"CDF\x01data")
    sha = hashlib.sha256(raw.read_bytes()).hexdigest()
    asset = replace(get_asset(load_manifest(), BASELINE_ID), raw_filename=raw.name, sha256=sha)
    out = download_asset(asset, tmp_path, ExplodingSession(), delay_s=0)
    assert out == asset
