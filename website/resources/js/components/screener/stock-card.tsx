import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import ChangeText from '@/components/screener/change-text';
import ReasonList from '@/components/screener/reason-list';
import ScoreBars from '@/components/screener/score-bars';
import VerdictBadge from '@/components/screener/verdict-badge';
import { assess, rupiah } from '@/lib/screener';
import type { Stock } from '@/types/screener';

/** One stock on the home page or Today's list. */
export default function StockCard({ stock, rank }: { stock: Stock; rank?: number }) {
    const a = assess(stock);
    const href = `/stock/${stock.code}`;

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="text-xl font-bold">
                        <Link href={href} className="hover:underline">
                            {rank ? `${rank}. ` : ''}
                            {stock.name ?? stock.code}
                        </Link>{' '}
                        <span className="text-base font-normal text-slate-500">{stock.code}</span>
                    </h3>
                    <p className="mt-0.5">
                        {rupiah(stock.close)} · <ChangeText value={stock.chg_1d} />
                    </p>
                </div>
                <VerdictBadge tone={a.tone}>{a.verdict}</VerdictBadge>
            </div>
            <ReasonList a={a} />
            <ScoreBars stock={stock} />
            <Link
                href={href}
                className="mt-4 inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline"
            >
                Why? See the full explanation <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
        </article>
    );
}
