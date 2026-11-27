import { Link } from '@inertiajs/react';
import type { StockRef } from '@/types/screener';

/** A row of clickable stock names. */
export default function StockChips({ stocks }: { stocks: StockRef[] }) {
    if (!stocks.length) {
        return <p className="text-slate-500">None.</p>;
    }

    return (
        <div className="flex flex-wrap gap-2">
            {stocks.map((s) => (
                <Link
                    key={s.code}
                    href={`/stock/${s.code}`}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:border-blue-400"
                >
                    {s.name ?? s.code} <span className="font-normal text-slate-500">{s.code}</span>
                </Link>
            ))}
        </div>
    );
}
