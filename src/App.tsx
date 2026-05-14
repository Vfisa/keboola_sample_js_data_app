import { useEffect, useState } from 'react';
import { Card } from './components/Card';
import { ThemeToggle } from './components/ThemeToggle';
import { KPIOverview } from './reports/KPIOverview';
import { RevenueTrend } from './reports/RevenueTrend';
import { TopCategories } from './reports/TopCategories';
import { TopProducts } from './reports/TopProducts';
import { RevenueByState } from './reports/RevenueByState';
import { NewVsReturning } from './reports/NewVsReturning';
import { PaymentMix } from './reports/PaymentMix';
import { Reviews } from './reports/Reviews';
import { DeliveryPerformance } from './reports/DeliveryPerformance';
import { TopSellers } from './reports/TopSellers';
import { getJSON } from './lib/api';

type Health = {
  status: string;
  env: {
    hasToken: boolean;
    hasQueryServiceUrl: boolean;
    hasManifest: boolean;
    hasWorkspaceFallback: boolean;
    branchId: string | null;
  };
};

function EnvBanner() {
  const [health, setHealth] = useState<Health | null>(null);
  useEffect(() => {
    getJSON<Health>('/health').then(setHealth).catch(() => setHealth(null));
  }, []);

  if (!health) return null;
  const missing: string[] = [];
  if (!health.env.hasToken) missing.push('KBC_TOKEN');
  if (!health.env.hasQueryServiceUrl) missing.push('QUERY_SERVICE_URL');
  if (!health.env.hasManifest && !health.env.hasWorkspaceFallback)
    missing.push('KBC_WORKSPACE_MANIFEST_PATH or WORKSPACE_ID');
  if (!health.env.branchId) missing.push('BRANCH_ID');

  if (missing.length === 0) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-xs flex items-start gap-3">
      <span className="text-amber-700 dark:text-amber-300 text-base leading-none">⚠</span>
      <div className="flex-1">
        <div className="font-semibold text-amber-800 dark:text-amber-200">
          Missing local environment variables
        </div>
        <div className="mt-1 text-amber-700 dark:text-amber-300">
          The dashboard's reports will fail to load until you fill in{' '}
          <code className="font-mono">.env.local</code>:
          <span className="ml-1 font-mono">{missing.join(', ')}</span>.
        </div>
        <div className="mt-1 text-amber-600 dark:text-amber-400">
          See the README for what each value should be.
        </div>
      </div>
    </div>
  );
}

export function App() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="inline-block w-2.5 h-2.5 rounded-sm bg-brand-500 dark:bg-brand-400"
              />
              <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Olist Brazilian E-commerce
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Reporting dashboard · Keboola sample JS Data App · live from{' '}
              <code className="font-mono">in.c-olist-brazilian-ecommerce</code>
            </p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <EnvBanner />

        <section aria-label="Key metrics">
          <KPIOverview />
        </section>

        <Card title="Revenue trend" subtitle="Monthly gross revenue (BRL) and orders, delivered status only">
          <RevenueTrend />
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Top categories" subtitle="Revenue by product category (English names)">
            <TopCategories />
          </Card>
          <Card title="Revenue by state" subtitle="Brazilian state UF · top 10 + Other">
            <RevenueByState />
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="New vs returning buyers" subtitle="Monthly orders split by buyer's first-order month">
            <NewVsReturning />
          </Card>
          <Card title="Payment method mix" subtitle="Share of payment records · avg installments · total BRL">
            <PaymentMix />
          </Card>
        </div>

        <Card title="Reviews" subtitle="Score distribution (1–5★) and monthly average">
          <Reviews />
        </Card>

        <Card title="Delivery performance" subtitle="Order outcome buckets and average days from purchase to delivery">
          <DeliveryPerformance />
        </Card>

        <Card title="Top 20 products" subtitle="By revenue · units · avg review (click headers to sort)">
          <TopProducts />
        </Card>

        <Card title="Top 20 sellers" subtitle="By GMV · items · orders · avg review (click headers to sort)">
          <TopSellers />
        </Card>
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 py-6 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 mt-4">
        <p>
          Source: <code className="font-mono">in.c-olist-brazilian-ecommerce</code> · Keboola project 5725 ·
          Snowflake via Query Service · 99,441 orders, 2016‑09 → 2018‑10.
        </p>
      </footer>
    </div>
  );
}
