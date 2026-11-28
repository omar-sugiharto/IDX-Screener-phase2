import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

/** Search box: type a code or a company name, press Enter or the button. */
export default function SearchForm({
    initial = '',
    big = false,
}: {
    initial?: string;
    big?: boolean;
}) {
    const [q, setQ] = useState(initial);

    return (
        <form
            role="search"
            onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) {
                    router.get('/search', { q: q.trim() });
                }
            }}
            className="flex gap-2"
        >
            <label htmlFor={big ? 'search-big' : 'search'} className="sr-only">
                Search for a stock
            </label>
            <input
                id={big ? 'search-big' : 'search'}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                    big
                        ? 'Search any stock, for example BBCA or Telkom'
                        : 'Stock code or name, e.g. ESSA'
                }
                autoComplete="off"
                className={cn(
                    'min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-blue-600',
                    big ? 'py-3 text-lg' : 'py-1.5 text-sm',
                )}
            />
            <button
                type="submit"
                className={cn(
                    'inline-flex items-center gap-2 rounded-lg bg-blue-700 font-semibold text-white hover:bg-blue-800',
                    big ? 'px-5 text-lg' : 'px-3 text-sm',
                )}
            >
                <Search className="size-5" aria-hidden="true" />
                <span className={big ? '' : 'sr-only sm:not-sr-only'}>
                    Search
                </span>
            </button>
        </form>
    );
}
