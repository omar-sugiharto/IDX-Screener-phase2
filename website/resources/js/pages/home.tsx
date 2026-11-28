import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import HelpLink from '@/components/screener/help-link';
import LineChart from '@/components/screener/line-chart';
import NoData from '@/components/screener/no-data';
import Notes from '@/components/screener/notes';
import StockTable from '@/components/screener/stock-table';
import { longDate, num, pct } from '@/lib/screener';
import { cn } from '@/lib/utils';
import type { ScreenerPageProps, Stock, StockRef } from '@/types/screener';

interface Props extends ScreenerPageProps {
    top: Stock[];
    entered: StockRef[];
    left: StockRef[];
    busy: Stock[];
}

function Chips({
    items,
    empty,
}: {
    items: { code: string; note?: string }[];
    empty: string;
}) {
    if (!items.length) {
        return <span className="text-sm text-slate-400">{empty}</span>;
    }
    return (
        <span className="flex flex-wrap gap-1.5">
            {items.map((s) => (
                <Link
                    key={s.code}
                    href={`/stock/${s.code}`}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-sm font-semibold hover:border-blue-400"
                >
                    {s.code}
                    {s.note && (
                        <span className="ml-1 font-normal text-slate-500">
                            {s.note}
                        </span>
                    )}
                </Link>
            ))}
        </span>
    );
}

export default function Home({
    available,
    meta,
    top,
    entered,
    left,
    busy,
}: Props) {
    if (!available) {
        return <NoData />;
    }
    const m = meta.market;
    const chg = m.ihsg_chg ?? null;

    return (
        <>
            <Head title="Market" />
            <h1 className="sr-only">Market today</h1>
            <Notes notes={meta.notes} />

            <section className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h2 className="text-sm font-semibold text-slate-500 uppercase">
                        IHSG · {longDate(m.ihsg_date ?? meta.data_date)}
                    </h2>
                    <p className="text-sm text-slate-600">
                        <span className="text-green-700">{m.up ?? '–'} up</span>{' '}
                        ·{' '}
                        <span className="text-red-700">
                            {m.down ?? '–'} down
                        </span>{' '}
                        · {m.unchanged ?? '–'} flat
                    </p>
                </div>
                {m.ihsg_close != null ? (
                    <p className="mt-0.5 text-2xl font-bold tabular-nums">
                        {num(m.ihsg_close, 0)}{' '}
                        {chg != null && (
                            <span
                                className={cn(
                                    'text-base',
                                    chg >= 0
                                        ? 'text-green-700'
                                        : 'text-red-700',
                                )}
                            >
                                {chg >= 0 ? '▲' : '▼'} {pct(Math.abs(chg))}
                            </span>
                        )}
                    </p>
                ) : (
                    <p className="mt-1 text-slate-500">
                        IHSG not available today.
                    </p>
                )}
                {meta.ihsg_history && meta.ihsg_history.length > 1 && (
                    <div className="mt-2">
                        <LineChart points={meta.ihsg_history} />
                    </div>
                )}
            </section>

            <section className="mt-5">
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-bold">Top picks today</h2>
                    <p className="text-sm text-slate-600">
                        {meta.counts.passing} of {meta.counts.checked} stocks
                        passed the basic checks
                        <HelpLink
                            anchor="basic-checks"
                            label="What the basic checks are"
                        />
                        , ranked by score
                        <HelpLink
                            anchor="ranking"
                            label="How the ranking works"
                        />
                    </p>
                </div>
                <StockTable stocks={top} />
                <Link
                    href="/list"
                    className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline"
                >
                    See all {meta.counts.scored} ranked stocks in one sortable
                    table <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
            </section>

            <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                <h2 className="mb-2 text-lg font-bold">Changes today</h2>
                {meta.prev_date ? (
                    <dl className="grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
                        <dt className="font-semibold text-slate-600">
                            Joined the list
                        </dt>
                        <dd>
                            <Chips items={entered} empty="None" />
                        </dd>
                        <dt className="font-semibold text-slate-600">
                            Left the list
                        </dt>
                        <dd>
                            <Chips items={left} empty="None" />
                        </dd>
                        <dt className="font-semibold text-slate-600">
                            Unusually busy
                        </dt>
                        <dd>
                            <Chips
                                items={busy.map((s) => ({
                                    code: s.code,
                                    note: `${num(s.vol_ratio ?? 0)}× normal volume`,
                                }))}
                                empty="None"
                            />
                        </dd>
                    </dl>
                ) : (
                    <p className="text-sm text-slate-500">
                        Comparing with the day before starts after the second
                        daily update.
                    </p>
                )}
            </section>
        </>
    );
}
