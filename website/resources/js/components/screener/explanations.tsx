import { Check, X } from 'lucide-react';
import {
    billions,
    CHEAP_SCORE,
    CHECK_WORDS,
    isCheap,
    isHealthy,
    num,
    pct,
    rupiah,
} from '@/lib/screener';
import type { Stock, Typical } from '@/types/screener';

function TypicalNote({ children }: { children: React.ReactNode }) {
    return <span className="mt-0.5 block text-sm text-slate-500">{children}</span>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-xl font-bold">{title}</h2>
            <div className="space-y-3">{children}</div>
        </section>
    );
}

/** Why the stock does (or doesn't) look cheap, in everyday words. */
export function WhyCheap({ stock: s, typical: t }: { stock: Stock; typical: Typical }) {
    const parts: React.ReactNode[] = [];

    if (s.earnings_yield != null) {
        parts.push(
            s.earnings_yield > 0 ? (
                <p key="ey">
                    At today's price, the company would need about{' '}
                    <b>{num(1 / s.earnings_yield)} years</b> of its current profit to earn back what you
                    pay for it. Fewer years means cheaper.
                    {t.earnings_yield ? <TypicalNote>Typical stock on today's list: {num(1 / t.earnings_yield)} years.</TypicalNote> : null}
                </p>
            ) : (
                <p key="ey">It made a loss last year, so its price can't be compared with its profit.</p>
            ),
        );
    }

    if (s.book_to_market != null && s.book_to_market > 0) {
        const pb = 1 / s.book_to_market;
        parts.push(
            <p key="bm">
                You pay <b>Rp {num(pb, 2)}</b> for every Rp 1 the company owns after paying all its debts.{' '}
                {pb < 1
                    ? "That's less than what it owns, like buying Rp 1 for less than Rp 1."
                    : 'Below Rp 1 would mean you pay less than what it owns.'}
                {t.book_to_market ? <TypicalNote>Typical stock on today's list: Rp {num(1 / t.book_to_market, 2)}.</TypicalNote> : null}
            </p>,
        );
    }

    if (s.dividend_yield != null) {
        parts.push(
            s.dividend_yield > 0 ? (
                <p key="dy">
                    Last year it paid out about <b>Rp {num(s.dividend_yield * 100)}</b> in dividends for every Rp
                    100 of shares you'd buy today.
                    {t.dividend_yield != null ? <TypicalNote>Typical stock on today's list: Rp {num(t.dividend_yield * 100)}.</TypicalNote> : null}
                </p>
            ) : (
                <p key="dy">It paid no dividend last year.</p>
            ),
        );
    }

    if (parts.length && s.fin_currency && s.fin_currency !== 'IDR') {
        parts.push(
            <TypicalNote key="cur">
                This company reports its results in {s.fin_currency === 'USD' ? 'US dollars' : s.fin_currency}. We
                convert them to rupiah at today's exchange rate before comparing them with the share price.
            </TypicalNote>,
        );
    }

    if (!parts.length) {
        return (
            <Panel title="How cheap is it?">
                <p>There isn't enough financial data for this stock yet.</p>
            </Panel>
        );
    }

    return (
        <Panel title={isCheap(s) ? 'Why it looks cheap' : 'How cheap is it?'}>
            {parts}
            {s.value_score != null ? (
                <p className="rounded-xl bg-slate-100 px-4 py-3 font-semibold">
                    Putting these together, it scores <b>{Math.round(s.value_score)} out of 100</b> for
                    cheapness against the other stocks on today's list. {CHEAP_SCORE} or more counts as cheap.
                </p>
            ) : null}
        </Panel>
    );
}

/** Why the company does (or doesn't) look healthy, including the 9 yearly checks. */
export function WhyHealthy({ stock: s, typical: t }: { stock: Stock; typical: Typical }) {
    const z = s.altman_z;

    return (
        <Panel title={isHealthy(s) ? 'Why it looks healthy' : 'How healthy is it?'}>
            {s.roe != null ? (
                <p>
                    For every Rp 100 its shareholders have put in, it earned <b>Rp {num(s.roe * 100)}</b> profit
                    last year. Above Rp 8 counts as profitable.
                    {t.roe != null ? <TypicalNote>Typical stock on today's list: Rp {num(t.roe * 100)}.</TypicalNote> : null}
                </p>
            ) : (
                <p>There isn't enough financial data to judge its profit yet.</p>
            )}

            {s.is_fin ? (
                <>
                    {s.roa != null ? (
                        <p>
                            For every Rp 100 the bank holds, it earned <b>Rp {num(s.roa * 100, 2)}</b>.
                            {t.roa_fin != null ? (
                                <TypicalNote>Typical bank or finance company on today's list: Rp {num(t.roa_fin * 100, 2)}.</TypicalNote>
                            ) : null}
                        </p>
                    ) : null}
                    <p className="text-sm text-slate-600">
                        This is a bank or finance company. The yearly report card we use for other companies is
                        built for ordinary businesses, so banks are judged on profit, compared with other financial
                        companies.
                    </p>
                </>
            ) : s.f_checks?.length ? (
                <>
                    <p>
                        Yearly report card: it passed <b>{s.f_checks.filter((c) => c[1]).length} of {s.f_checks.length}</b>{' '}
                        checks comparing its latest year with the year before.
                    </p>
                    <ul className="space-y-1.5">
                        {s.f_checks.map(([key, ok]) => (
                            <li key={key} className="flex items-start gap-2.5">
                                <span
                                    className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-white ${ok ? 'bg-green-600' : 'bg-slate-400'}`}
                                    aria-label={ok ? 'Passed' : 'Not passed'}
                                >
                                    {ok ? <Check className="size-4" /> : <X className="size-4" />}
                                </span>
                                <span>{(CHECK_WORDS[key] ?? [key, key])[ok ? 0 : 1]}</span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : null}

            {!s.is_fin && z != null ? (
                <p>
                    {z >= 2.99 ? (
                        <>Debt test: <b>safe</b>. Its earnings and assets comfortably cover what it owes.</>
                    ) : z >= 1.81 ? (
                        <>Debt test: <b>in between</b>. No alarm, but not comfortably safe either.</>
                    ) : (
                        <>Debt test: <b>danger zone</b>. Companies with numbers like this have often struggled to pay their debts.</>
                    )}
                </p>
            ) : null}
        </Panel>
    );
}

/** Every figure, for people who want the numbers. */
export function NumbersTable({ stock: s }: { stock: Stock }) {
    const rows: [string, string][] = [
        ['Price now', rupiah(s.close)],
        ['Change over 5 days', pct(s.chg_5d)],
        ['Change over 20 days', pct(s.chg_20d)],
        ['Below its 1-year high by', s.from_high == null ? 'n/a' : pct(Math.abs(s.from_high), 0)],
        ['Money traded per day (average)', billions(s.avg_value_20d)],
        ['Profit as % of price', pct(s.earnings_yield)],
        ['Dividend as % of price', pct(s.dividend_yield)],
        ["Return on shareholders' money", pct(s.roe)],
        ['Overall score (0 to 100)', s.score == null ? 'n/a' : String(Math.round(s.score))],
        ['Sector', s.sector ?? 'n/a'],
        ['Board', s.board ?? 'n/a'],
        ['Latest yearly report', s.fiscal_end ?? 'n/a'],
    ];

    return (
        <details className="rounded-2xl border border-slate-200 bg-white p-5">
            <summary className="cursor-pointer text-lg font-semibold text-blue-700">Show all the numbers</summary>
            <table className="mt-3 w-full">
                <tbody>
                    {rows.map(([k, v]) => (
                        <tr key={k} className="border-t border-slate-100">
                            <td className="py-2 pr-4">{k}</td>
                            <td className="py-2 text-right font-semibold">{v}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </details>
    );
}
