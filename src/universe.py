"""Get the list of all IDX-listed stocks (code, name, listing board).

Source: the JSON endpoint behind the stock list page on idx.co.id.
The site sits behind Cloudflare, so we use curl_cffi, which looks like a
normal Chrome browser. If the site can't be reached, the last saved list
is reused so the daily run still works.
"""
import logging
from pathlib import Path

import pandas as pd

log = logging.getLogger(__name__)

URLS = [
    "https://www.idx.co.id/primary/StockData/GetSecuritiesStock"
    "?start=0&length=9999&code=&sector=&board=&language=id-id",
    "https://www.idx.id/primary/StockData/GetSecuritiesStock"
    "?start=0&length=9999&code=&sector=&board=&language=id-id",
]

# The endpoint has used slightly different key names over time.
KEYS = {
    "code": ["Code", "KodeEmiten", "StockCode", "code"],
    "name": ["Name", "NamaEmiten", "StockName", "name"],
    "board": ["ListingBoard", "PapanPencatatan", "Board", "board"],
    "listing_date": ["ListingDate", "TanggalPencatatan", "listingDate"],
    "shares": ["Shares", "JumlahSaham", "shares"],
}


def _pick(row, names):
    for n in names:
        if n in row and row[n] not in (None, ""):
            return row[n]
    return None


def _normalize(rows):
    out = []
    for r in rows:
        rec = {k: _pick(r, v) for k, v in KEYS.items()}
        if rec["code"]:
            rec["code"] = str(rec["code"]).strip().upper()
            out.append(rec)
    return pd.DataFrame(out)


def fetch_universe(data_dir: Path) -> pd.DataFrame:
    cache = data_dir / "universe.csv"
    try:
        from curl_cffi import requests as cr
    except ImportError:
        cr = None
        log.warning("curl_cffi not installed; using saved stock list")

    if cr is not None:
        for url in URLS:
            try:
                r = cr.get(
                    url,
                    impersonate="chrome",
                    timeout=40,
                    headers={"Referer": "https://www.idx.co.id/id/data-pasar/data-saham/daftar-saham/"},
                )
                if r.status_code != 200:
                    log.warning("Stock list: %s returned HTTP %s", url, r.status_code)
                    continue
                rows = r.json().get("data") or []
                df = _normalize(rows)
                if len(df) > 100:
                    df.to_csv(cache, index=False)
                    log.info("Stock list: %d stocks from IDX", len(df))
                    return df
                log.warning("Stock list: %s returned only %d rows", url, len(df))
            except Exception as e:  # network, Cloudflare, bad JSON
                log.warning("Stock list: %s failed (%s)", url, e)

    if cache.exists():
        df = pd.read_csv(cache)
        log.warning("Stock list: IDX unreachable, reusing saved list (%d stocks)", len(df))
        return df

    raise RuntimeError(
        "Could not download the IDX stock list and no saved copy exists yet. "
        "Check your internet connection and try run_now.bat again."
    )
