import { cn } from '@/lib/utils';

/** A 0-100 score as a small coloured bar plus the number. Green 60+, amber 40-59, red below 40. */
export default function ScoreBar({
    value,
    wide = false,
}: {
    value: number | null;
    wide?: boolean;
}) {
    if (value == null) {
        return <span className="text-xs text-slate-400">n/a</span>;
    }
    const v = Math.max(0, Math.min(100, value));
    const colour =
        v >= 60 ? 'bg-green-600' : v >= 40 ? 'bg-amber-500' : 'bg-red-500';

    return (
        <span
            className="inline-flex items-center gap-1.5"
            title={`${Math.round(v)} out of 100`}
        >
            <span
                className={cn(
                    'h-2 rounded-full bg-slate-100',
                    wide ? 'w-full min-w-20' : 'w-12',
                )}
                aria-hidden="true"
            >
                <span
                    className={cn('block h-2 rounded-full', colour)}
                    style={{ width: `${v}%` }}
                />
            </span>
            <span className="w-6 text-right tabular-nums">{Math.round(v)}</span>
        </span>
    );
}
