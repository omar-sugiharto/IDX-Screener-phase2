import { Link } from '@inertiajs/react';
import ChangeText from '@/components/screener/change-text';
import { rupiah } from '@/lib/screener';
import type { Stock } from '@/types/screener';

/** A one-line stock entry with an optional extra note on the right. */
export default function StockRow({
    stock,
    note,
}: {
    stock: Stock;
    note?: React.ReactNode;
}) {
    return (
        <Link
            href={`/stock/${stock.code}`}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-blue-400"
        >
            <span>
                <b>{stock.name ?? stock.code}</b>{' '}
                <span className="text-slate-500">{stock.code}</span>
            </span>
            <span>
                {rupiah(stock.close)} · <ChangeText value={stock.chg_1d} />
                {note ? (
                    <span className="ml-2 text-slate-600">· {note}</span>
                ) : null}
            </span>
        </Link>
    );
}
