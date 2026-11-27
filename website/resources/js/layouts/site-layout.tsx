import { Link, usePage } from '@inertiajs/react';
import SearchForm from '@/components/screener/search-form';
import { cn } from '@/lib/utils';

const NAV = [
    { href: '/', label: 'Home' },
    { href: '/list', label: "Today's list" },
    { href: '/changes', label: 'What changed' },
];

/** Shared frame for the public screener pages: header, navigation, footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <div className="min-h-screen bg-slate-50 text-lg leading-relaxed text-slate-900">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
                    <Link href="/" className="text-xl font-bold text-blue-800">
                        IDX Screener
                    </Link>
                    <nav aria-label="Main" className="flex flex-wrap gap-1">
                        {NAV.map((n) => {
                            const active = n.href === '/' ? path === '/' : path.startsWith(n.href);

                            return (
                                <Link
                                    key={n.href}
                                    href={n.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'rounded-lg px-3 py-1.5 font-semibold',
                                        active ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100',
                                    )}
                                >
                                    {n.label}
                                </Link>
                            );
                        })}
                    </nav>
                    {path !== '/' && (
                        <div className="w-full sm:ml-auto sm:w-64">
                            <SearchForm />
                        </div>
                    )}
                </div>
            </header>
            <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
            <footer className="mx-auto max-w-3xl px-4 pb-10 text-sm text-slate-500">
                Prices and financial statements come from Yahoo Finance and can be late or wrong. This site is a
                starting point for your own homework, not advice to buy or sell.
            </footer>
        </div>
    );
}
