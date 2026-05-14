import { useReport } from '../lib/api';
import { DataTable } from '../components/DataTable';
import { ChartSkeleton, ErrorPanel } from '../components/Loading';
import { formatBRL, formatInt, formatStars, shortHex } from '../lib/format';

type Row = {
  seller_id: string;
  seller_state: string | null;
  seller_city: string | null;
  items_sold: number;
  orders_fulfilled: number;
  gmv_brl: number;
  avg_review: number | null;
};
type Payload = { rows: Row[] };

export function TopSellers() {
  const state = useReport<Payload>('/reports/top-sellers');

  if (state.status === 'loading') return <ChartSkeleton height={420} />;
  if (state.status === 'error') return <ErrorPanel message={state.error.message} />;

  return (
    <DataTable<Row>
      rows={state.data.rows}
      defaultSort={{ key: 'gmv_brl', dir: 'desc' }}
      columns={[
        {
          key: 'seller_id',
          header: 'Seller',
          render: (r) => (
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {shortHex(r.seller_id)}
            </span>
          ),
        },
        {
          key: 'seller_state',
          header: 'State',
          render: (r) =>
            r.seller_state ? (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {r.seller_state}
              </span>
            ) : (
              '—'
            ),
        },
        { key: 'items_sold', header: 'Items', align: 'right', render: (r) => formatInt(r.items_sold) },
        {
          key: 'orders_fulfilled',
          header: 'Orders',
          align: 'right',
          render: (r) => formatInt(r.orders_fulfilled),
        },
        {
          key: 'gmv_brl',
          header: 'GMV',
          align: 'right',
          render: (r) => formatBRL(r.gmv_brl),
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
