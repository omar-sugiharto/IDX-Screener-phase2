"""Tests for the website snapshot written by src/report.py."""
import json
import sqlite3
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import report  # noqa: E402

CFG = {"min_avg_value_idr": 10_000_000_000, "min_price": 50, "exclude_boards": ["Pemantauan Khusus"],
       "volume_spike_ratio": 2.0, "weights": {"value": 0.4, "quality": 0.3, "fscore": 0.2}}


def _stocks():
    return pd.DataFrame([
        {"code": c, "name": c, "close": 1000.0, "chg_1d": 0.01, "passes": True, "score": 50.0,
         "dividend_yield": 0.03, "earnings_yield": 0.1, "book_to_market": 0.5, "roe": 0.1,
         "f_score": 5, "f_max": 9}
        for c in ("AAAA", "BBBB", "CCCC")])


def _meta(index):
    conn = sqlite3.connect(":memory:")
    report.build_report(_stocks(), conn, "2026-11-26", None, set(), CFG, [], market={}, index=index)
    return json.loads(conn.execute("SELECT value FROM web_snapshot WHERE key='meta'").fetchone()[0])


def test_meta_has_ihsg_history():
    idx = pd.DataFrame({"date": pd.to_datetime(["2026-11-24", "2026-11-25", "2026-11-26"]),
                        "close": [7000, 7050.5, 7010]})
    assert _meta(idx)["ihsg_history"] == [
        {"date": "2026-11-24", "close": 7000.0},
        {"date": "2026-11-25", "close": 7050.5},
        {"date": "2026-11-26", "close": 7010.0},
    ]


def test_meta_has_thresholds():
    t = _meta(None)["thresholds"]
    assert t["min_price"] == 50
    assert t["min_avg_value_idr"] == 10_000_000_000
    assert t["exclude_boards"] == ["Pemantauan Khusus"]
    assert t["weights"] == {"value": 0.4, "quality": 0.3, "fscore": 0.2}
    assert t["dilution_threshold"] == 0.02 and t["dilution_penalty"] == 10
    assert t["exclude_distress"] is True


def test_meta_handles_short_index():
    assert _meta(None)["ihsg_history"] == []
