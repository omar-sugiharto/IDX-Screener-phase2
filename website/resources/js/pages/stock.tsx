import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import ChangeText from '@/components/screener/change-text';
import { NumbersTable, WhyCheap, WhyHealthy } from '@/components/screener/explanations';
import NoData from '@/components/screener/no-data';
import ReasonList from '@/components/screener/reason-list';
import ScoreBars from '@/components/screener/score-bars';
import VerdictBadge from '@/components/screener/verdict-badge';
import { assess, longDate, rupiah } from '@/lib/screener';
import type { ScreenerPageProps, Stock } from '@/types/screener';

interface Props extends ScreenerPageProps {
    stock: Stock | null;
    rank: number | null;
}

export default function StockPage({ available, meta, stock, rank }: Props) {
    if (!available || !stock) {
        return <NoData />;
    }
    const a = assess(stock);

    return (
        <>
            <Head title={`${stock.code} ${stock.name ?? ''}`} />
            <Link href="/list" className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline">
                <ArrowLeft className="size-4" aria-hidden="true" /> Back to today's list
            </Link>

            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold">
                            {stock.name ?? stock.code} <span className="text-xl font-normal text-slate-500">{stock.code}</span>
                        </h1>
                        <p className="mt-1 text-xl">
                            {rupiah(stock.close)} · <ChangeText value={stock.chg_1d} />
                        </p>
                        <p className="mt-1 text-slate-600">
                            Prices from {longDate(meta.data_date)}
                            {rank ? ` · Number ${rank} of ${meta.counts.scored} on today's list` : ''}
                        </p>
                    </div>
                    {stock.passes ? <VerdictBadge tone={a.tone}>{a.verdict}</VerdictBadge> : null}
                </div>
                {!stock.passes ? (
                    <p className="mt-4 rounded-xl bg-slate-100 px-4 py-3">
                        Not on today's list: {stock.fail_reason ?? 'it did not pass the checks'}.
                    </p>
                ) : null}
                <ReasonList a={a} />
                {stock.value_score != null ? <ScoreBars stock={stock} /> : null}
            </section>

            <div className="mt-5 space-y-5">
                <WhyCheap stock={stock} typical={meta.typical} />
                <WhyHealthy stock={stock} typical={meta.typical} />
                <NumbersTable stock={stock} />
            </div>
        </>
    );
}
