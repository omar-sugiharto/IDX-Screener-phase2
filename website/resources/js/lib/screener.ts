// Plain-language wording and the rules behind each verdict.
// Thresholds live here so they are easy to find and change.

import type { Stock } from '@/types/screener';

export const CHEAP_SCORE = 60; // cheapness score (0-100) at or above which a stock "looks cheap"
export const PROFITABLE_ROE = 0.08; // profit on shareholders' money above 8% a year counts as profitable
export const WEAK_REPORT_CARD = 1 / 3; // passing a third of the yearly checks or fewer is weak
export const STRONG_REPORT_CARD = 2 / 3;

export type Tone = 'good' | 'warn' | 'bad' | 'none';

export const pct = (x: number | null | undefined, digits = 1): string =>
    x == null ? 'n/a' : `${(x * 100).toFixed(digits)}%`;

export const rupiah = (x: number | null | undefined): string =>
    x == null ? 'n/a' : `Rp ${Math.round(x).toLocaleString('en-US')}`;

export const num = (x: number, digits = 1): string =>
    x.toLocaleString('en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });

export const billions = (x: number | null | undefined): string =>
    x == null ? 'n/a' : `Rp ${num(x / 1e9)} billion`;

export function longDate(iso: string | null | undefined): string {
    if (!iso) {
        return '';
    }
    const d = new Date(`${iso}T00:00:00`);

    return Number.isNaN(d.getTime())
        ? iso
        : d.toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          });
}

export const isCheap = (s: Stock): boolean =>
    s.value_score != null && s.value_score >= CHEAP_SCORE;

export const isHealthy = (s: Stock): boolean =>
    s.roe != null &&
    s.roe > PROFITABLE_ROE &&
    (!s.f_score || !s.f_max || s.f_score / s.f_max > WEAK_REPORT_CARD);

export interface Assessment {
    good: string[];
    warn: string[];
    bad: string[];
    verdict: string;
    tone: Tone;
}

/** The short verdict and the tick / warning lines shown on every stock card. */
export function assess(s: Stock): Assessment {
    const good: string[] = [];
    const warn: string[] = [];
    const bad: string[] = [];
    const flags = s.flags ?? '';

    if (isCheap(s)) {
        good.push('Cheap for what it earns and owns');
    } else if (s.value_score != null && s.value_score < 40) {
        warn.push('Not especially cheap');
    }

    if (s.roe != null && s.roe > PROFITABLE_ROE) {
        good.push(
            `Profitable: earns ${pct(s.roe, 0)} a year on shareholders' money`,
        );
    } else if (s.roe != null && s.roe <= 0) {
        bad.push('Lost money in its last full year');
    }

    if (s.f_score != null && s.f_max) {
        const share = s.f_score / s.f_max;
        if (share >= STRONG_REPORT_CARD) {
            good.push(
                `Strong yearly report card (${s.f_score} out of ${s.f_max})`,
            );
        } else if (share <= WEAK_REPORT_CARD) {
            warn.push(
                `Weak yearly report card (${s.f_score} out of ${s.f_max})`,
            );
        }
    }

    if (s.dividend_yield != null && s.dividend_yield > 0.01) {
        good.push(`Pays a dividend (${pct(s.dividend_yield)} of the price)`);
    }
    if (flags.includes('Dilution')) {
        warn.push('Issued new shares recently, which shrinks your slice');
    }
    if (flags.includes('M-score')) {
        warn.push('Its accounts look unusual, so read them with care');
    }
    if (flags.includes('Distress')) {
        bad.push('Debt warning: it may struggle to pay what it owes');
    }

    const cheap = isCheap(s);
    const healthy = isHealthy(s);
    const real = warn.filter((w) => !w.startsWith('Not especially'));

    let verdict: string;
    let tone: Tone;
    if (bad.length) {
        [verdict, tone] = ['Be careful', 'bad'];
    } else if (cheap && real.length) {
        verdict =
            real.length > 1
                ? `Cheap, but check ${real.length} things`
                : 'Cheap, but check one thing';
        tone = 'warn';
    } else if (cheap && healthy) {
        [verdict, tone] = ['Looks cheap and healthy', 'good'];
    } else if (healthy && !real.length) {
        [verdict, tone] = ['Healthy, but not cheap', 'none'];
    } else if (cheap) {
        [verdict, tone] = ['Cheap, but health unclear', 'warn'];
    } else if (good.length || warn.length) {
        [verdict, tone] = ['Mixed picture', 'warn'];
    } else {
        [verdict, tone] = ['Not enough data', 'none'];
    }

    return { good, warn, bad, verdict, tone };
}

export type SortKey =
    | 'rank'
    | 'code'
    | 'sector'
    | 'close'
    | 'chg_1d'
    | 'value_score'
    | 'quality_score'
    | 'f_pct'
    | 'dividend_yield';

/**
 * Sort a copy of the list. 'rank' is the order the list came in (best score first).
 * Stocks without a value for the column always go to the bottom, in both directions.
 */
export function sortStocks(
    stocks: Stock[],
    key: SortKey,
    dir: 'asc' | 'desc',
): Stock[] {
    const indexed = stocks.map((s, i) => ({ s, i }));
    const value = (x: { s: Stock; i: number }): number | string | null =>
        key === 'rank' ? x.i : (x.s[key] as number | string | null);
    indexed.sort((a, b) => {
        const va = value(a);
        const vb = value(b);
        if (va == null && vb == null) return a.i - b.i;
        if (va == null) return 1;
        if (vb == null) return -1;
        const cmp =
            typeof va === 'string'
                ? va.localeCompare(String(vb))
                : va - (vb as number);
        return (dir === 'asc' ? cmp : -cmp) || a.i - b.i;
    });
    return indexed.map((x) => x.s);
}

/** The nine yearly report-card checks, as [passed, failed] wording. */
export const CHECK_WORDS: Record<string, [string, string]> = {
    profit: ['Made a profit last year', 'Made a loss last year'],
    cash: [
        'Its business brought in real cash',
        'Its business used up more cash than it brought in',
    ],
    roa_up: [
        'Earned more on what it owns than the year before',
        'Earned less on what it owns than the year before',
    ],
    cash_backed: [
        'Its profit is backed by cash, not just accounting entries',
        'Cash coming in was lower than its reported profit',
    ],
    debt_down: [
        'Long-term debt stayed the same or went down',
        'Took on more long-term debt',
    ],
    liquidity_up: [
        'Better able to pay its bills due this year',
        'Less able to pay its bills due this year',
    ],
    no_new_shares: [
        'Did not print new shares',
        'Printed new shares, so each share owns a smaller slice',
    ],
    margin_up: [
        'Keeps more of each sale as profit than before',
        'Keeps less of each sale as profit than before',
    ],
    turnover_up: [
        'Sold more for each rupiah of assets than before',
        'Sold less for each rupiah of assets than before',
    ],
};

export const TONE_CLASSES: Record<Tone, string> = {
    good: 'bg-green-100 text-green-900',
    warn: 'bg-amber-100 text-amber-900',
    bad: 'bg-red-100 text-red-900',
    none: 'bg-slate-100 text-slate-800',
};
