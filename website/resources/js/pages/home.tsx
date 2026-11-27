import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import ChangeText from '@/components/screener/change-text';
import NoData from '@/components/screener/no-data';
import Notes from '@/components/screener/notes';
import SearchForm from '@/components/screener/search-form';
import StockCard from '@/components/screener/stock-card';
import StockChips from '@/components/screener/stock-chips';
import StockRow from '@/components/screener/stock-row';
import { longDate, num } from '@/lib/screener';
import type { ScreenerPageProps, Stock, StockRef } from '@/types/screener';

interface Props extends ScreenerPageProps {
    top: Stock[];
    entered: StockRef[];
    risers: Stock[];
    fallers: Stock[];
    busy: Stock[];
}

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <p className="text-sm text-slate-600">{label}</p>
            <div className="mt-0.5 text-2xl font-bold">{children}</div>
        </div>
    );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
    return <h2 className="mt-8 mb-3 text-2xl font-bold">{children}</h2>;
}

export default function Home({ available, meta, top, entered, risers, fallers, busy }: Props) {
    return (
        <>
            <Head title="Home" />
            <h1 className="sr-only">IDX Screener home</h1>
            <SearchForm big />

            {!available ? (
                <div className="mt-6">
                    <NoData />
                </div>
            ) : (
                <>
                    <p className="mt-4 text-slate-600">Prices from {longDate(meta.data_date)}.</p>
                    <div className="mt-3">
                        <Notes notes={meta.notes} />
                    </div>

                    <SectionTitle>Market today</SectionTitle>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Tile label="IHSG">
                            {meta.market.ihsg_close != null ? (
                                <>
                                    {num(meta.market.ihsg_close, 0)}{' '}
                                    <ChangeText value={meta.market.ihsg_chg ?? null} suffix="" className="text-base" />
                                </>
                            ) : (
                                <span className="text-base font-normal text-slate-500">not available</span>
                            )}
                        </Tile>
                        <Tile label="Stocks up / down">
                            <span className="text-green-700">{meta.market.up}</span> /{' '}
                            <span className="text-red-700">{meta.market.down}</span>
                        </Tile>
                        <Tile label="Passed our checks">{meta.counts.passing} stocks</Tile>
                    </div>

                    <SectionTitle>Today's top 5</SectionTitle>
                    <p className="mb-3 text-slate-600">
                        Ranked on value and company health, among stocks that trade enough to buy and sell easily.
                    </p>
                    <div className="space-y-4">
                        {top.map((s, i) => (
                            <StockCard key={s.code} stock={s} rank={i + 1} />
                        ))}
                    </div>
                    <Link
                        href="/list"
                        className="mt-4 inline-flex items-center gap-1.5 text-lg font-semibold text-blue-700 hover:underline"
                    >
                        See all {meta.counts.scored} stocks <ArrowRight className="size-5" aria-hidden="true" />
                    </Link>

                    <SectionTitle>What changed today</SectionTitle>
                    <div className="space-y-6">
                        <div>
                            <h3 className="mb-2 text-lg font-bold">Joined the list</h3>
                            {meta.prev_date ? (
                                <StockChips stocks={entered} />
                            ) : (
                                <p className="text-slate-500">Comparing with the day before starts after the second daily update.</p>
                            )}
                        </div>
                        {busy.length > 0 && (
                            <div>
                                <h3 className="mb-2 text-lg font-bold">Unusually busy</h3>
                                <div className="space-y-2">
                                    {busy.map((s) => (
                                        <StockRow key={s.code} stock={s} note={`${num(s.vol_ratio ?? 0)}x normal volume`} />
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="grid gap-6 sm:grid-cols-2">
                            <div>
                                <h3 className="mb-2 text-lg font-bold">Biggest risers</h3>
                                <div className="space-y-2">
                                    {risers.map((s) => (
                                        <StockRow key={s.code} stock={s} />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h3 className="mb-2 text-lg font-bold">Biggest fallers</h3>
                                <div className="space-y-2">
                                    {fallers.map((s) => (
                                        <StockRow key={s.code} stock={s} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                    <Link
                        href="/changes"
                        className="mt-4 inline-flex items-center gap-1.5 text-lg font-semibold text-blue-700 hover:underline"
                    >
                        See everything that changed <ArrowRight className="size-5" aria-hidden="true" />
                    </Link>
                </>
            )}
        </>
    );
}
