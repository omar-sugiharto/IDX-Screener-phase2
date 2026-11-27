import { Check, TriangleAlert, X } from 'lucide-react';
import type { Assessment } from '@/lib/screener';

/** Tick, warning and cross lines under a verdict. */
export default function ReasonList({ a }: { a: Assessment }) {
    const rows = [
        ...a.good.map((t) => ({ t, icon: <Check className="size-4" />, bg: 'bg-green-600' })),
        ...a.warn.map((t) => ({ t, icon: <TriangleAlert className="size-4" />, bg: 'bg-amber-500' })),
        ...a.bad.map((t) => ({ t, icon: <X className="size-4" />, bg: 'bg-red-600' })),
    ];
    if (!rows.length) {
        return null;
    }

    return (
        <ul className="mt-3 space-y-1.5">
            {rows.map(({ t, icon, bg }) => (
                <li key={t} className="flex items-start gap-2.5">
                    <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-white ${bg}`} aria-hidden="true">
                        {icon}
                    </span>
                    <span>{t}</span>
                </li>
            ))}
        </ul>
    );
}
