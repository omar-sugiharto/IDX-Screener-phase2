import type { Stock } from '@/types/screener';

function Bar({ label, value }: { label: string; value: number | null }) {
    const v = value == null ? null : Math.max(0, Math.min(100, value));
    const colour = v == null ? 'bg-slate-300' : v >= 60 ? 'bg-green-600' : v >= 40 ? 'bg-amber-500' : 'bg-red-500';

    return (
        <div className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3">
            <span className="text-slate-600">{label}</span>
            <div className="h-2.5 rounded-full bg-slate-100" aria-hidden="true">
                <div className={`h-2.5 rounded-full ${colour}`} style={{ width: `${v ?? 0}%` }} />
            </div>
            <span className="text-right text-sm text-slate-600">{v == null ? 'no data' : `${Math.round(v)} / 100`}</span>
        </div>
    );
}

/** Three simple bars, each 0-100, compared with the other stocks on today's list. */
export default function ScoreBars({ stock }: { stock: Stock }) {
    return (
        <div className="mt-4 space-y-2" aria-label="Scores out of 100, compared with today's list">
            <Bar label="Cheap" value={stock.value_score} />
            <Bar label="Healthy" value={stock.quality_score} />
            <Bar label="Dividend" value={stock.div_score} />
        </div>
    );
}
