import { useReport } from '../lib/api';
import { DataTable } from '../components/DataTable';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatInt, formatStars, shortHex } from '../lib/format';

type Row = {
  product_id: string;
  category: string | null;
  units_sold: number;
  revenue_brl: number;
  avg_review: number | null;
};
type Payload = { rows: Row[] };

export function TopProducts() {
  const state = useReport<Payload>('/reports/top-products');

  if (state.status === 'loading') return <ChartSkeleton height={420} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  return (
    <DataTable<Row>
      rows={state.data.rows}
      defaultSort={{ key: 'revenue_brl', dir: 'desc' }}
      columns={[
        {
          key: 'product_id',
          header: 'Product',
          render: (r) => (
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {shortHex(r.product_id)}
            </span>
          ),
        },
        {
          key: 'category',
          header: 'Category',
          render: (r) => (r.category ? r.category.replace(/_/g, ' ') : '—'),
        },
        { key: 'units_sold', header: 'Units', align: 'right', render: (r) => formatInt(r.units_sold) },
        {
          key: 'revenue_brl',
          header: 'Revenue',
          align: 'right',
          render: (r) => formatBRL(r.revenue_brl),
        },
        {
          key: 'avg_review',
          header: 'Avg review',
          align: 'right',
          render: (r) => formatStars(r.avg_review),
        },
      ]}
      maxHeight={440}
    />
  );
}
