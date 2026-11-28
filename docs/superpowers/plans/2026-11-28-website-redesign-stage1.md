# Website Redesign Stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the text-heavy screener pages with compact, visual pages, predictable navigation and a "How we score" method page.

**Architecture:** Python adds IHSG history and screen thresholds to `web_snapshot.meta`. Laravel gets a `/method` route, an exact-code search redirect, a `/changes` → `/` redirect and per-stock price history. React pages are rebuilt around one shared sortable `StockTable`, Recharts line charts and small score bars.

**Tech Stack:** Python 3 + pandas + pytest; Laravel 13 + PHPUnit; React 19 + TypeScript + Inertia + Tailwind; Recharts.

**Spec:** `docs/superpowers/specs/2026-11-28-website-redesign-design.md`

## Global Constraints
- Free data only; no AI at runtime; Laravel + React; disclaimer stays in the footer.
- Light theme only. Accent blue; green/amber/red only for good/careful/warning. No dark or crypto look.
- Base text 16px (`text-base`), tables 14px (`text-sm`), content width `max-w-6xl`.
- Menu: `Market` (`/`), `All stocks` (`/list`), `How we score` (`/method`), search box on every page. No "Sectors" item yet.
- No placeholders for stage 2/3 features (season, drivers, sectors).
- Technical names appear only next to a plain label plus a link to `/method#<anchor>`.
- Method anchors (exact): `basic-checks`, `ranking`, `cheap`, `healthy`, `report-card`, `debt-test`, `accounts-check`, `new-shares`, `why-this-method`, `sources`.
- Laravel reads the screener DB read-only.
- Charts use `recharts`; tables are plain HTML with client-side sorting (no grid library).

## Review Focus
1. **Empty or missing data** (no DB yet, a stock with no fundamentals, a bank with no report card, fewer than 2 IHSG points): pages render with a short "no data" text, never crash. Tests: Task 2 `test_pages_render_without_database`, Task 1 `test_meta_handles_short_index`.
2. **Old snapshot without the new meta keys** (website updated before the next Python run): pages render; chart and thresholds are hidden. Test: Task 2 `test_pages_render_with_old_snapshot`.
3. **Search with lowercase or spaces** (" essa "): goes straight to `/stock/ESSA`; an unknown code shows results, not a 404. Test: Task 2 `test_search_exact_code_redirects`.
4. **Phone width (≈390px):** the page never scrolls sideways; tables scroll inside their box with code/name visible. Check: Task 6 screenshots.
5. **Sorting nulls:** stocks with no value for a column sort last in both directions. Test: Task 3 `sortStocks` checks via `vp check` type-safety plus the manual check in Task 6.

---

### Task 1: Snapshot data for charts and the method page (Python)

**Files:**
- Modify: `src/prices.py` (`fetch_index` default period `"2y"`)
- Modify: `src/report.py` (`build_report`, `_save_web_snapshot`)
- Modify: `run_daily.py` (pass the IHSG frame to `build_report`)
- Create: `tests/test_report.py`, `requirements-dev.txt` (`pytest>=8`)

**Interfaces:**
- Produces in `meta`: `ihsg_history: list[{"date": "YYYY-MM-DD", "close": float}]` (oldest first, up to 2 years) and `thresholds: {"min_avg_value_idr", "min_price", "exclude_boards", "dilution_threshold", "dilution_penalty", "weights": {"value","quality","fscore"}, "exclude_distress"}` copied from config.json.
- `build_report(m, conn, data_date, prev_date, prev_codes, cfg, notes, market=None, index=None)`; `index` is a DataFrame with `date`, `close` or None.

- [ ] **Step 1: Write failing tests** in `tests/test_report.py` using an in-memory SQLite connection and a 3-stock DataFrame with the columns `build_report` reads:
  - `test_meta_has_ihsg_history`: index of 3 days → `meta["ihsg_history"] == [{"date": "2026-11-24", "close": 7000.0}, …]`, oldest first.
  - `test_meta_has_thresholds`: `meta["thresholds"]["min_price"] == 50` and `weights == {"value": 0.4, "quality": 0.3, "fscore": 0.2}` from a cfg dict.
  - `test_meta_handles_short_index`: `index=None` → `meta["ihsg_history"] == []`.
- [ ] **Step 2:** Run `.venv/bin/python -m pytest tests -q` → 3 failures.
- [ ] **Step 3:** Implement. History rows from `index` (dates formatted `%Y-%m-%d`, closes as float); thresholds from `cfg` with the defaults scoring already uses (`dilution_threshold` 0.02, `dilution_penalty` 10, weights 0.4/0.3/0.2, `exclude_distress` True).
- [ ] **Step 4:** Run tests → pass. Run `python run_daily.py --demo` → "Done".
- [ ] **Step 5:** Commit `feat: add IHSG history and thresholds to the web snapshot`.

### Task 2: Laravel routes and data (method page, search, redirects, price history)

**Files:**
- Modify: `website/routes/web.php`, `website/app/Http/Controllers/ScreenerController.php`, `website/app/Services/ScreenerData.php`
- Create: `website/tests/Feature/ScreenerPagesTest.php`, `website/tests/Fixtures/ScreenerDb.php` (builds a temp SQLite file with `web_snapshot` and `prices`)

**Interfaces:**
- `ScreenerData::priceHistory(string $code, int $days = 260): list<array{date: string, close: float}>`: oldest first, reads table `prices`; `[]` if the table or code is missing.
- Routes: `GET /method` → Inertia page `method` with `common()` props; `GET /changes` → 301 to `/`; `GET /search?q=` → redirect to `/stock/{CODE}` when trimmed, upper-cased `q` equals a known code, else the `search` page as today.
- `stock` page props gain `history` (from `priceHistory`).
- `home` props become: `common()`, `top` (first 10 of `ranked()`), `entered`, `left` (refs), `busy` (5).
- `list` props unchanged (`stocks` = `ranked()`).

- [ ] **Step 1: Write failing tests** (fixture DB with 3 stocks ESSA/BBRI/PTBA, meta incl. `ihsg_history`, and 5 price rows for ESSA; point `database.connections.screener.database` at it in `setUp`):
  - `test_method_page_renders` → 200, component `method`.
  - `test_changes_redirects_home` → 301 to `/`.
  - `test_search_exact_code_redirects`: `/search?q=%20essa%20` → redirect `/stock/ESSA`; `/search?q=zzz` → 200 component `search`.
  - `test_stock_page_has_history` → prop `history` has 5 items, oldest first.
  - `test_home_has_top_ten_and_changes` → props `top`, `entered`, `left`, `busy` exist.
  - `test_pages_render_without_database` (SCREENER_DB pointing at a missing file) → `/`, `/list`, `/method` return 200.
  - `test_pages_render_with_old_snapshot` (meta without `ihsg_history`/`thresholds`) → `/` and `/method` return 200.
- [ ] **Step 2:** Run `php artisan test --filter=ScreenerPagesTest` → failures.
- [ ] **Step 3:** Implement routes, controller methods and `priceHistory` (query builder on connection `screener`, wrapped in try/catch like `load()`).
- [ ] **Step 4:** Run the filter again → pass; run `php artisan test` → no new failures.
- [ ] **Step 5:** Commit `feat: method route, code search redirect, price history`.

### Task 3: Frame and shared building blocks

**Files:**
- Modify: `website/package.json` (add `recharts`), `website/resources/js/layouts/site-layout.tsx`, `website/resources/js/app.tsx` (`SCREENER_PAGES` adds `method`), `website/resources/js/types/screener.ts`, `website/resources/js/lib/screener.ts`
- Create in `website/resources/js/components/screener/`: `stock-table.tsx`, `score-bar.tsx`, `line-chart.tsx`, `warning-tags.tsx`, `help-link.tsx`
- Modify: `CLAUDE.md` (replace the "elderly person" requirement with the spec's wording; update the Website section)

**Interfaces:**
- Types: `Meta.ihsg_history?: PricePoint[]`, `Meta.thresholds?: Thresholds`, `PricePoint = {date: string; close: number}`.
- `lib/screener.ts`: `sortStocks(stocks: Stock[], key: SortKey, dir: 'asc'|'desc'): Stock[]` (nulls last in both directions); `type SortKey = 'rank'|'code'|'sector'|'close'|'chg_1d'|'value_score'|'quality_score'|'f_pct'|'dividend_yield'`.
- `<StockTable stocks={Stock[]} sortable?={boolean} filters?={boolean} />`: columns rank, stock (code + name, sticky on narrow screens), sector, price, today, Cheap, Healthy, Report card (`7/9` or "bank"), Dividend %, Warnings. Each row links to `/stock/{code}`. Column titles carry `<HelpLink anchor="…"/>`.
- `<ScoreBar value={number|null} />`: 0–100 bar + number, colour green ≥60, amber ≥40, red below.
- `<LineChart points={PricePoint[]} ranges?={('1M'|'3M'|'1Y')[]} />`: Recharts line, range buttons, renders "Not enough history yet" when fewer than 2 points.
- `<WarningTags stock={Stock} />`: tags "Debt" (red, Distress), "Accounts" (amber, M-score), "New shares" (amber, Dilution), each linking to its method anchor.
- `<HelpLink anchor={string} />`: small "?" link to `/method#anchor` with an accessible label.

- [ ] **Step 1:** `npm install recharts` (record the exact version in package.json/package-lock).
- [ ] **Step 2:** Implement the layout: menu per Global Constraints with `aria-current`, search box always visible, `max-w-6xl`, `text-base`, footer disclaimer unchanged.
- [ ] **Step 3:** Implement the components and `sortStocks`.
- [ ] **Step 4:** Run `npm run check` and `npm run build` → no errors.
- [ ] **Step 5:** Commit `feat: new site frame, stock table, score bars and charts`.

### Task 4: Market and All stocks pages

**Files:**
- Modify: `website/resources/js/pages/home.tsx`, `website/resources/js/pages/list.tsx`
- Delete: `website/resources/js/pages/changes.tsx`

**Interfaces:** Consumes Task 2 props and Task 3 components.

- [ ] **Step 1:** Market: notes; IHSG card (close, change, `LineChart` from `meta.ihsg_history` with 1M/3M/1Y, "X up · Y down · Z flat", "N of M passed the basic checks" linking to `/method#basic-checks`); "Top picks today" = `StockTable` with `top`, no filters, plus "See all N stocks →"; "Changes today" block: Joined / Left / Unusually busy chips ("3.1× normal volume").
- [ ] **Step 2:** All stocks: title with date and counts, `StockTable` with sorting, sector filter and text filter; one-line note linking to `/method#ranking`.
- [ ] **Step 3:** `npm run check && npm run build` → no errors.
- [ ] **Step 4:** Commit `feat: compact Market and All stocks pages`.

### Task 5: Stock page and method page

**Files:**
- Modify: `website/resources/js/pages/stock.tsx`
- Create: `website/resources/js/pages/method.tsx`, `website/resources/js/components/screener/key-numbers.tsx`, `website/resources/js/components/screener/report-card.tsx`
- Modify/Delete: `components/screener/explanations.tsx` (remove `WhyCheap`/`WhyHealthy`; keep or move `NumbersTable` only if still used), remove now-unused `stock-card.tsx`, `score-bars.tsx`, `reason-list.tsx`, `stock-row.tsx`, `change-text.tsx` if unused.

**Interfaces:**
- `<KeyNumbers stock={Stock} typical={Typical} />`: tiles: Years to earn back price (`1/earnings_yield`, "loss" if ≤0), Price vs. what it owns (`1/book_to_market`), Dividend %, ROE (banks: also ROA), Debt test (Altman Z: ≥2.99 safe, ≥1.81 in between, else danger; "not used for banks"), New shares (%). Each shows the typical value where `meta.typical` has one, and a `HelpLink`. USD reporters get the one-line conversion note.
- `<ReportCard checks={CheckResult[]|null} />`: 3×3 ✓/✗ grid with short labels from `CHECK_WORDS`.

- [ ] **Step 1:** Stock page per spec: header line (name, code, sector, price, change, verdict tag, "No. R of N today"), `LineChart` from `history` (1M/3M/1Y), four `ScoreBar`s in one row (Cheap, Healthy, Report card %, Dividend; banks: "not used for banks"), `KeyNumbers`, `ReportCard`, warnings with one-line reasons. "Not on today's list: <reason>" when it didn't pass.
- [ ] **Step 2:** Method page: contents list, then one section per anchor with the exact formulas and thresholds (from `meta.thresholds` when present, otherwise the config.json defaults written in the text), why-this-method with the limits and biases listed in the spec, and sources: Graham & Dodd (1934); Fama & French (1992); Novy-Marx (2013) "The other side of value"; Greenblatt (2005) "The Little Book That Beats the Market"; Piotroski (2000); Altman (1968); Beneish (1999); the IDX 1991–2022 multi-characteristic study.
- [ ] **Step 3:** `npm run check && npm run build` → no errors; `php artisan test` passes.
- [ ] **Step 4:** Commit `feat: one-screen stock page and How we score page`.

### Task 6: End-to-end check with demo data

**Files:** none new (fix whatever the check finds).

- [ ] **Step 1:** `python run_daily.py --demo`, `SCREENER_DB=../data_demo/idx.sqlite`, `npm run build`, `php artisan serve`.
- [ ] **Step 2:** Playwright screenshots of `/`, `/list`, `/stock/ITMG` (USD reporter), `/stock/BBRI` (bank), `/method` at 1280px and 390px; confirm: no sideways page scroll at 390px, charts drawn, every (?) opens the right anchor, `/changes` lands on `/`, searching "itmg" opens ITMG.
- [ ] **Step 3:** Fix issues found, rerun checks, commit `fix: issues found in end-to-end check`.
