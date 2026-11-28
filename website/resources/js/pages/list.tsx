import { Head } from '@inertiajs/react';
import HelpLink from '@/components/screener/help-link';
import NoData from '@/components/screener/no-data';
import Notes from '@/components/screener/notes';
import StockTable from '@/components/screener/stock-table';
import { longDate } from '@/lib/screener';
import type { ScreenerPageProps, Stock } from '@/types/screener';

export default function List({
    available,
    meta,
    stocks,
}: ScreenerPageProps & { stocks: Stock[] }) {
    return (
        <>
            <Head title="All stocks" />
            <h1 className="text-xl font-bold">All stocks</h1>
            {!available ? (
                <div className="mt-4">
                    <NoData />
                </div>
            ) : (
                <>
                    <p className="mt-0.5 mb-3 text-sm text-slate-600">
                        Prices from {longDate(meta.data_date)}.{' '}
                        {meta.counts.passing} of {meta.counts.checked} stocks
                        passed the basic checks
                        <HelpLink
                            anchor="basic-checks"
                            label="What the basic checks are"
                        />
                        ; {meta.counts.scored} have enough data to score, ranked
                        best first
                        <HelpLink
                            anchor="ranking"
                            label="How the ranking works"
                        />
                        . Click a column title to sort.
                    </p>
                    <Notes notes={meta.notes} />
                    <StockTable stocks={stocks} sortable filters />
                </>
            )}
        </>
    );
}
