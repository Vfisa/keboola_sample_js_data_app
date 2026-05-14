import { useReport } from '../lib/api';
import { KpiTile } from '../components/KpiTile';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatInt, formatPct, formatStars } from '../lib/format';

type Row = {
  total_orders: number;
  unique_buyers: number;
  gross_revenue_brl: number;
  avg_order_value_brl: number;
  on_time_pct: number;
  avg_review_score: number;
};
type Payload = { rows: Row[] };

export function KPIOverview() {
  const state = useReport<Payload>('/reports/kpis');

  if (state.status === 'loading') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <ChartSkeleton height={56} />
          </div>
        ))}
      </div>
    );
  }
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  const row = state.data.rows[0];
  if (!row) return <ErrorPanel message="No KPI row returned." />;

  const onTimeTone = row.on_time_pct >= 90 ? 'positive' : row.on_time_pct >= 75 ? 'warning' : 'negative';
  const reviewTone = row.avg_review_score >= 4.5 ? 'positive' : row.avg_review_score >= 3.5 ? 'warning' : 'negative';

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      <KpiTile label="Delivered orders" value={formatInt(row.total_orders)} hint="status = delivered" />
      <KpiTile label="Unique buyers" value={formatInt(row.unique_buyers)} hint="by customer_unique_id" />
      <KpiTile label="Gross revenue" value={formatBRL(row.gross_revenue_brl)} hint="price + freight" />
      <KpiTile label="Avg order value" value={formatBRL(row.avg_order_value_brl)} hint="per delivered order" />
      <KpiTile label="On-time delivery" value={formatPct(row.on_time_pct)} hint="vs. estimated date" tone={onTimeTone} />
      <KpiTile label="Avg review" value={formatStars(row.avg_review_score)} hint="1–5 ★ all reviews" tone={reviewTone} />
    </div>
  );
}
