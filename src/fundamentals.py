"""Download annual financial statements from Yahoo Finance and cache them.

Only stocks that pass the liquidity screen are fetched, and each stock is
refreshed at most once a week (statements only change quarterly). Each run
has a time budget, so the first few runs fill the cache gradually.
"""
import json
import logging
import time
from datetime import datetime, timedelta

import pandas as pd

log = logging.getLogger(__name__)

# field -> (possible Yahoo row names, statement)
FIELDS = {
    "revenue": (["Total Revenue", "Operating Revenue"], "is"),
    "cogs": (["Cost Of Revenue", "Reconciled Cost Of Revenue"], "is"),
    "gross_profit": (["Gross Profit"], "is"),
    "net_income": (["Net Income Common Stockholders", "Net Income",
                    "Net Income From Continuing Operation Net Minority Interest"], "is"),
    "ebit": (["EBIT", "Operating Income"], "is"),
    "sga": (["Selling General And Administration"], "is"),
    "depreciation": (["Reconciled Depreciation", "Depreciation And Amortization In Income Statement",
                      "Depreciation And Amortization"], "is"),
    "total_assets": (["Total Assets"], "bs"),
    "equity": (["Stockholders Equity", "Common Stock Equity"], "bs"),
    "current_assets": (["Current Assets"], "bs"),
    "current_liabilities": (["Current Liabilities"], "bs"),
    "long_term_debt": (["Long Term Debt", "Long Term Debt And Capital Lease Obligation"], "bs"),
    "total_liabilities": (["Total Liabilities Net Minority Interest"], "bs"),
    "retained_earnings": (["Retained Earnings"], "bs"),
    "receivables": (["Accounts Receivable", "Receivables"], "bs"),
    "ppe": (["Net PPE"], "bs"),
    "shares": (["Ordinary Shares Number", "Share Issued"], "bs"),
    "ocf": (["Operating Cash Flow", "Cash Flow From Continuing Operating Activities"], "cf"),
    "dividends_paid": (["Cash Dividends Paid", "Common Stock Dividend Paid"], "cf"),
}


def _sorted(df):
    if df is None or df.empty:
        return None
    return df.reindex(sorted(df.columns, reverse=True), axis=1)


def _val(df, names, i):
    if df is None or df.shape[1] <= i:
        return None
    for n in names:
        if n in df.index:
            v = df.loc[n].iloc[i]
            if pd.notna(v):
                return float(v)
    return None


def fetch_one(code: str) -> dict:
    import yfinance as yf

    t = yf.Ticker(f"{code}.JK")
    st = {"is": _sorted(t.income_stmt), "bs": _sorted(t.balance_sheet), "cf": _sorted(t.cashflow)}
    if st["bs"] is None and st["is"] is None:
        return {"error": "no statements on Yahoo"}
    rec = {"cur": {}, "prev": {}, "has_cf": st["cf"] is not None}
    for f, (names, s) in FIELDS.items():
        rec["cur"][f] = _val(st[s], names, 0)
        rec["prev"][f] = _val(st[s], names, 1)
    base = st["bs"] if st["bs"] is not None else st["is"]
    rec["fiscal_end"] = str(pd.Timestamp(base.columns[0]).date())
    try:
        info = t.get_info() or {}
    except Exception:
        info = {}
    rec["sector"] = info.get("sector")
    rec["industry"] = info.get("industry")
    # Currency of the financial statements. Some IDX companies (coal, mining) report in USD
    # while their shares trade in IDR; scoring converts with the exchange rate.
    rec["currency"] = (info.get("financialCurrency") or "IDR").upper() if info else None
    return rec


def ensure_table(conn):
    conn.execute("CREATE TABLE IF NOT EXISTS fundamentals (code TEXT PRIMARY KEY, fetched_at TEXT, data TEXT)")


def load_all(conn) -> dict:
    ensure_table(conn)
    out = {}
    for code, data in conn.execute("SELECT code, data FROM fundamentals"):
        d = json.loads(data)
        if "error" not in d:
            out[code] = d
    return out


def save_one(conn, code, data, fetched_at):
    conn.execute("INSERT OR REPLACE INTO fundamentals VALUES (?, ?, ?)",
                 (code, fetched_at.isoformat(timespec="seconds"), json.dumps(data)))
    conn.commit()


def update(conn, codes, refresh_days=7, max_minutes=20, fetcher=fetch_one):
    """Fetch statements for codes whose cache is missing or older than refresh_days."""
    ensure_table(conn)
    now = datetime.now()
    cached = {}
    for c, f, data in conn.execute("SELECT code, fetched_at, data FROM fundamentals"):
        d = json.loads(data)
        # records saved before the reporting currency was stored are refetched first
        cached[c] = datetime.min if ("error" not in d and not d.get("currency")) else datetime.fromisoformat(f)
    due = [c for c in codes if c not in cached or now - cached[c] > timedelta(days=refresh_days)]
    due.sort(key=lambda c: cached.get(c, datetime.min))  # never-fetched first, then oldest
    if not due:
        log.info("Fundamentals: all %d up to date", len(codes))
        return
    deadline = time.time() + max_minutes * 60
    done = failed = 0
    for code in due:
        if time.time() > deadline:
            break
        try:
            data = fetcher(code)
            if "error" in data:
                failed += 1
                # retry tomorrow rather than next week
                save_one(conn, code, data, now - timedelta(days=refresh_days - 1))
            else:
                save_one(conn, code, data, now)
                done += 1
        except Exception as e:
            msg = str(e)
            if "Rate" in type(e).__name__ or "Too Many Requests" in msg:
                log.warning("Fundamentals: Yahoo rate limit hit, continuing next run")
                break
            failed += 1
            log.warning("Fundamentals: %s failed (%s)", code, msg[:120])
        time.sleep(0.5)
    left = len(due) - done - failed
    log.info("Fundamentals: %d updated, %d without data, %d left for next run", done, failed, max(left, 0))
