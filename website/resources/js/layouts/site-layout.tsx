import { Link, usePage } from '@inertiajs/react';
import SearchForm from '@/components/screener/search-form';
import { cn } from '@/lib/utils';

const NAV = [
    { href: '/', label: 'Market', hint: 'IHSG, top picks and today’s changes' },
    {
        href: '/list',
        label: 'All stocks',
        hint: 'Every stock that passed, in one sortable table',
    },
    {
        href: '/method',
        label: 'How we score',
        hint: 'The method, the formulas and the sources',
    },
];

/** Shared frame for the public screener pages: menu with search, page, footer. */
export default function SiteLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { url } = usePage();
    const path = url.split('?')[0].split('#')[0];

    return (
        <div className="min-h-screen bg-slate-50 text-base text-slate-900">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
                    <Link href="/" className="text-lg font-bold text-blue-800">
                        IDX Screener
                    </Link>
                    <nav aria-label="Main" className="flex flex-wrap gap-1">
                        {NAV.map((n) => {
                            const active =
                                n.href === '/'
                                    ? path === '/'
                                    : path.startsWith(n.href);

                            return (
                                <Link
                                    key={n.href}
                                    href={n.href}
                                    title={n.hint}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-sm font-semibold',
                                        active
                                            ? 'bg-blue-700 text-white'
                                            : 'text-slate-700 hover:bg-slate-100',
                                    )}
                                >
                                    {n.label}
                                </Link>
                            );
                        })}
                    </nav>
                    <div className="w-full sm:ml-auto sm:w-72">
                        <SearchForm />
                    </div>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-4 py-5">{children}</main>
            <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-500">
                Prices and financial statements come from Yahoo Finance and can
                be late or wrong. This site is a starting point for your own
                homework, not advice to buy or sell.
            </footer>
        </div>
    );
}
