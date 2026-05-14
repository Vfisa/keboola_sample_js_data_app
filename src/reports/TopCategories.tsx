import { ResponsiveContainer, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Bar } from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatCompact } from '../lib/format';

type Row = { category: string; items_sold: number; revenue_brl: number };
type Payload = { rows: Row[] };

function prettifyCategory(s: string): string {
  if (!s) return 'unknown';
  return s.replace(/_/g, ' ');
}

export function TopCategories() {
  const state = useReport<Payload>('/reports/top-categories');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={400} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  const data = state.data.rows.map((r) => ({ ...r, category: prettifyCategory(r.category) }));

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
            dataKey="category"
            width={140}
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
              name === 'Revenue (BRL)' ? [formatBRL(value), name] : [formatCompact(value), name]
            }
          />
          <Bar dataKey="revenue_brl" name="Revenue (BRL)" fill={theme.series[0]} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
