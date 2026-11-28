"""Local SQLite database: latest prices plus a history of each day's screen."""
import sqlite3
from pathlib import Path

import pandas as pd


def connect(data_dir: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(data_dir / "idx.sqlite")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS screen_history ("
        " date TEXT, code TEXT, close REAL, avg_value_20d REAL,"
        " PRIMARY KEY (date, code))"
    )
    return conn


def save_prices(conn, prices: pd.DataFrame):
    p = prices.copy()
    p["date"] = p["date"].dt.strftime("%Y-%m-%d")
    p.to_sql("prices", conn, if_exists="replace", index=False)


def load_prices(conn) -> pd.DataFrame:
    try:
        p = pd.read_sql("SELECT * FROM prices", conn)
    except Exception:
        return pd.DataFrame()
    p["date"] = pd.to_datetime(p["date"])
    return p


def save_screen(conn, date: str, passing: pd.DataFrame):
    conn.execute("DELETE FROM screen_history WHERE date = ?", (date,))
    conn.executemany(
        "INSERT INTO screen_history VALUES (?, ?, ?, ?)",
        [(date, r.code, float(r.close), float(r.avg_value_20d)) for r in passing.itertuples()],
    )
    conn.commit()


def previous_screen(conn, date: str):
    row = conn.execute(
        "SELECT MAX(date) FROM screen_history WHERE date < ?", (date,)
    ).fetchone()
    if not row or not row[0]:
        return None, set()
    codes = {r[0] for r in conn.execute(
        "SELECT code FROM screen_history WHERE date = ?", (row[0],))}
    return row[0], codes


def save_index(conn, idx: pd.DataFrame):
    p = idx.copy()
    p["date"] = p["date"].dt.strftime("%Y-%m-%d")
    p.to_sql("index_prices", conn, if_exists="replace", index=False)


def load_index(conn) -> pd.DataFrame:
    try:
        p = pd.read_sql("SELECT * FROM index_prices ORDER BY date", conn)
    except Exception:
        return pd.DataFrame()
    p["date"] = pd.to_datetime(p["date"])
    return p


def save_fx(conn, rates: dict):
    conn.execute("CREATE TABLE IF NOT EXISTS fx_rates (currency TEXT PRIMARY KEY, idr REAL, updated_at TEXT)")
    now = pd.Timestamp.now().isoformat(timespec="seconds")
    conn.executemany("INSERT OR REPLACE INTO fx_rates VALUES (?, ?, ?)", [(c, r, now) for c, r in rates.items()])
    conn.commit()


def load_fx(conn) -> dict:
    try:
        return {c: r for c, r in conn.execute("SELECT currency, idr FROM fx_rates")}
    except Exception:
        return {}


def save_snapshot(conn, meta: dict, stocks: list):
    """Latest results for the website (Laravel reads this table)."""
    import json
    conn.execute("CREATE TABLE IF NOT EXISTS web_snapshot (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)")
    now = pd.Timestamp.now().isoformat(timespec="seconds")
    rows = [("meta", json.dumps(meta, default=str), now), ("stocks", json.dumps(stocks, default=str), now)]
    conn.executemany("INSERT OR REPLACE INTO web_snapshot VALUES (?, ?, ?)", rows)
    conn.commit()
