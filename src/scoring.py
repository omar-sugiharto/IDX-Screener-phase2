"""Fundamental scores: value, quality, Piotroski F-score, dilution,
Altman Z-score (distress) and Beneish M-score (possible manipulation).

Banks and other financials skip gross profit, F-score, Z-score and M-score,
because those formulas were built for non-financial companies.
"""
import math

import numpy as np
import pandas as pd

FIN_SECTORS = {"financial services", "financial", "keuangan"}


def _div(a, b):
    if a is None or b is None or b == 0:
        return None
    return a / b


def _ok(*vals):
    return all(v is not None and not (isinstance(v, float) and math.isnan(v)) for v in vals)


def piotroski(c, p):
    """Return (points, signals checked, named results). Needs current and previous year."""
    tests, names = [], []

    def add(name, passed):
        tests.append(bool(passed))
        names.append([name, bool(passed)])
    roa, roa_p = _div(c["net_income"], c["total_assets"]), _div(p["net_income"], p["total_assets"])
    if _ok(roa):
        add("profit", roa > 0)
    if _ok(c["ocf"]):
        add("cash", c["ocf"] > 0)
    if _ok(roa, roa_p):
        add("roa_up", roa > roa_p)
    if _ok(c["ocf"], c["net_income"]):
        add("cash_backed", c["ocf"] > c["net_income"])
    lev, lev_p = _div(c["long_term_debt"] or 0.0, c["total_assets"]), _div(p["long_term_debt"] or 0.0, p["total_assets"])
    if _ok(lev, lev_p):
        add("debt_down", lev <= lev_p)
    cr, cr_p = _div(c["current_assets"], c["current_liabilities"]), _div(p["current_assets"], p["current_liabilities"])
    if _ok(cr, cr_p):
        add("liquidity_up", cr > cr_p)
    if _ok(c["shares"], p["shares"]):
        add("no_new_shares", c["shares"] <= p["shares"] * 1.001)
    gm, gm_p = _div(c["gross_profit"], c["revenue"]), _div(p["gross_profit"], p["revenue"])
    if _ok(gm, gm_p):
        add("margin_up", gm > gm_p)
    at, at_p = _div(c["revenue"], c["total_assets"]), _div(p["revenue"], p["total_assets"])
    if _ok(at, at_p):
        add("turnover_up", at > at_p)
    return sum(tests), len(tests), names


def altman_z(c, mcap):
    ta, tl = c["total_assets"], c["total_liabilities"]
    if not _ok(ta, tl, c["current_assets"], c["current_liabilities"], c["retained_earnings"],
               c["ebit"], c["revenue"], mcap) or ta <= 0 or tl <= 0:
        return None
    wc = c["current_assets"] - c["current_liabilities"]
    return (1.2 * wc / ta + 1.4 * c["retained_earnings"] / ta + 3.3 * c["ebit"] / ta
            + 0.6 * mcap / tl + 1.0 * c["revenue"] / ta)


def beneish_m(c, p):
    need = ["receivables", "revenue", "gross_profit", "current_assets", "ppe", "total_assets",
            "depreciation", "sga", "total_liabilities"]
    if not all(_ok(c[k], p[k]) for k in need) or not _ok(c["net_income"], c["ocf"]):
        return None
    try:
        dsri = (c["receivables"] / c["revenue"]) / (p["receivables"] / p["revenue"])
        gmi = (p["gross_profit"] / p["revenue"]) / (c["gross_profit"] / c["revenue"])
        aqi = (1 - (c["current_assets"] + c["ppe"]) / c["total_assets"]) / \
              (1 - (p["current_assets"] + p["ppe"]) / p["total_assets"])
        sgi = c["revenue"] / p["revenue"]
        depi = (p["depreciation"] / (p["depreciation"] + p["ppe"])) / \
               (c["depreciation"] / (c["depreciation"] + c["ppe"]))
        sgai = (c["sga"] / c["revenue"]) / (p["sga"] / p["revenue"])
        lvgi = (c["total_liabilities"] / c["total_assets"]) / (p["total_liabilities"] / p["total_assets"])
        tata = (c["net_income"] - c["ocf"]) / c["total_assets"]
    except ZeroDivisionError:
        return None
    m = (-4.84 + 0.92 * dsri + 0.528 * gmi + 0.404 * aqi + 0.892 * sgi + 0.115 * depi
         - 0.172 * sgai + 4.679 * tata - 0.327 * lvgi)
    return m if math.isfinite(m) else None


def raw_metrics(m: pd.DataFrame, fund: dict, fx: dict | None = None) -> pd.DataFrame:
    """fx: rupiah per 1 unit of each foreign reporting currency, e.g. {"USD": 16250}."""
    fx = fx or {}
    rows = []
    for r in m.itertuples():
        rec = fund.get(r.code)
        if not rec:
            continue
        c, p = rec["cur"], rec["prev"]
        is_fin = str(rec.get("sector") or "").lower() in FIN_SECTORS
        shares = c["shares"] or p["shares"]
        # Prices are in IDR; statements may be in another currency (e.g. USD for coal miners).
        # Express market value in the statement currency so that profit/price, book/price,
        # dividend/price and Altman Z compare like with like. Unknown rate -> leave them empty.
        cur = (rec.get("currency") or "IDR").upper()
        rate = 1.0 if cur == "IDR" else fx.get(cur)
        mcap = r.close * shares / rate if shares and rate else None
        div = c["dividends_paid"]
        if div is None and rec.get("has_cf"):
            div = 0.0
        row = {
            "code": r.code,
            "sector": rec.get("sector"),
            "fin_currency": cur,
            "fiscal_end": rec.get("fiscal_end"),
            "is_fin": is_fin,
            "mcap": mcap,
            "earnings_yield": _div(c["net_income"], mcap),
            "book_to_market": _div(c["equity"], mcap),
            "dividend_yield": _div(abs(div), mcap) if div is not None else None,
            "roe": _div(c["net_income"], c["equity"]) if (c["equity"] or 0) > 0 else None,
            "roa": _div(c["net_income"], c["total_assets"]),
            "gp_assets": None if is_fin else _div(c["gross_profit"], c["total_assets"]),
            "share_growth": _div(c["shares"], p["shares"]) - 1 if _ok(c["shares"], p["shares"]) and p["shares"] else None,
        }
        if not is_fin:
            pts, n, checks = piotroski(c, p)
            row["f_score"], row["f_max"] = (pts, n) if n >= 6 else (None, None)
            row["f_checks"] = checks if n >= 6 else None
            row["altman_z"] = altman_z(c, mcap)
            row["beneish_m"] = beneish_m(c, p)
        rows.append(row)
    return pd.DataFrame(rows)


def _pct(s: pd.Series) -> pd.Series:
    return s.rank(pct=True) * 100


def score(m: pd.DataFrame, fund: dict, cfg: dict, fx: dict | None = None) -> pd.DataFrame:
    """Add score columns to m. Ranks are computed among stocks that pass the liquidity screen."""
    raw = raw_metrics(m, fund, fx)
    cols = ["sector", "fin_currency", "fiscal_end", "mcap", "earnings_yield", "book_to_market", "dividend_yield",
            "roe", "gp_assets", "share_growth", "f_score", "f_max", "altman_z", "beneish_m",
            "value_score", "quality_score", "f_pct", "score", "flags", "distress",
            "roa", "is_fin", "f_checks"]
    if raw.empty:
        for c in cols:
            m[c] = None
        m["distress"] = False
        m["flags"] = ""
        return m
    for c in ("f_score", "f_max", "altman_z", "beneish_m"):
        if c not in raw:
            raw[c] = None
    raw = raw.merge(m[["code", "passes"]], on="code")
    pool = raw[raw["passes"]].copy()

    def ranks(col, subset=None):
        base = pool if subset is None else pool[subset]
        return _pct(base[col].astype(float)).reindex(raw.index) if not base.empty else pd.Series(np.nan, index=raw.index)

    v =pd.concat([ranks("earnings_yield"), ranks("book_to_market"), ranks("dividend_yield")], axis=1)
    raw["value_score"] = v.mean(axis=1, skipna=True).where(v.notna().sum(axis=1) >= 2)

    nonfin, fin = ~pool["is_fin"].astype(bool), pool["is_fin"].astype(bool)
    q_nonfin = pd.concat([ranks("gp_assets", nonfin), ranks("roe", nonfin)], axis=1).mean(axis=1)
    q_fin = pd.concat([ranks("roe", fin), ranks("roa", fin)], axis=1).mean(axis=1)
    raw["quality_score"] = q_nonfin.where(~raw["is_fin"].astype(bool), q_fin)

    raw["f_pct"] = (raw["f_score"].astype(float) / raw["f_max"].astype(float)) * 100

    w = cfg.get("weights", {"value": 0.4, "quality": 0.3, "fscore": 0.2})
    parts = [(raw["value_score"], w["value"]), (raw["quality_score"], w["quality"]), (raw["f_pct"], w["fscore"])]
    num = sum(s.fillna(0) * wt for s, wt in parts)
    den = sum(s.notna() * wt for s, wt in parts)
    raw["score"] = (num / den.replace(0, np.nan)).where(raw["value_score"].notna())

    dil = raw["share_growth"].astype(float) > cfg.get("dilution_threshold", 0.02)
    raw.loc[dil, "score"] = raw.loc[dil, "score"] - cfg.get("dilution_penalty", 10)
    raw["distress"] = raw["altman_z"].astype(float) < 1.81
    manip = raw["beneish_m"].astype(float) > -1.78

    def flags(i):
        f = []
        if raw.at[i, "distress"]:
            f.append("Distress")
        if manip[i]:
            f.append("M-score")
        if dil[i]:
            f.append("Dilution")
        return ", ".join(f)
    raw["flags"] = [flags(i) for i in raw.index]

    m = m.merge(raw[["code"] + [c for c in cols if c in raw]], on="code", how="left")
    m["distress"] = m["distress"].fillna(False).astype(bool)
    m["flags"] = m["flags"].fillna("")
    return m
