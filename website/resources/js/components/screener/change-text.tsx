import { cn } from '@/lib/utils';

/** "up 1.2% today" in green, "down 0.8% today" in red. */
export default function ChangeText({
    value,
    suffix = 'today',
    className,
}: {
    value: number | null;
    suffix?: string;
    className?: string;
}) {
    if (value == null) {
        return (
            <span className={cn('text-slate-500', className)}>
                no change data
            </span>
        );
    }
    if (Math.abs(value) < 0.0005) {
        return (
            <span className={cn('text-slate-500', className)}>
                unchanged {suffix}
            </span>
        );
    }
    const size = Math.abs(value * 100).toFixed(1);

    return value > 0 ? (
        <span className={cn('font-semibold text-green-700', className)}>
            up {size}% {suffix}
        </span>
    ) : (
        <span className={cn('font-semibold text-red-700', className)}>
            down {size}% {suffix}
        </span>
    );
}
