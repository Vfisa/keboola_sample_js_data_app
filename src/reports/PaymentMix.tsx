import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useReport } from '../lib/api';
import { useChartTheme } from '../lib/chartTheme';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatInt } from '../lib/format';

type Row = {
  payment_type: string;
  n_payments: number;
  avg_installments: number;
  total_brl: number;
};
type Payload = { rows: Row[] };

const LABELS: Record<string, string> = {
  credit_card: 'Credit card',
  boleto: 'Boleto',
  voucher: 'Voucher',
  debit_card: 'Debit card',
};

export function PaymentMix() {
  const state = useReport<Payload>('/reports/payment-mix');
  const theme = useChartTheme();

  if (state.status === 'loading') return <ChartSkeleton height={320} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  const rows = state.data.rows;
  const total = rows.reduce((s, r) => s + (r.n_payments ?? 0), 0);
  const dataWithLabels = rows.map((r) => ({
    ...r,
    label: LABELS[r.payment_type] ?? r.payment_type,
    pct: total ? ((r.n_payments / total) * 100).toFixed(1) : '0',
  }));

  return (
    <div className="flex flex-col md:flex-row gap-4 items-stretch">
      <div style={{ width: '100%', height: 240 }} className="flex-1">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={dataWithLabels}
              dataKey="n_payments"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={90}
              paddingAngle={2}
              stroke={theme.tooltipBg}
            >
              {dataWithLabels.map((_, i) => (
                <Cell key={i} fill={theme.series[i % theme.series.length]} />
              ))}
            </Pie>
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
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex-1 grid grid-cols-1 gap-2 text-xs">
        {dataWithLabels.map((r, i) => (
          <div
            key={r.payment_type}
            className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ background: theme.series[i % theme.series.length] }}
                aria-hidden
              />
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{r.label}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 flex-shrink-0">
              <span>{r.pct}%</span>
              <span className="text-slate-400 dark:text-slate-500">•</span>
              <span>{r.avg_installments}× avg</span>
              <span className="text-slate-400 dark:text-slate-500">•</span>
              <span>{formatBRL(r.total_brl)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
