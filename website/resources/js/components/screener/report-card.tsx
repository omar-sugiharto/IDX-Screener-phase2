import { Check, X } from 'lucide-react';
import { CHECK_WORDS } from '@/lib/screener';
import { cn } from '@/lib/utils';
import type { CheckResult } from '@/types/screener';

/** Short labels for the nine yearly checks (full wording is in the tooltip). */
const SHORT: Record<string, string> = {
    profit: 'Profit',
    cash: 'Cash from business',
    roa_up: 'Return on assets up',
    cash_backed: 'Profit backed by cash',
    debt_down: 'Long-term debt not up',
    liquidity_up: 'Short-term bills easier',
    no_new_shares: 'No new shares',
    margin_up: 'Margin up',
    turnover_up: 'Sales per asset up',
};

/** The yearly report card (Piotroski) as a compact grid of ticks and crosses. */
export default function ReportCard({
    checks,
}: {
    checks: CheckResult[] | null;
}) {
    if (!checks?.length) {
        return null;
    }
    return (
        <ul className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-3">
            {checks.map(([key, ok]) => (
                <li
                    key={key}
                    title={(CHECK_WORDS[key] ?? [key, key])[ok ? 0 : 1]}
                    className="flex items-center gap-1.5 rounded-md bg-white px-2 py-1 ring-1 ring-slate-200"
                >
                    <span
                        className={cn(
                            'flex size-4 shrink-0 items-center justify-center rounded-full text-white',
                            ok ? 'bg-green-600' : 'bg-red-400',
                        )}
                        aria-label={ok ? 'Passed' : 'Not passed'}
                    >
                        {ok ? (
                            <Check className="size-3" />
                        ) : (
                            <X className="size-3" />
                        )}
                    </span>
                    {SHORT[key] ?? key}
                </li>
            ))}
        </ul>
    );
}
