import { billions, num, pct } from '@/lib/screener';
import { cn } from '@/lib/utils';
import type { Stock, Typical } from '@/types/screener';
import HelpLink from './help-link';

type Tone = 'good' | 'warn' | 'bad' | undefined;

function Tile({
    label,
    value,
    typical,
    anchor,
    tone,
    note,
}: {
    label: string;
    value: string;
    typical?: string | null;
    anchor: string;
    tone?: Tone;
    note?: string;
}) {
    return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <p className="text-xs text-slate-500">
                {label}
                <HelpLink
                    anchor={anchor}
                    label={`How "${label}" is calculated`}
                />
            </p>
            <p
                className={cn(
                    'text-lg font-bold tabular-nums',
                    tone === 'good' && 'text-green-700',
                    tone === 'warn' && 'text-amber-700',
                    tone === 'bad' && 'text-red-700',
                )}
            >
                {value}
                {note && (
                    <span className="ml-1 text-xs font-semibold">{note}</span>
                )}
            </p>
            {typical && (
                <p className="text-xs text-slate-500">Typical: {typical}</p>
            )}
        </div>
    );
}

/** The figures behind the scores, each next to the typical stock on today's list. */
export default function KeyNumbers({
    stock: s,
    typical: t,
}: {
    stock: Stock;
    typical: Typical;
}) {
    const ey = s.earnings_yield;
    const z = s.altman_z;
    const zone =
        z == null
            ? null
            : z >= 2.99
              ? 'safe'
              : z >= 1.81
                ? 'in between'
                : 'danger';

    return (
        <div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                <Tile
                    label="Years to earn back price"
                    value={ey == null ? 'n/a' : ey > 0 ? num(1 / ey) : 'loss'}
                    typical={
                        t.earnings_yield ? num(1 / t.earnings_yield) : null
                    }
                    anchor="cheap"
                    tone={ey != null && ey <= 0 ? 'bad' : undefined}
                />
                <Tile
                    label="Price per Rp 1 it owns"
                    value={
                        s.book_to_market && s.book_to_market > 0
                            ? `Rp ${num(1 / s.book_to_market, 2)}`
                            : 'n/a'
                    }
                    typical={
                        t.book_to_market
                            ? `Rp ${num(1 / t.book_to_market, 2)}`
                            : null
                    }
                    anchor="cheap"
                />
                <Tile
                    label="Dividend per year"
                    value={pct(s.dividend_yield)}
                    typical={
                        t.dividend_yield != null ? pct(t.dividend_yield) : null
                    }
                    anchor="cheap"
                />
                <Tile
                    label={
                        s.is_fin
                            ? 'Profit on assets (ROA)'
                            : 'Profit on equity (ROE)'
                    }
                    value={pct(s.is_fin ? s.roa : s.roe)}
                    typical={
                        s.is_fin
                            ? t.roa_fin != null
                                ? pct(t.roa_fin)
                                : null
                            : t.roe != null
                              ? pct(t.roe)
                              : null
                    }
                    anchor="healthy"
                    tone={
                        (s.is_fin ? s.roa : s.roe) != null &&
                        (s.is_fin ? s.roa! : s.roe!) <= 0
                            ? 'bad'
                            : undefined
                    }
                />
                <Tile
                    label="Debt test (Altman Z)"
                    value={s.is_fin ? 'n/a' : z == null ? 'n/a' : num(z, 2)}
                    note={s.is_fin ? 'not used for banks' : (zone ?? undefined)}
                    anchor="debt-test"
                    tone={
                        zone === 'safe'
                            ? 'good'
                            : zone === 'in between'
                              ? 'warn'
                              : zone === 'danger'
                                ? 'bad'
                                : undefined
                    }
                />
                <Tile
                    label="New shares last year"
                    value={
                        s.share_growth == null
                            ? 'n/a'
                            : `${s.share_growth > 0 ? '+' : ''}${pct(s.share_growth)}`
                    }
                    anchor="new-shares"
                    tone={(s.share_growth ?? 0) > 0.02 ? 'warn' : undefined}
                />
            </div>
            {s.fin_currency && s.fin_currency !== 'IDR' && (
                <p className="mt-1.5 text-xs text-slate-500">
                    Reports in{' '}
                    {s.fin_currency === 'USD' ? 'US dollars' : s.fin_currency};
                    converted to rupiah at today's rate before comparing with
                    the share price.
                </p>
            )}
            <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-semibold text-blue-700">
                    More numbers
                </summary>
                <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4">
                    {(
                        [
                            ['Change 5 days', pct(s.chg_5d)],
                            ['Change 20 days', pct(s.chg_20d)],
                            [
                                'Below 1-year high',
                                s.from_high == null
                                    ? 'n/a'
                                    : pct(Math.abs(s.from_high), 0),
                            ],
                            [
                                'Traded per day (avg 20d)',
                                billions(s.avg_value_20d),
                            ],
                            [
                                'Accounts check (Beneish M)',
                                s.beneish_m == null
                                    ? 'n/a'
                                    : num(s.beneish_m, 2),
                            ],
                            [
                                'Overall score',
                                s.score == null
                                    ? 'n/a'
                                    : String(Math.round(s.score)),
                            ],
                            ['Board', s.board ?? 'n/a'],
                            ['Latest yearly report', s.fiscal_end ?? 'n/a'],
                        ] as [string, string][]
                    ).map(([k, v]) => (
                        <div
                            key={k}
                            className="flex justify-between gap-2 border-b border-slate-100 py-1"
                        >
                            <dt className="text-slate-500">{k}</dt>
                            <dd className="font-semibold tabular-nums">{v}</dd>
                        </div>
                    ))}
                </dl>
            </details>
        </div>
    );
}
