"""Fake data for testing the pipeline without internet (run_daily.py --demo)."""
import numpy as np
import pandas as pd

CODES = ["BBCA", "BBRI", "BMRI", "BBNI", "TLKM", "ASII", "ICBP", "INDF", "UNVR", "ADRO",
         "PTBA", "ITMG", "ANTM", "INCO", "MDKA", "GOTO", "BUKA", "EMTK", "ISAT", "EXCL",
         "CPIN", "JPFA", "AMRT", "MAPI", "ACES", "SMGR", "INTP", "PGAS", "MEDC", "AKRA",
         "KLBF", "SIDO", "MIKA", "HEAL", "BRIS", "ARTO", "BBTN", "TOWR", "TBIG", "XYZA"]


USD_REPORTERS = {"ADRO", "ITMG"}
DEMO_USD_IDR = 16000.0


def demo_universe() -> pd.DataFrame:
    boards = ["Utama"] * 36 + ["Pengembangan"] * 3 + ["Pemantauan Khusus"]
    return pd.DataFrame({"code": CODES, "name": [f"PT {c} Tbk" for c in CODES],
                         "board": boards, "listing_date": None, "shares": None})


def demo_fundamentals(code: str) -> dict:
    """Plausible random annual statements (two years) for one stock."""
    rng = np.random.default_rng(abs(hash(code)) % 2**32)
    if code == "XYZB":
        return {"error": "no statements on Yahoo"}

    def year(scale):
        ta = rng.uniform(2e12, 8e13) * scale
        rev = ta * rng.uniform(0.3, 1.2)
        gp = rev * rng.uniform(0.1, 0.5)
        ni = gp * rng.uniform(-0.3, 0.6)
        tl = ta * rng.uniform(0.2, 0.8)
        return {
            "revenue": rev, "cogs": rev - gp, "gross_profit": gp, "net_income": ni,
            "ebit": ni * 1.3, "sga": gp * 0.3, "depreciation": ta * 0.03,
            "total_assets": ta, "equity": ta - tl, "current_assets": ta * 0.4,
            "current_liabilities": tl * 0.5, "long_term_debt": tl * 0.3, "total_liabilities": tl,
            "retained_earnings": (ta - tl) * rng.uniform(-0.2, 0.7), "receivables": rev * 0.15,
            "ppe": ta * 0.35, "shares": rng.choice([1e9, 5e9, 2e10]),
            "ocf": ni * rng.uniform(0.5, 1.6), "dividends_paid": -abs(ni) * rng.uniform(0, 0.6),
        }
    cur, prev = year(1.0), year(0.9)
    currency = "IDR"
    if code in USD_REPORTERS:  # like the real coal miners: statements in USD, shares in IDR
        currency = "USD"
        for y in (cur, prev):
            for k in y:
                if k != "shares":
                    y[k] /= DEMO_USD_IDR
    prev["shares"] = cur["shares"] / rng.choice([1.0, 1.0, 1.0, 1.15])
    sector = "Financial Services" if code in ("BBCA", "BBRI", "BMRI", "BBNI", "BRIS", "ARTO", "BBTN") else "Industrials"
    return {"cur": cur, "prev": prev, "has_cf": True, "fiscal_end": "2025-12-31",
            "sector": sector, "industry": None, "currency": currency}


def demo_fx(currencies) -> dict:
    return {c: DEMO_USD_IDR for c in currencies if c == "USD"}


def demo_prices(seed=7, days=250, drop_last=False) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range(end=pd.Timestamp.today().normalize(), periods=days)
    if drop_last:
        dates = dates[:-1]
    frames = []
    for i, code in enumerate(CODES):
        start = rng.uniform(40, 9000)
        rets = rng.normal(0.0003, 0.02, len(dates))
        close = start * np.exp(np.cumsum(rets))
        base_vol = rng.uniform(2e5, 6e7) * (0.05 if i % 7 == 0 else 1)
        vol = base_vol * rng.lognormal(0, 0.4, len(dates))
        if i % 5 == 0:
            vol[-1] *= 3.5  # volume spike today
        frames.append(pd.DataFrame({
            "code": code, "date": dates, "open": close, "high": close * 1.01,
            "low": close * 0.99, "close": close, "volume": vol.round()}))
    return pd.concat(frames, ignore_index=True)


def demo_index(days=500, seed=3) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range(end=pd.Timestamp.today().normalize(), periods=days)
    close = 5300 * np.cumprod(1 + rng.normal(0, 0.008, days))
    return pd.DataFrame({"date": dates, "close": close})
