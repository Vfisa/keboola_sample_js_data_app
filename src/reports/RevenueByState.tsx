import { ResponsiveContainer, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Bar } from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatCompact, formatInt } from '../lib/format';

type Row = {
  state: string;
  orders: number;
  unique_buyers: number;
  revenue_brl: number;
};
type Payload = { rows: Row[] };

export function RevenueByState() {
  const state = useReport<Payload>('/reports/revenue-by-state');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={400} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  // Show top 10 by revenue, collapse the rest into "Other".
  const sorted = [...state.data.rows].sort((a, b) => (b.revenue_brl ?? 0) - (a.revenue_brl ?? 0));
  const top = sorted.slice(0, 10);
  const rest = sorted.slice(10);
  const restRow = rest.length
    ? {
        state: `Other (${rest.length})`,
        orders: rest.reduce((s, r) => s + (r.orders ?? 0), 0),
        unique_buyers: rest.reduce((s, r) => s + (r.unique_buyers ?? 0), 0),
        revenue_brl: rest.reduce((s, r) => s + (r.revenue_brl ?? 0), 0),
      }
    : null;
  const data = restRow ? [...top, restRow] : top;

  return (
    <div style={{ width: '100%', height: 400 }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={theme.grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v) => formatCompact(v as number)}
            tick={{ fill: theme.textMuted, fontSize: 11 }}
            stroke={theme.textMuted}
          />
          <YAxis
            type="category"
            dataKey="state"
            width={100}
            tick={{ fill: theme.text, fontSize: 11 }}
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
          <Bar dataKey="revenue_brl" name="Revenue (BRL)" fill={theme.series[1]} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
