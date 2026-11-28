// Shapes of the data the Python screener saves and Laravel passes to the pages.
// All ratios are fractions: 0.05 means 5%.

export type CheckResult = [string, boolean];

export interface Stock {
    code: string;
    name: string | null;
    board: string | null;
    close: number | null;
    chg_1d: number | null;
    chg_5d: number | null;
    chg_20d: number | null;
    value_today: number | null;
    avg_value_20d: number | null;
    vol_ratio: number | null;
    from_high: number | null;
    passes: boolean;
    fail_reason: string | null;
    sector: string | null;
    /** Currency of the financial statements, e.g. "USD" for some coal miners (prices are always IDR). */
    fin_currency: string | null;
    fiscal_end: string | null;
    score: number | null;
    value_score: number | null;
    quality_score: number | null;
    div_score: number | null;
    f_score: number | null;
    f_max: number | null;
    f_pct: number | null;
    f_checks: CheckResult[] | null;
    earnings_yield: number | null;
    book_to_market: number | null;
    dividend_yield: number | null;
    roe: number | null;
    roa: number | null;
    is_fin: boolean | null;
    altman_z: number | null;
    beneish_m: number | null;
    share_growth: number | null;
    flags: string | null;
}

export interface StockRef {
    code: string;
    name: string | null;
}

export interface Typical {
    earnings_yield: number | null;
    book_to_market: number | null;
    dividend_yield: number | null;
    roe: number | null;
    roa_fin: number | null;
}

export interface Market {
    ihsg_date?: string;
    ihsg_close?: number;
    ihsg_chg?: number;
    up: number;
    down: number;
    unchanged: number;
}

export interface Meta {
    data_date: string;
    generated: string;
    prev_date: string | null;
    entered: string[];
    left: string[];
    spike_ratio: number;
    notes: string[];
    market: Market;
    counts: { checked: number; passing: number; scored: number };
    typical: Typical;
}

/** Props every screener page receives. */
export interface ScreenerPageProps {
    available: boolean;
    meta: Meta;
}
