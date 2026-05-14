import { ResponsiveContainer, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Bar } from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatCompact, formatInt } from '../lib/format';

type Row = { month: string; new_buyer_orders: number; returning_buyer_orders: number };
type Payload = { rows: Row[] };

export function NewVsReturning() {
  const state = useReport<Payload>('/reports/new-vs-returning');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={320} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  return (
    <div style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer>
        <BarChart data={state.data.rows} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: theme.textMuted, fontSize: 11 }} stroke={theme.textMuted} />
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
            formatter={(value: number, name: string) => [formatInt(value), name]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: theme.text }} />
          <Bar
            dataKey="new_buyer_orders"
            stackId="orders"
            name="New buyer's first order"
            fill={theme.series[0]}
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="returning_buyer_orders"
            stackId="orders"
            name="Returning buyer order"
            fill={theme.series[1]}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
