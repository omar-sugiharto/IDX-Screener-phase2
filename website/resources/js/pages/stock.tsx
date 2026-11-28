import { Head, Link } from '@inertiajs/react';
import HelpLink from '@/components/screener/help-link';
import KeyNumbers from '@/components/screener/key-numbers';
import LineChart from '@/components/screener/line-chart';
import NoData from '@/components/screener/no-data';
import ReportCard from '@/components/screener/report-card';
import ScoreBar from '@/components/screener/score-bar';
import VerdictBadge from '@/components/screener/verdict-badge';
import { warningsFor } from '@/components/screener/warning-tags';
import { assess, longDate, num, pct } from '@/lib/screener';
import { cn } from '@/lib/utils';
import type { PricePoint, ScreenerPageProps, Stock } from '@/types/screener';

interface Props extends ScreenerPageProps {
    stock: Stock | null;
    rank: number | null;
    history: PricePoint[];
}

function Card({
    title,
    anchor,
    children,
}: {
    title: string;
    anchor?: string;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-500 uppercase">
                {title}
                {anchor && (
                    <HelpLink anchor={anchor} label={`How "${title}" works`} />
                )}
            </h2>
            {children}
        </section>
    );
}

function Score({
    label,
    anchor,
    value,
    empty,
}: {
    label: string;
    anchor: string;
    value: number | null;
    empty?: string;
}) {
    return (
        <div>
            <p className="text-xs text-slate-500">
                {label}
                <HelpLink
                    anchor={anchor}
                    label={`How "${label}" is calculated`}
                />
            </p>
            {value == null && empty ? (
                <p className="text-sm text-slate-400">{empty}</p>
            ) : (
                <ScoreBar value={value} wide />
            )}
        </div>
    );
}

export default function StockPage({
    available,
    meta,
    stock,
    rank,
    history,
}: Props) {
    if (!available || !stock) {
        return <NoData />;
    }
    const a = assess(stock);
    const warnings = warningsFor(stock);
    const chg = stock.chg_1d;

    return (
        <>
            <Head title={`${stock.code} ${stock.name ?? ''}`} />

            <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <div>
                    <h1 className="text-xl font-bold">
                        {stock.code}{' '}
                        <span className="font-normal text-slate-600">
                            {stock.name}
                        </span>
                    </h1>
                    <p className="text-sm text-slate-600">
                        {stock.sector ?? 'Sector unknown'} · prices from{' '}
                        {longDate(meta.data_date)}
                        {rank ? (
                            <>
                                {' '}
                                · <b>No. {rank}</b> of {meta.counts.scored}{' '}
                                today
                                <HelpLink
                                    anchor="ranking"
                                    label="How the ranking works"
                                />
                            </>
                        ) : null}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <p className="text-xl font-bold tabular-nums">
                        Rp {stock.close == null ? '–' : num(stock.close, 0)}{' '}
                        {chg != null && (
                            <span
                                className={cn(
                                    'text-sm',
                                    chg >= 0
                                        ? 'text-green-700'
                                        : 'text-red-700',
                                )}
                            >
                                {chg >= 0 ? '▲' : '▼'} {pct(Math.abs(chg))}
                            </span>
                        )}
                    </p>
                    {stock.passes ? (
                        <VerdictBadge tone={a.tone}>{a.verdict}</VerdictBadge>
                    ) : null}
                </div>
            </header>

            {!stock.passes && (
                <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm">
                    Not on today's list:{' '}
                    {stock.fail_reason ?? 'it did not pass the checks'}
                    <HelpLink
                        anchor="basic-checks"
                        label="What the basic checks are"
                    />
                </p>
            )}

            {warnings.length > 0 && (
                <ul className="mt-3 space-y-1">
                    {warnings.map((w) => (
                        <li
                            key={w.flag}
                            className={cn(
                                'rounded-lg px-3 py-1.5 text-sm',
                                w.tone === 'bad'
                                    ? 'bg-red-50 text-red-900'
                                    : 'bg-amber-50 text-amber-900',
                            )}
                        >
                            <b>{w.tag}:</b> {w.reason}
                            <HelpLink anchor={w.anchor} />
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr]">
                <Card title="Price">
                    <LineChart points={history} initial="1Y" />
                </Card>
                <Card title="Scores (0-100, vs today's list)" anchor="ranking">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                        <Score
                            label="Cheap"
                            anchor="cheap"
                            value={stock.value_score}
                        />
                        <Score
                            label="Healthy"
                            anchor="healthy"
                            value={stock.quality_score}
                        />
                        <Score
                            label="Report card"
                            anchor="report-card"
                            value={stock.f_pct}
                            empty={stock.is_fin ? 'not used for banks' : 'n/a'}
                        />
                        <Score
                            label="Dividend"
                            anchor="cheap"
                            value={stock.div_score}
                        />
                    </div>
                    {stock.score != null && (
                        <p className="mt-3 text-sm text-slate-600">
                            Overall score{' '}
                            <b className="text-slate-900">
                                {Math.round(stock.score)}
                            </b>
                        </p>
                    )}
                </Card>
            </div>

            <div className="mt-4">
                <Card title="Key numbers">
                    <KeyNumbers stock={stock} typical={meta.typical} />
                </Card>
            </div>

            {stock.f_checks?.length ? (
                <div className="mt-4">
                    <Card
                        title={`Yearly report card: ${stock.f_checks.filter((c) => c[1]).length} of ${stock.f_checks.length} checks passed`}
                        anchor="report-card"
                    >
                        <ReportCard checks={stock.f_checks} />
                    </Card>
                </div>
            ) : null}

            <p className="mt-4 text-sm">
                <Link
                    href="/list"
                    className="font-semibold text-blue-700 hover:underline"
                >
                    ← All stocks table
                </Link>
            </p>
        </>
    );
}
