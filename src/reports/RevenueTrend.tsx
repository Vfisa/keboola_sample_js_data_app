import {
  ResponsiveContainer,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Bar,
  Line,
} from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatCompact, formatInt } from '../lib/format';

type Row = { month: string; orders: number; revenue_brl: number };
type Payload = { rows: Row[] };

export function RevenueTrend() {
  const state = useReport<Payload>('/reports/revenue-trend');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={320} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  return (
    <div style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer>
        <ComposedChart data={state.data.rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: theme.textMuted, fontSize: 11 }} stroke={theme.textMuted} />
          <YAxis
            yAxisId="left"
            tickFormatter={(v) => formatCompact(v as number)}
            tick={{ fill: theme.textMuted, fontSize: 11 }}
            stroke={theme.textMuted}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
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
            formatter={(value: number, name: string) =>
              name === 'Revenue (BRL)' ? [formatBRL(value), name] : [formatInt(value), name]
            }
          />
          <Legend wrapperStyle={{ fontSize: 12, color: theme.text }} />
          <Bar yAxisId="left" dataKey="revenue_brl" name="Revenue (BRL)" fill={theme.series[0]} radius={[4, 4, 0, 0]} />
          <Line
            yAxisId="right"
            dataKey="orders"
            name="Orders"
            stroke={theme.series[2]}
            strokeWidth={2}
            dot={{ r: 2, fill: theme.series[2] }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
