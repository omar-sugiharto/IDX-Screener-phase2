import { Head } from '@inertiajs/react';
import SearchForm from '@/components/screener/search-form';
import StockRow from '@/components/screener/stock-row';
import type { ScreenerPageProps, Stock } from '@/types/screener';

export default function SearchPage({
    q,
    results,
}: ScreenerPageProps & { q: string; results: Stock[] }) {
    return (
        <>
            <Head title={q ? `Search: ${q}` : 'Search'} />
            <h1 className="mb-4 text-3xl font-bold">Look up a stock</h1>
            <SearchForm big initial={q} />
            <div className="mt-6 space-y-2">
                {q && !results.length ? (
                    <p className="text-slate-600">
                        No match for "{q}". Try the 4-letter code, for example
                        BBCA.
                    </p>
                ) : null}
                {results.map((s) => (
                    <StockRow
                        key={s.code}
                        stock={s}
                        note={s.passes ? 'on today’s list' : undefined}
                    />
                ))}
            </div>
        </>
    );
}
