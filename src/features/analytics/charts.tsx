import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import type { Analytics } from '@/api/types';
import { compactNumber, usd } from '@/lib/format';
import { useChartPalette } from './palette';

type Day = Analytics['daily'][number];

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Tooltip card shared by the charts; values use text colours, not series colours. */
function ChartTooltip({
  active,
  payload,
  label,
  rows,
}: Partial<TooltipContentProps<number, string>> & {
  rows: (day: Day) => Array<{ name: string; value: string; color: string }>;
}) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload as Day;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <p className="mb-1 font-medium text-zinc-900 dark:text-zinc-100">
        {shortDate(String(label))}
      </p>
      {rows(day).map((row) => (
        <p
          key={row.name}
          className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300"
        >
          <span
            className="h-2 w-2 rounded-sm"
            style={{ background: row.color }}
          />
          <span className="flex-1">{row.name}</span>
          <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {row.value}
          </span>
        </p>
      ))}
    </div>
  );
}

const AXIS = { fontSize: 11 } as const;

/** Round axis ticks (steps of 1, 2, 2.5 or 5 × 10ⁿ) covering 0…max. */
function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0];
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10]
    .map((m) => m * magnitude)
    .find((s) => s >= raw)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) =>
    Number((i * step).toPrecision(12)),
  );
}

/** Spend per day: one series, so no legend; the card title names it. */
export function SpendChart({ daily }: { daily: Day[] }) {
  const c = useChartPalette();
  const ticks = niceTicks(Math.max(...daily.map((d) => d.costUsd)));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={c.grid} />
        <XAxis
          dataKey="date"
          tickFormatter={shortDate}
          tick={{ ...AXIS, fill: c.axis }}
          tickLine={false}
          axisLine={{ stroke: c.grid }}
          minTickGap={24}
        />
        <YAxis
          ticks={ticks}
          domain={[0, ticks[ticks.length - 1] || 1]}
          tickFormatter={(v: number) => usd(v)}
          tick={{ ...AXIS, fill: c.axis }}
          tickLine={false}
          axisLine={false}
          width={64}
        />
        <Tooltip
          cursor={{ fill: c.grid, opacity: 0.5 }}
          content={
            <ChartTooltip
              rows={(d) => [
                { name: 'Spend', value: usd(d.costUsd), color: c.series },
                {
                  name: 'Tokens',
                  value: compactNumber(d.tokens),
                  color: 'transparent',
                },
                { name: 'Runs', value: String(d.runs), color: 'transparent' },
              ]}
            />
          }
        />
        <Bar
          dataKey="costUsd"
          name="Spend"
          fill={c.series}
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Runs per day, stacked by outcome. */
export function RunsChart({ daily }: { daily: Day[] }) {
  const c = useChartPalette();
  const data = daily.map((d) => ({
    ...d,
    other: Math.max(0, d.runs - d.completed - d.failed),
  }));
  const series = [
    { key: 'completed', name: 'Completed', color: c.good },
    { key: 'failed', name: 'Failed', color: c.critical },
    { key: 'other', name: 'Other (cancelled, running)', color: c.other },
  ] as const;

  return (
    <div>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ background: s.color }}
            />
            {s.name}
          </li>
        ))}
      </ul>
      <ResponsiveContainer width="100%" height={196}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={c.grid} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tick={{ ...AXIS, fill: c.axis }}
            tickLine={false}
            axisLine={{ stroke: c.grid }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ ...AXIS, fill: c.axis }}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <Tooltip
            cursor={{ fill: c.grid, opacity: 0.5 }}
            content={
              <ChartTooltip
                rows={(d) => [
                  {
                    name: 'Completed',
                    value: String(d.completed),
                    color: c.good,
                  },
                  {
                    name: 'Failed',
                    value: String(d.failed),
                    color: c.critical,
                  },
                  {
                    name: 'Other',
                    value: String(Math.max(0, d.runs - d.completed - d.failed)),
                    color: c.other,
                  },
                ]}
              />
            }
          />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              stackId="runs"
              fill={s.color}
              // A surface-coloured outline leaves a gap between stacked segments.
              stroke={c.surface}
              strokeWidth={2}
              radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
              maxBarSize={28}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A thin proportional bar for table rows (the table is the accessible view). */
export function ShareBar({ value, max }: { value: number; max: number }) {
  const c = useChartPalette();
  const width = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800">
      <div
        className="h-full rounded-full"
        style={{ width: `${width}%`, background: c.series }}
      />
    </div>
  );
}
