"""Daily run: stock list -> prices -> screen -> score -> save results for the website.

Normally started by Windows Task Scheduler every weekday at 18:00.
Run by hand with run_now.bat. Add --demo to test with fake data.
"""
import argparse
import json
import logging
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "src"))

import demo  # noqa: E402
import fundamentals  # noqa: E402
import metrics  # noqa: E402
import scoring  # noqa: E402
import report  # noqa: E402
import store  # noqa: E402


def setup_logging(log_dir: Path):
    log_dir.mkdir(exist_ok=True)
    handlers = [logging.FileHandler(log_dir / f"run_{datetime.now():%Y%m%d}.log", encoding="utf-8")]
    if sys.stdout is not None:  # no console when started by the scheduler (pythonw)
        handlers.append(logging.StreamHandler(sys.stdout))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s",
                        handlers=handlers)
    for noisy in ("yfinance", "urllib3", "peewee"):
        logging.getLogger(noisy).setLevel(logging.ERROR)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--demo", action="store_true", help="use fake data (no internet)")
    ap.add_argument("--offline", action="store_true",
                    help="rebuild the results from saved data only (no downloads, takes seconds)")
    args = ap.parse_args()

    suffix = "_demo" if args.demo else ""
    data_dir = ROOT / f"data{suffix}"
    data_dir.mkdir(exist_ok=True)
    setup_logging(ROOT / "logs")
    log = logging.getLogger("run")
    cfg = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
    notes = []

    conn = store.connect(data_dir)

    # 1. Stock list
    if args.demo:
        import demo
        universe = demo.demo_universe()
    elif args.offline:
        import pandas as pd
        universe = pd.read_csv(data_dir / "universe.csv", dtype={"code": str})
    else:
        import universe as uni
        universe = uni.fetch_universe(data_dir)
        if (data_dir / "universe.csv").stat().st_mtime < datetime.now().timestamp() - 86400:
            notes.append("Couldn't reach IDX for the stock list, so yesterday's list was used.")

    # 2. Prices
    try:
        if args.offline:
            raise RuntimeError("offline")
        if args.demo:
            prices = demo.demo_prices(drop_last=(data_dir / "idx.sqlite").stat().st_size < 20000)
        else:
            import prices as px
            prices = px.fetch_prices(universe["code"].tolist(), cfg["history_period"], cfg["batch_size"])
        store.save_prices(conn, prices)
    except Exception as e:
        prices = store.load_prices(conn)
        if args.offline:
            if prices.empty:
                raise RuntimeError("No saved prices yet. Run run_now.bat once first.")
        else:
            log.error("Price download failed: %s", e)
            if prices.empty:
                raise
            notes.append("Price download failed, so the results use the last saved prices. "
                         "Check the log in the logs folder.")

    # 2b. IHSG (Jakarta Composite), for the website's market summary
    try:
        if args.offline:
            raise RuntimeError("offline")
        if args.demo:
            idx = demo.demo_index()
        else:
            import prices as px
            idx = px.fetch_index()
        store.save_index(conn, idx)
    except Exception as e:
        if not args.offline:
            log.warning("IHSG download failed (%s); using the last saved values", e)
        idx = store.load_index(conn)
    market = {}
    if len(idx) >= 2:
        market = {"ihsg_date": idx["date"].iloc[-1].strftime("%Y-%m-%d"),
                  "ihsg_close": float(idx["close"].iloc[-1]),
                  "ihsg_chg": float(idx["close"].iloc[-1] / idx["close"].iloc[-2] - 1)}

    # 3. Liquidity screen
    m = metrics.compute_metrics(prices)
    m = metrics.apply_screen(m, universe, cfg)

    # 4. Fundamentals and scores (only for stocks that pass the liquidity screen)
    liquid = m.loc[m["passes"], "code"].tolist()
    try:
        if args.offline:
            raise StopIteration
        fundamentals.update(conn, liquid, cfg.get("fundamentals_refresh_days", 7),
                            cfg.get("fundamentals_minutes_per_run", 20),
                            fetcher=demo.demo_fundamentals if args.demo else fundamentals.fetch_one)
    except StopIteration:
        pass
    except Exception as e:
        log.error("Fundamentals update failed: %s", e)
        notes.append("Couldn't update financial statements today; scores use the last saved data.")
    fund = fundamentals.load_all(conn)

    # 4b. Exchange rates for companies that report in another currency (e.g. USD coal miners)
    foreign = {(d.get("currency") or "IDR").upper() for d in fund.values()} - {"IDR"}
    fx = store.load_fx(conn)
    if foreign and not args.offline:
        try:
            new = demo.demo_fx(foreign) if args.demo else __import__("prices").fetch_fx(foreign)
            store.save_fx(conn, new)
            fx.update(new)
        except Exception as e:
            log.warning("Exchange rate download failed (%s); using the last saved rates", e)
    missing_fx = sorted(foreign - set(fx))
    if missing_fx:
        notes.append("No exchange rate for " + ", ".join(missing_fx) + ", so companies reporting in "
                     "that currency have no value figures today.")
    m = scoring.score(m, fund, cfg, fx)
    missing = sum(1 for c in liquid if c not in fund)
    if missing:
        notes.append(f"{missing} liquid stocks have no financial statements yet (still downloading, "
                     "or not on Yahoo), so they have no score.")
    if cfg.get("exclude_distress", True):
        hit = m["passes"] & m["distress"]
        m.loc[hit, "fail_reason"] = "financial distress (Altman Z)"
        m.loc[hit, "passes"] = False

    data_date = prices["date"].max().strftime("%Y-%m-%d")
    prev_date, prev_codes = store.previous_screen(conn, data_date)
    if not args.offline:
        store.save_screen(conn, data_date, m[m["passes"]])

    # 5. Save the results for the website (table web_snapshot)
    report.build_report(m, conn, data_date, prev_date, prev_codes, cfg, notes, market=market, index=idx)
    log.info("Done: %d of %d stocks pass. Results saved in %s",
             int(m["passes"].sum()), len(m), data_dir / "idx.sqlite")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        logging.getLogger("run").exception("Run failed")
        sys.exit(1)
