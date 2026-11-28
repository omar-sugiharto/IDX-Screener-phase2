import { useMemo, useState } from 'react';
import {
    Line,
    LineChart as RLineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { num } from '@/lib/screener';
import { cn } from '@/lib/utils';
import type { PricePoint } from '@/types/screener';

type Range = '1M' | '3M' | '1Y';
const DAYS: Record<Range, number> = { '1M': 31, '3M': 92, '1Y': 366 };

function since(points: PricePoint[], range: Range): PricePoint[] {
    if (!points.length) return points;
    const last = new Date(`${points[points.length - 1].date}T00:00:00`);
    const from = new Date(last.getTime() - DAYS[range] * 86400000)
        .toISOString()
        .slice(0, 10);
    return points.filter((p) => p.date >= from);
}

const shortDate = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
    });

/** Closing prices as a line, with 1M / 3M / 1Y buttons. Green if the period ended higher, red if lower. */
export default function LineChart({
    points,
    ranges = ['1M', '3M', '1Y'],
    initial = '3M',
    height = 180,
}: {
    points: PricePoint[];
    ranges?: Range[];
    initial?: Range;
    height?: number;
}) {
    const [range, setRange] = useState<Range>(initial);
    const shown = useMemo(() => since(points, range), [points, range]);

    if (points.length < 2) {
        return (
            <p className="py-6 text-sm text-slate-500">
                Not enough history yet for a chart.
            </p>
        );
    }
    const first = shown[0]?.close ?? 0;
    const last = shown[shown.length - 1]?.close ?? 0;
    const change = first ? last / first - 1 : 0;
    const colour = change >= 0 ? '#15803d' : '#b91c1c';

    return (
        <div>
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span
                    className={change >= 0 ? 'text-green-700' : 'text-red-700'}
                >
                    {change >= 0 ? '▲' : '▼'} {num(Math.abs(change) * 100)}%
                    over {range}
                </span>
                <span
                    className="inline-flex rounded-md border border-slate-200 bg-white p-0.5"
                    role="group"
                    aria-label="Chart period"
                >
                    {ranges.map((r) => (
                        <button
                            key={r}
                            type="button"
                            onClick={() => setRange(r)}
                            aria-pressed={r === range}
                            className={cn(
                                'rounded px-2 py-0.5 font-semibold',
                                r === range
                                    ? 'bg-blue-700 text-white'
                                    : 'text-slate-600 hover:bg-slate-100',
                            )}
                        >
                            {r}
                        </button>
                    ))}
                </span>
            </div>
            <div style={{ height }}>
                <ResponsiveContainer width="100%" height="100%">
                    <RLineChart
                        data={shown}
                        margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
                    >
                        <XAxis
                            dataKey="date"
                            tickFormatter={shortDate}
                            tick={{ fontSize: 11, fill: '#64748b' }}
                            minTickGap={40}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            domain={['auto', 'auto']}
                            tick={{ fontSize: 11, fill: '#64748b' }}
                            width={48}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v: number) => num(v, 0)}
                        />
                        <Tooltip
                            formatter={(v: number) => [num(v, 0), 'Close']}
                            labelFormatter={(l: string) => shortDate(l)}
                            contentStyle={{ fontSize: 12, borderRadius: 8 }}
                        />
                        <Line
                            type="monotone"
                            dataKey="close"
                            stroke={colour}
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                        />
                    </RLineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
