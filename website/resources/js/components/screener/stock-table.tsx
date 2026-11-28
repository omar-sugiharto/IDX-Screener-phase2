import { Link } from '@inertiajs/react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { num, pct, sortStocks } from '@/lib/screener';
import type { SortKey } from '@/lib/screener';
import { cn } from '@/lib/utils';
import type { Stock } from '@/types/screener';
import HelpLink from './help-link';
import ScoreBar from './score-bar';
import WarningTags from './warning-tags';

interface Column {
    key: SortKey | null;
    title: string;
    help?: string;
    align?: 'right';
    /** hidden on phones, to bring the scores closer */
    wideOnly?: boolean;
}

const COLUMNS: Column[] = [
    { key: 'rank', title: '#', help: 'ranking', align: 'right' },
    { key: 'code', title: 'Stock' },
    { key: 'sector', title: 'Sector', wideOnly: true },
    { key: 'close', title: 'Price', align: 'right' },
    { key: 'chg_1d', title: 'Today', align: 'right' },
    { key: 'value_score', title: 'Cheap', help: 'cheap' },
    { key: 'quality_score', title: 'Healthy', help: 'healthy' },
    { key: 'f_pct', title: 'Report card', help: 'report-card', align: 'right' },
    { key: 'dividend_yield', title: 'Dividend', help: 'cheap', align: 'right' },
    { key: null, title: 'Warnings' },
];

/** Higher is better for these, so the first click sorts best-first. */
const DESC_FIRST: SortKey[] = [
    'value_score',
    'quality_score',
    'f_pct',
    'dividend_yield',
    'chg_1d',
    'close',
];

/**
 * The stock table used on Market (top picks) and All stocks.
 * `stocks` must arrive ranked best-first; '#' is that rank.
 */
export default function StockTable({
    stocks,
    sortable = false,
    filters = false,
}: {
    stocks: Stock[];
    sortable?: boolean;
    filters?: boolean;
}) {
    const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({
        key: 'rank',
        dir: 'asc',
    });
    const [sector, setSector] = useState('');
    const [text, setText] = useState('');

    const rank = useMemo(
        () => new Map(stocks.map((s, i) => [s.code, i + 1])),
        [stocks],
    );
    const sectors = useMemo(
        () =>
            [
                ...new Set(
                    stocks.map((s) => s.sector).filter((x): x is string => !!x),
                ),
            ].sort(),
        [stocks],
    );
    const rows = useMemo(() => {
        const q = text.trim().toLowerCase();
        const filtered = stocks.filter(
            (s) =>
                (!sector || s.sector === sector) &&
                (!q ||
                    s.code.toLowerCase().includes(q) ||
                    (s.name ?? '').toLowerCase().includes(q)),
        );
        return sortStocks(filtered, sort.key, sort.dir);
    }, [stocks, sector, text, sort]);

    const clickSort = (key: SortKey) =>
        setSort((cur) =>
            cur.key === key
                ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' }
                : { key, dir: DESC_FIRST.includes(key) ? 'desc' : 'asc' },
        );

    return (
        <div>
            {filters && (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                    <label className="sr-only" htmlFor="sector-filter">
                        Sector
                    </label>
                    <select
                        id="sector-filter"
                        value={sector}
                        onChange={(e) => setSector(e.target.value)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
                    >
                        <option value="">All sectors</option>
                        {sectors.map((s) => (
                            <option key={s}>{s}</option>
                        ))}
                    </select>
                    <label className="sr-only" htmlFor="text-filter">
                        Filter by code or name
                    </label>
                    <input
                        id="text-filter"
                        type="search"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Filter by code or name"
                        className="w-56 rounded-md border border-slate-300 bg-white px-2 py-1.5"
                    />
                    <span className="text-slate-500">
                        {rows.length} of {stocks.length} stocks
                    </span>
                </div>
            )}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[720px] text-sm md:min-w-[860px]">
                    <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-600 uppercase">
                        <tr>
                            {COLUMNS.map((c) => {
                                const active =
                                    c.key !== null && sort.key === c.key;
                                return (
                                    <th
                                        key={c.title}
                                        scope="col"
                                        aria-sort={
                                            active
                                                ? sort.dir === 'asc'
                                                    ? 'ascending'
                                                    : 'descending'
                                                : undefined
                                        }
                                        className={cn(
                                            'px-2 py-2 font-semibold whitespace-nowrap',
                                            c.align === 'right' && 'text-right',
                                            c.key === 'code' &&
                                                'sticky left-0 z-10 bg-slate-50',
                                            c.wideOnly &&
                                                'hidden md:table-cell',
                                        )}
                                    >
                                        {sortable && c.key ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    clickSort(c.key as SortKey)
                                                }
                                                className="inline-flex items-center gap-0.5 uppercase hover:text-blue-700"
                                            >
                                                {c.title}
                                                {active &&
                                                    (sort.dir === 'asc' ? (
                                                        <ArrowUp
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <ArrowDown
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                    ))}
                                            </button>
                                        ) : (
                                            c.title
                                        )}
                                        {c.help && (
                                            <HelpLink
                                                anchor={c.help}
                                                label={`How "${c.title}" is calculated`}
                                            />
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((s) => (
                            <tr
                                key={s.code}
                                className="group border-b border-slate-100 last:border-0 hover:bg-blue-50/50"
                            >
                                <td className="px-2 py-1.5 text-right text-slate-500 tabular-nums">
                                    {rank.get(s.code)}
                                </td>
                                <td className="sticky left-0 bg-white px-2 py-1.5 group-hover:bg-blue-50">
                                    <Link
                                        href={`/stock/${s.code}`}
                                        className="font-semibold text-blue-800 hover:underline"
                                    >
                                        {s.code}
                                    </Link>
                                    <span className="block max-w-44 truncate text-xs text-slate-500">
                                        {s.name}
                                    </span>
                                </td>
                                <td className="hidden max-w-36 truncate px-2 py-1.5 text-slate-600 md:table-cell">
                                    {s.sector ?? '–'}
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {s.close == null ? '–' : num(s.close, 0)}
                                </td>
                                <td
                                    className={cn(
                                        'px-2 py-1.5 text-right tabular-nums',
                                        (s.chg_1d ?? 0) > 0.0005 &&
                                            'text-green-700',
                                        (s.chg_1d ?? 0) < -0.0005 &&
                                            'text-red-700',
                                    )}
                                >
                                    {s.chg_1d == null
                                        ? '–'
                                        : `${s.chg_1d > 0 ? '+' : ''}${pct(s.chg_1d)}`}
                                </td>
                                <td className="px-2 py-1.5">
                                    <ScoreBar value={s.value_score} />
                                </td>
                                <td className="px-2 py-1.5">
                                    <ScoreBar value={s.quality_score} />
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {s.f_score != null && s.f_max ? (
                                        `${s.f_score}/${s.f_max}`
                                    ) : (
                                        <span className="text-xs text-slate-400">
                                            {s.is_fin ? 'bank' : 'n/a'}
                                        </span>
                                    )}
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {s.dividend_yield == null
                                        ? '–'
                                        : pct(s.dividend_yield)}
                                </td>
                                <td className="px-2 py-1.5">
                                    <WarningTags stock={s} />
                                </td>
                            </tr>
                        ))}
                        {!rows.length && (
                            <tr>
                                <td
                                    colSpan={COLUMNS.length}
                                    className="px-2 py-6 text-center text-slate-500"
                                >
                                    No stocks match.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
