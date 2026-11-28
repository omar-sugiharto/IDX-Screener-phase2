import { Link } from '@inertiajs/react';

/** Small "?" that opens the exact calculation on the "How we score" page. */
export default function HelpLink({
    anchor,
    label,
}: {
    anchor: string;
    label?: string;
}) {
    return (
        <Link
            href={`/method#${anchor}`}
            aria-label={label ?? 'How this is calculated'}
            title={label ?? 'How this is calculated'}
            className="ml-1 inline-flex size-4 items-center justify-center rounded-full border border-slate-300 align-middle text-[10px] font-bold text-slate-500 hover:border-blue-500 hover:text-blue-700"
        >
            ?
        </Link>
    );
}
