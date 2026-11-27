import { Head } from '@inertiajs/react';
import NoData from '@/components/screener/no-data';
import StockChips from '@/components/screener/stock-chips';
import StockRow from '@/components/screener/stock-row';
import { longDate, num } from '@/lib/screener';
import type { ScreenerPageProps, Stock, StockRef } from '@/types/screener';

interface Props extends ScreenerPageProps {
    entered: StockRef[];
    left: StockRef[];
    risers: Stock[];
    fallers: Stock[];
    busy: Stock[];
}

function Block({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
    return (
        <section className="mt-7">
            <h2 className="text-2xl font-bold">{title}</h2>
            {note ? <p className="mt-1 text-slate-600">{note}</p> : null}
            <div className="mt-3 space-y-2">{children}</div>
        </section>
    );
}

export default function Changes({ available, meta, entered, left, risers, fallers, busy }: Props) {
    return (
        <>
            <Head title="What changed" />
            <h1 className="text-3xl font-bold">What changed</h1>
            {!available ? (
                <div className="mt-6">
                    <NoData />
                </div>
            ) : (
                <>
                    <p className="mt-1 text-slate-600">Prices from {longDate(meta.data_date)}.</p>
                    {meta.prev_date ? (
                        <>
                            <Block title={`Joined the list since ${longDate(meta.prev_date)}`}>
                                <StockChips stocks={entered} />
                            </Block>
                            <Block title="Dropped off the list">
                                <StockChips stocks={left} />
                            </Block>
                        </>
                    ) : (
                        <p className="mt-5 rounded-xl bg-blue-50 px-4 py-3 text-blue-950">
                            Comparing with the day before starts after the second daily update.
                        </p>
                    )}
                    <Block title="Biggest risers today">
                        {risers.length ? risers.map((s) => <StockRow key={s.code} stock={s} />) : <p className="text-slate-500">None.</p>}
                    </Block>
                    <Block title="Biggest fallers today">
                        {fallers.length ? fallers.map((s) => <StockRow key={s.code} stock={s} />) : <p className="text-slate-500">None.</p>}
                    </Block>
                    <Block
                        title="Unusually busy today"
                        note={`Traded at least ${meta.spike_ratio} times more than normal. Something may be going on.`}
                    >
                        {busy.length ? (
                            busy.map((s) => <StockRow key={s.code} stock={s} note={`${num(s.vol_ratio ?? 0)}x normal volume`} />)
                        ) : (
                            <p className="text-slate-500">None today.</p>
                        )}
                    </Block>
                </>
            )}
        </>
    );
}
