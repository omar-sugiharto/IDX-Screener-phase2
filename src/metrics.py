"""Turn raw prices into per-stock numbers and apply the screen."""
import numpy as np
import pandas as pd


def compute_metrics(prices: pd.DataFrame) -> pd.DataFrame:
    latest_date = prices["date"].max()
    rows = []
    for code, g in prices.sort_values("date").groupby("code"):
        if len(g) < 21:
            continue
        c = g["close"].to_numpy(float)
        v = g["volume"].to_numpy(float)
        value = c * v
        last = c[-1]
        prev_vol = v[-21:-1].mean()
        rows.append({
            "code": code,
            "last_date": g["date"].iloc[-1],
            "close": last,
            "chg_1d": last / c[-2] - 1,
            "chg_5d": last / c[-6] - 1 if len(c) > 5 else np.nan,
            "chg_20d": last / c[-21] - 1,
            "value_today": value[-1],
            "avg_value_20d": value[-20:].mean(),
            "vol_ratio": v[-1] / prev_vol if prev_vol > 0 else np.nan,
            "ma20": c[-20:].mean(),
            "ma50": c[-50:].mean() if len(c) >= 50 else np.nan,
            "high_52w": c.max(),
            "low_52w": c.min(),
        })
    m = pd.DataFrame(rows)
    m["above_ma20"] = m["close"] > m["ma20"]
    m["above_ma50"] = m["close"] > m["ma50"]
    m["from_high"] = m["close"] / m["high_52w"] - 1
    m["stale"] = m["last_date"] < latest_date  # no trade on the latest day
    return m


def apply_screen(m: pd.DataFrame, universe: pd.DataFrame, cfg: dict) -> pd.DataFrame:
    u = universe[["code", "name", "board"]].drop_duplicates("code")
    m = m.merge(u, on="code", how="left")
    m["board"] = m["board"].fillna("")
    excluded = [b.lower() for b in cfg.get("exclude_boards", [])]

    reasons = []
    for _, r in m.iterrows():
        why = []
        if r["avg_value_20d"] < cfg["min_avg_value_idr"]:
            why.append("low liquidity")
        if r["close"] < cfg["min_price"]:
            why.append("price too low")
        if any(b in str(r["board"]).lower() for b in excluded):
            why.append("special board")
        if r["stale"]:
            why.append("no trade today")
        reasons.append(", ".join(why))
    m["fail_reason"] = reasons
    m["passes"] = m["fail_reason"] == ""
    return m
