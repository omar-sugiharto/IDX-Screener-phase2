import { Head } from '@inertiajs/react';
import { useState } from 'react';
import NoData from '@/components/screener/no-data';
import Notes from '@/components/screener/notes';
import StockCard from '@/components/screener/stock-card';
import { longDate } from '@/lib/screener';
import type { ScreenerPageProps, Stock } from '@/types/screener';

const FIRST = 10;
const MORE = 12;

export default function List({ available, meta, stocks }: ScreenerPageProps & { stocks: Stock[] }) {
    const [shown, setShown] = useState(FIRST);

    return (
        <>
            <Head title="Today's list" />
            <h1 className="text-3xl font-bold">Stocks worth a look today</h1>
            {!available ? (
                <div className="mt-6">
                    <NoData />
                </div>
            ) : (
                <>
                    <p className="mt-1 text-slate-600">
                        Prices from {longDate(meta.data_date)}. Checked {meta.counts.checked} stocks,{' '}
                        {meta.counts.passing} passed the basic checks.
                    </p>
                    <div className="my-5 rounded-xl bg-blue-50 px-4 py-3 text-blue-950">
                        These stocks trade enough to buy and sell easily, and are ranked on value and company health.
                        This is a starting list for your own homework, not advice to buy.
                    </div>
                    <Notes notes={meta.notes} />
                    <div className="space-y-4">
                        {stocks.slice(0, shown).map((s, i) => (
                            <StockCard key={s.code} stock={s} rank={i + 1} />
                        ))}
                    </div>
                    {shown < stocks.length && (
                        <button
                            type="button"
                            onClick={() => setShown(shown + MORE)}
                            className="mt-5 w-full rounded-xl border-2 border-blue-700 bg-white py-3.5 text-lg font-semibold text-blue-700 hover:bg-blue-50"
                        >
                            Show the next {Math.min(MORE, stocks.length - shown)} stocks
                        </button>
                    )}
                </>
            )}
        </>
    );
}
