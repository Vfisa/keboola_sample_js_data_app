import {
  ResponsiveContainer,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatCompact, formatInt } from '../lib/format';

type Payload = {
  distribution: { score: number; n_reviews: number }[];
  trend: { month: string; avg_score: number; n_reviews: number }[];
};

export function Reviews() {
  const state = useReport<Payload>('/reports/reviews');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={320} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
          Score distribution
        </div>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={state.data.distribution} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={theme.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="score"
                tick={{ fill: theme.textMuted, fontSize: 11 }}
                stroke={theme.textMuted}
                tickFormatter={(v) => `${v}★`}
              />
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
                formatter={(value: number) => [formatInt(value), 'Reviews']}
                labelFormatter={(v) => `${v} stars`}
              />
              <Bar dataKey="n_reviews" name="Reviews" fill={theme.series[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
          Avg score per month
        </div>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <LineChart data={state.data.trend} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={theme.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: theme.textMuted, fontSize: 11 }}
                stroke={theme.textMuted}
              />
              <YAxis
                domain={[1, 5]}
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
                  name === 'Reviews' ? [formatInt(value), name] : [(value as number).toFixed(2), 'Avg ★']
                }
              />
              <Line
                dataKey="avg_score"
                name="Avg ★"
                stroke={theme.series[2]}
                strokeWidth={2}
                dot={{ r: 2, fill: theme.series[2] }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
