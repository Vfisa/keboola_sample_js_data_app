import { ResponsiveContainer, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Bar, Cell } from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatCompact, formatInt, formatPct } from '../lib/format';

type Row = { bucket: string; n_orders: number; avg_days_to_deliver: number | null };
type Payload = { rows: Row[] };

const BUCKET_META: Record<string, { label: string; tone: 'positive' | 'warning' | 'negative' | 'default' }> = {
  on_time: { label: 'On time', tone: 'positive' },
  late: { label: 'Late', tone: 'warning' },
  in_progress: { label: 'In progress', tone: 'default' },
  not_fulfilled: { label: 'Not fulfilled', tone: 'negative' },
};

export function DeliveryPerformance() {
  const state = useReport<Payload>('/reports/delivery-performance');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={320} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  const rows = state.data.rows;
  const total = rows.reduce((s, r) => s + (r.n_orders ?? 0), 0);
  const data = rows.map((r) => {
    const meta = BUCKET_META[r.bucket] ?? { label: r.bucket, tone: 'default' as const };
    const color =
      meta.tone === 'positive' ? theme.positive : meta.tone === 'warning' ? theme.warning : meta.tone === 'negative' ? theme.negative : theme.series[5];
    const pct = total ? (r.n_orders / total) * 100 : 0;
    return { ...r, label: meta.label, color, pct };
  });

  return (
    <div className="flex flex-col gap-3">
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={theme.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: theme.text, fontSize: 11 }} stroke={theme.textMuted} />
            <YAxis
              tickFormatter={(v) => formatCompact(v as number)}
              tick={{ fill: theme.textMuted, fontSize: 11 }}
              stroke={theme.textMuted}
            />
            <Tooltip
              contentStyle={{
                background: theme.tooltipBg,
                border: `1px solid ${theme.tooltipBorder}`,
                color: theme.tooltipText,
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(value: number) => [formatInt(value), 'Orders']}
            />
            <Bar dataKey="n_orders" radius={[4, 4, 0, 0]}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        {data.map((d) => (
          <div
            key={d.bucket}
            className="px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
          >
            <div className="font-medium text-slate-900 dark:text-slate-100">{d.label}</div>
            <div className="text-slate-600 dark:text-slate-300 mt-0.5">
              {formatInt(d.n_orders)} • {formatPct(d.pct)}
            </div>
            <div className="text-slate-500 dark:text-slate-400 mt-0.5">
              avg {d.avg_days_to_deliver != null ? `${d.avg_days_to_deliver}d` : '—'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
