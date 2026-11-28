import type { Tone } from '@/lib/screener';
import { TONE_CLASSES } from '@/lib/screener';
import { cn } from '@/lib/utils';

export default function VerdictBadge({
    tone,
    children,
}: {
    tone: Tone;
    children: React.ReactNode;
}) {
    return (
        <span
            className={cn(
                'inline-block rounded-lg px-3 py-1.5 text-base font-bold',
                TONE_CLASSES[tone],
            )}
        >
            {children}
        </span>
    );
}
