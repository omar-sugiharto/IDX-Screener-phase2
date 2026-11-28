# Website redesign: method, visuals, navigation (stage 1 of 3)

Date: 2026-11-28. Status: waiting for owner approval.

## Why
Friends of the owners, who are the real target users, tried the site and said:
- They can't see the method: why "cheap", why "healthy", whose rules, what "basic checks" and
  "debt test" are, and how the ranking works.
- There's too much text, too few visuals, and too little decision-useful information in the text.
- The font is too big and there's too much whitespace.
- Navigation is bad: you should know what you'll get before you click.

The target user (see CLAUDE.md) is a full-time worker who invests long term, rotates between
sectors with the cycle, and wants the site to do the watching for them. They are comfortable with
numbers when they're shown compactly and explained.

## Goals (stage 1)
- A **"How we score" page** that answers every method question, with sources.
- **Denser, more visual pages:** charts, compact tables, small bars, and numbers instead of paragraphs.
- **Predictable navigation:** a fixed menu, links that say where they go, no in-between pages.
- Every number on the site **links to its calculation** on the method page.

## Non-goals (stage 1)
- Season strip (stage 2), the drivers, the Sectors page and the sector notes (stage 3).
- USD/IDR, global liquidity, cron, watchlists and logins (later; agreed with the owner).
- Any change to how stocks are screened or scored.

## Anti-goals
- A dense trading-terminal look (dark, crypto-style, many tiny widgets). The owners rejected it
  earlier. The look stays light and calm, with **more information per screen, not more decoration**.
- Empty placeholders for stage 2 and 3 features. Nothing is shown until it works.
- Jargon without explanation. Technical names (Piotroski, Altman Z) may appear, but only next to a
  plain-language label and a link to the method page.

## Approaches considered
- **A. Build in stages, each one usable (chosen by the owner).** Stage 1 is the new look,
  navigation and method page using the data we already have. Stage 2 adds the season strip,
  stage 3 the drivers and the Sectors page. The owner sees stage 1 quickly and can steer.
- B. A clickable mockup with fake data first: fastest to see, but everything gets built twice.
- C. Everything in one go: much later feedback, and a wrong layout would mean redoing all three stages.

## Change to the hard requirements (owner decision)
CLAUDE.md's "Simple, light UI that an elderly person can understand. Large text…" is replaced by:
*"Light, calm UI for busy investors: normal-size text, compact tables and charts, plain-language
labels with the exact numbers one click away. No dark/crypto look."*
The rest stays: free data only, no AI at runtime, Laravel + React, and the disclaimer in the footer.

## Pages

### Menu (every page)
`IDX Screener   Market   All stocks   How we score   [search box]`
- Search is in the menu bar on every page. An exact code (e.g. "ESSA") goes straight to that stock's
  page. Anything else shows the search results page as today.
- "Sectors" is added to the menu in stage 3, not before.
- `/list` → **All stocks**. `/changes` is removed: its content moves onto Market, and the old
  address redirects to `/` so bookmarks keep working.

### Market (`/`)
1. **IHSG card:** close, day change, a line chart with 1M / 3M / 1Y buttons, and one line
   "312 up · 205 down · 98 flat".
2. **Top picks today:** the first 10 rows of the same stock table used on All stocks, with
   "See all 78 stocks →" below it.
3. **Changes today:** a single compact block. Joined the list (chips), left the list (chips),
   unusually busy (chips with "3.1× normal volume"). Each chip links to the stock.
4. Data notes (e.g. "Couldn't reach IDX…") as a small notice at the top, as today.

### All stocks (`/list`)
- One table of every stock that passed the basic checks, ranked by score.
- Columns: rank, code + name, sector, price, today's change, **Cheap** (bar + number),
  **Healthy** (bar + number), **Report card** (e.g. 7/9), **Dividend %**, **Warnings** (small
  red/amber tags: Debt, Accounts, New shares).
- Click a column title to sort. A sector filter and a "type to filter" box sit above the table.
- Column titles have a small (?) linking to that calculation on the method page.
- On a phone the table scrolls sideways inside its box, with code and name kept visible; the
  page itself never scrolls sideways.

### Stock page (`/stock/{code}`)
1. **Header line:** name, code, sector, price, today's change, verdict tag ("Looks cheap and
   healthy"…), and "No. 3 of 78 today".
2. **Price chart:** 1 year of daily closes, from the `prices` table we already store.
3. **Scores:** four bars side by side (Cheap, Healthy, Report card, Dividend), each with its number.
   (Scores are ranks among today's list, so the typical stock is always about 50; no separate mark.)
   Banks show "not used for banks" for the report card, as the method page explains.
4. **Key numbers:** small tiles, each with the value, the typical stock's value and a (?) link:
   years to earn back the price (P/E), price vs. what it owns (P/B), dividend %, return on
   shareholders' money (ROE), debt test (Altman Z with safe / in between / danger), and new shares
   issued (%). For USD reporters, a one-line note that figures are converted at today's rate.
5. **Report card:** the 9 yes/no checks as a compact ✓/✗ grid with short labels.
6. **Warnings**, if any, as tags with a one-line reason each.
The long paragraphs (WhyCheap / WhyHealthy) are removed; their content moves into the method page.

### How we score (`/method`, new)
One page with a contents list at the top and an anchor per section:
- `#basic-checks`: the liquidity screen and its exact thresholds (from config.json via meta).
- `#ranking`: score = 40% cheap + 30% healthy + 20% report card, −10 for new shares; ranks are
  among today's passing stocks (0–100 = beats that % of them).
- `#cheap`: profit ÷ price, book ÷ price, dividend ÷ price, how each is ranked, and the
  USD-reporter conversion.
- `#healthy`: gross profit ÷ assets and ROE (banks: ROE and ROA, ranked among banks).
- `#report-card`: the 9 Piotroski checks, each written out.
- `#debt-test`: Altman Z, the formula, and the 1.81 / 2.99 zones; distressed stocks are excluded.
- `#accounts-check`: Beneish M-score > −1.78.
- `#new-shares`: dilution > 2% a year.
- `#why-this-method`: why value and quality (the IDX 1991–2022 study, Graham, Fama-French,
  Novy-Marx, Greenblatt, Piotroski, Altman, Beneish), and **limits and biases**: annual data only,
  Yahoo data can be wrong or late, ranks are relative to today's list, thresholds are first guesses,
  quality works mainly for non-Sharia stocks, not investment advice.
- `#sources`: the references.

## Look
- Base text 16px (today 18px), tables 14px, page width up to ~1150px (today ~770px),
  tighter padding.
- Light background, white cards, one accent colour (blue). Green / amber / red only for
  good / careful / warning.
- Charts: **Recharts** (React's most common chart library, used by shadcn's chart component).

## Data changes needed
- `prices.fetch_index`: download 2 years instead of 3 months, so the 1Y chart has data.
- `meta` gains `ihsg_history` (date, close), so the Market page needs no extra query.
- The stock page reads one stock's closes from the `prices` table (read-only, as today).
- `meta` gains the screen thresholds (min price, excluded boards, dilution threshold, weights)
  so the method page shows the real numbers.

## Left to the builder
- Exact component split, the table implementation (plain HTML table with client-side sorting; no
  heavy grid library), chart styling, and tooltip wording.
- Keep the existing helpers (`assess`, `CHECK_WORDS`, formatters) where they still fit; delete
  components that are no longer used.
- Check the pages at phone width (≈390px) and desktop width.

## How we'll know it worked
The owner and friends can, without reading paragraphs: see how the market did, see the top
picks with their key numbers, open a stock and judge it from one screen, and find the exact
calculation behind any number in one click.
