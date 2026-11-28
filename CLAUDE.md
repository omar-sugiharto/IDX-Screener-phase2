# IDX Screener

A free, personal-scale tool that screens stocks on the Indonesia Stock Exchange (IDX) every weekday
and shows the results on a simple website. Owned by two Indonesian investors who don't write code
themselves; Claude Code does most of the building.

## Target user
People like the owners: full-time workers with money in IDX stocks who don't have time to research.
- **Why they invest:** money in the bank loses value (low interest, high inflation, weakening Rupiah).
  They want returns from **dividends** and from **share prices rising on good fundamentals**: growing
  assets, improving returns (ROE/ROA), a good track record.
- **How they invest:** no day trading. They hold good companies, and they are happy to **rotate money
  between sectors when the cycle turns** (e.g. take money out of coal near its winter peak, put it back
  in summer).
- **Their problem:** knowing when a sector's cycle turns means watching coal, oil, gas and ammonia
  prices, the BI rate, the Fed rate, the Rupiah, etc. Full-time workers can't follow all of that.
- **What the site does for them:** screens the stocks, watches those outside numbers, and says in plain
  words what they mean for each sector and stock. Rule-based, no predictions or AI. Judge every feature
  against this user: clarity and long-term value over more signals or speed.

## Hard requirements
- **Free data and tools only.** No paid APIs.
- **No AI at runtime.** The app must run and be maintainable by an Indonesian developer without
  any AI. Prefer the most common Indonesian web stack (Laravel + React) and plain, well-documented code.
- **Simple, light UI that an elderly person can understand.** Large text, plain-language verdicts,
  numbers hidden behind "show more". Light colours only. The owners rejected a dark, crypto-wallet
  (Hyperliquid-style) look and a dense dashboard. No jargon (Piotroski, Altman Z, earnings yield)
  on main views; explain in everyday words and compare with "the typical stock on today's list".
- Not investment advice; keep the disclaimer in the footer.

## Layout
```
run_daily.py          Python data engine: download, screen, score, save (weekdays 18:00 via Task Scheduler)
src/                  universe.py (IDX stock list), prices.py (Yahoo .JK prices, ^JKSE), metrics.py,
                      fundamentals.py (Yahoo annual statements), scoring.py, store.py (SQLite), report.py
config.json           thresholds and weights
website/              Laravel 13 + React 19 (TypeScript) + Inertia, from Laravel's official React starter kit
setup.bat, run_now.bat  Windows: first-time setup (venv, scheduled task, first run); run the screen by hand
setup-ubuntu.sh,        Ubuntu/WSL: one-time setup of screener + website (--demo for fake data);
start-ubuntu.sh         start the website at http://localhost:8000. Keep the project in the Linux home, not /mnt/c
```

## Data flow
1. `run_daily.py` writes `data/idx.sqlite` (tables: prices, fundamentals, screen_history, index_prices,
   **web_snapshot**). `python run_daily.py --offline` rebuilds from saved data in seconds, no downloads.
   `--demo` uses fake data in data_demo/.
2. `web_snapshot` has two rows: `meta` (date, market summary incl. IHSG and up/down counts, counts,
   median "typical" figures, stocks that joined/left the list, notes) and `stocks` (one JSON object per stock).
3. Laravel reads it read-only through DB connection `screener` (`SCREENER_DB=../data/idx.sqlite` in
   website/.env) in `app/Services/ScreenerData.php`; `ScreenerController` passes it to React pages.

## Screening and scoring (research-based)
- Liquidity screen: average 20-day traded value >= Rp 10 bn, price >= Rp 50, not on Papan Pemantauan
  Khusus, traded on the latest day.
- Score = 40% value (earnings yield, book/price, dividend yield ranks) + 30% quality (gross profit/assets,
  ROE; banks: ROE, ROA among banks) + 20% Piotroski F-score; -10 if shares grew > 2%.
- Flags: Distress (Altman Z < 1.81, excluded by default), M-score (Beneish > -1.78), Dilution.
- Why: on IDX, value is the strongest factor (152-characteristic study 1991-2022); quality works mainly
  for non-Sharia stocks; momentum, accruals and low-risk were not significant. Price-prediction AI on IDX
  is about a coin flip. Useful event signals for later: post-earnings drift (~30 days), director buying.

## Website
- Routes (routes/web.php): `/` home, `/list`, `/changes`, `/stock/{code}`, `/search?q=`.
  Starter-kit login/register/settings are kept for future watchlists.
- Pages: `resources/js/pages/{home,list,changes,stock,search}.tsx`; components in
  `resources/js/components/screener/`; verdict rules, thresholds and wording in `resources/js/lib/screener.ts`;
  frame in `resources/js/layouts/site-layout.tsx`. Light theme is forced.
- Windows: `website/setup-web.bat` once (needs Laravel Herd for PHP, Composer, Node), then
  `website/start-web.bat` (http://localhost:8000, Vite live reload).

## Known issues / next steps
- USD reporters (ADRO, ADMR, AADI, other coal/mining) fixed 2026-11-28: fundamentals store Yahoo's
  `financialCurrency`; scoring converts market value with today's rate (table fx_rates, Yahoo `USDIDR=X`).
  Uses today's rate, not the rate on the report date. Not yet checked against real Yahoo data.
- Median dividend across the list comes out as 0; check whether Yahoo is missing dividend rows.
- Verdict thresholds (cheap >= 60/100, profitable ROE > 8%, weak report card <= 1/3) are first guesses.
- Website confirmed working end to end on WSL Ubuntu with demo data (2026-11-28); not yet with real
  data, and the Windows (Herd) setup is still unconfirmed.
- Phase 3: IDX announcements and news headlines tagged by keyword rules (no AI). Phase 4: watchlist,
  Telegram/email alerts, tracking how past picks performed.

## Working notes
- Never commit data/, output/, logs/, .venv/, website/vendor, website/node_modules or .env files.
- Don't write SQLite files over network or VM-mounted folders (caused a "disk I/O error" once);
  work on a local copy.
- Keep .bat files CRLF.
