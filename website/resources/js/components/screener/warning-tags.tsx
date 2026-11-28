import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { Stock } from '@/types/screener';

export const WARNINGS = [
    {
        flag: 'Distress',
        tag: 'Debt',
        anchor: 'debt-test',
        tone: 'bad',
        reason: 'Debt test in the danger zone: it may struggle to pay what it owes.',
    },
    {
        flag: 'M-score',
        tag: 'Accounts',
        anchor: 'accounts-check',
        tone: 'warn',
        reason: 'Its accounts show patterns often seen before earnings were restated.',
    },
    {
        flag: 'Dilution',
        tag: 'New shares',
        anchor: 'new-shares',
        tone: 'warn',
        reason: 'It issued new shares last year, so each share owns a smaller slice.',
    },
] as const;

export function warningsFor(s: Stock) {
    const flags = s.flags ?? '';
    return WARNINGS.filter((w) => flags.includes(w.flag));
}

/** Small red/amber tags for a stock's warning flags; each opens its explanation. */
export default function WarningTags({ stock }: { stock: Stock }) {
    const list = warningsFor(stock);
    if (!list.length) {
        return <span className="text-slate-300">–</span>;
    }

    return (
        <span className="inline-flex flex-wrap gap-1">
            {list.map((w) => (
                <Link
                    key={w.flag}
                    href={`/method#${w.anchor}`}
                    title={w.reason}
                    className={cn(
                        'rounded px-1.5 py-0.5 text-xs font-semibold',
                        w.tone === 'bad'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-900',
                    )}
                >
                    {w.tag}
                </Link>
            ))}
        </span>
    );
}
