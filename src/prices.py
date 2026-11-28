"""Download one year of daily prices for every stock from Yahoo Finance.

IDX tickers on Yahoo end in .JK (BBCA -> BBCA.JK). Prices are adjusted for
splits and rights issues, and the full year is re-downloaded each run so
old prices stay consistent after a split.
"""
import logging
import time

import pandas as pd

log = logging.getLogger(__name__)

FIELDS = ["Open", "High", "Low", "Close", "Volume"]


def _frame_for(df, ticker, multi):
    if multi:
        if ticker not in df.columns.get_level_values(0):
            return None
        sub = df[ticker]
    else:
        sub = df
    sub = sub[[c for c in FIELDS if c in sub.columns]].dropna(subset=["Close"])
    if sub.empty:
        return None
    sub = sub.reset_index().rename(columns={"Date": "date", "index": "date"})
    sub.columns = [str(c).lower() for c in sub.columns]
    sub["code"] = ticker[:-3]
    return sub


def fetch_prices(codes, period="1y", batch_size=100) -> pd.DataFrame:
    import yfinance as yf

    frames, failed = [], []
    tickers = [f"{c}.JK" for c in codes]
    for i in range(0, len(tickers), batch_size):
        batch = tickers[i : i + batch_size]
        df = None
        for attempt in range(3):
            try:
                df = yf.download(
                    batch,
                    period=period,
                    interval="1d",
                    group_by="ticker",
                    auto_adjust=True,
                    progress=False,
                    threads=True,
                )
                break
            except Exception as e:
                log.warning("Prices batch %d failed (attempt %d): %s", i // batch_size + 1, attempt + 1, e)
                time.sleep(10 * (attempt + 1))
        if df is None or df.empty:
            failed.extend(batch)
            continue
        multi = isinstance(df.columns, pd.MultiIndex)
        for t in batch:
            f = _frame_for(df, t, multi)
            if f is None:
                failed.append(t)
            else:
                frames.append(f)
        log.info("Prices: %d/%d tickers done", min(i + batch_size, len(tickers)), len(tickers))
        time.sleep(2)  # be polite to Yahoo

    if not frames:
        raise RuntimeError("Yahoo Finance returned no prices at all. Try again later.")
    out = pd.concat(frames, ignore_index=True)
    out["date"] = pd.to_datetime(out["date"]).dt.tz_localize(None).dt.normalize()
    log.info("Prices: %d stocks with data, %d without (new, suspended or not on Yahoo)",
             out["code"].nunique(), len(failed))
    return out[["code", "date", "open", "high", "low", "close", "volume"]]


def fetch_fx(currencies) -> dict:
    """Latest exchange rates to IDR, e.g. {"USD": 16250.0}: rupiah for 1 unit of each currency."""
    import yfinance as yf

    rates = {}
    for cur in sorted(set(currencies) - {"IDR"}):
        df = yf.download(f"{cur}IDR=X", period="10d", interval="1d", progress=False)
        if df is None or df.empty:
            log.warning("No exchange rate for %s/IDR on Yahoo", cur)
            continue
        close = df["Close"]
        if isinstance(close, pd.DataFrame):
            close = close.iloc[:, 0]
        close = close.dropna()
        if len(close):
            rates[cur] = float(close.iloc[-1])
    return rates


def fetch_index(symbol="^JKSE", period="3mo") -> pd.DataFrame:
    """Daily closes of the IHSG (Jakarta Composite). Returns columns date, close."""
    import yfinance as yf

    df = yf.download(symbol, period=period, interval="1d", auto_adjust=True, progress=False)
    if df is None or df.empty:
        raise RuntimeError(f"No data for {symbol}")
    close = df["Close"]
    if isinstance(close, pd.DataFrame):  # newer yfinance returns one column per ticker
        close = close.iloc[:, 0]
    out = close.dropna().reset_index()
    out.columns = ["date", "close"]
    out["date"] = pd.to_datetime(out["date"]).dt.tz_localize(None).dt.normalize()
    return out
