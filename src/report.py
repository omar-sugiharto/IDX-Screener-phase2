"""Build the dashboard: one self-contained HTML file, no internet needed to open it."""
import json
import math
from datetime import datetime
from pathlib import Path

TEMPLATE = Path(__file__).with_name("dashboard_template.html")


def _clean(v):
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    if hasattr(v, "item"):
        v = v.item()
        if isinstance(v, float) and math.isnan(v):
            return None
    return v


def build_report(m, out_path: Path, data_date: str, prev_date, prev_codes, cfg, notes,
                 conn=None, market=None):
    cols = ["code", "name", "board", "close", "chg_1d", "chg_5d", "chg_20d",
            "value_today", "avg_value_20d", "vol_ratio", "above_ma20", "above_ma50",
            "from_high", "passes", "fail_reason",
            "sector", "fiscal_end", "score", "value_score", "f_score", "f_max",
            "earnings_yield", "book_to_market", "dividend_yield", "roe", "altman_z", "beneish_m",
            "share_growth", "flags", "roa", "is_fin", "f_checks", "quality_score"]
    for c in cols:
        if c not in m:
            m[c] = None
    m = m.astype(object).where(m.notna(), None)
    stocks = [{c: _clean(r[c]) for c in cols} for _, r in m[cols].iterrows()]

    passing = {s["code"] for s in stocks if s["passes"]}
    entered = sorted(passing - prev_codes) if prev_date else []
    left = sorted(prev_codes - passing) if prev_date else []

    payload = {
        "data_date": data_date,
        "generated": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "prev_date": prev_date,
        "entered": entered,
        "left": left,
        "spike_ratio": cfg["volume_spike_ratio"],
        "min_value": cfg["min_avg_value_idr"],
        "notes": notes,
        "stocks": stocks,
    }
    if conn is not None:
        _save_web_snapshot(conn, payload, market or {})
    html = TEMPLATE.read_text(encoding="utf-8").replace(
        "__DATA__", json.dumps(payload, default=str).replace("</", "<\\/"))
    out_path.write_text(html, encoding="utf-8")


def _median(vals):
    v = sorted(x for x in vals if isinstance(x, (int, float)) and math.isfinite(x))
    if not v:
        return None
    n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2


def _save_web_snapshot(conn, payload, market):
    """Store the results for the Laravel website: one 'meta' record and one 'stocks' list."""
    import store

    stocks = payload["stocks"]
    pool = [s for s in stocks if s["passes"] and s["score"] is not None]

    # dividend score: percentile rank of dividend yield among scored stocks (0-100)
    divs = sorted(s["dividend_yield"] for s in pool if s["dividend_yield"] is not None)
    for s in stocks:
        d = s["dividend_yield"]
        if d is None or not divs:
            s["div_score"] = None
        else:
            below = sum(1 for x in divs if x < d)
            equal = sum(1 for x in divs if x == d)
            s["div_score"] = round(100 * (below + 0.5 * equal) / len(divs), 1)
        s["f_pct"] = round(100 * s["f_score"] / s["f_max"], 1) if s.get("f_score") is not None and s.get("f_max") else None

    traded = [s for s in stocks if s["chg_1d"] is not None]
    breadth = {
        "up": sum(1 for s in traded if s["chg_1d"] > 0.0005),
        "down": sum(1 for s in traded if s["chg_1d"] < -0.0005),
    }
    breadth["unchanged"] = len(traded) - breadth["up"] - breadth["down"]

    meta = {k: v for k, v in payload.items() if k != "stocks"}
    meta["market"] = {**market, **breadth}
    meta["counts"] = {"checked": len(stocks), "passing": sum(1 for s in stocks if s["passes"]),
                      "scored": len(pool)}
    meta["typical"] = {
        "earnings_yield": _median(s["earnings_yield"] for s in pool if (s["earnings_yield"] or 0) > 0),
        "book_to_market": _median(s["book_to_market"] for s in pool if (s["book_to_market"] or 0) > 0),
        "dividend_yield": _median(s["dividend_yield"] for s in pool),
        "roe": _median(s["roe"] for s in pool),
        "roa_fin": _median(s["roa"] for s in pool if s.get("is_fin")),
    }
    store.save_snapshot(conn, meta, stocks)
