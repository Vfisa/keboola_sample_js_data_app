import express from 'express';
import compression from 'compression';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

if (process.env.NODE_ENV !== 'production') {
  const { config } = await import('dotenv');
  for (const candidate of ['.env.local', '.env local', '.env']) {
    if (existsSync(candidate)) {
      config({ path: candidate });
      break;
    }
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3000;

const app = express();
app.use(compression());
app.use(express.json());

// Keboola sends POST / as a startup liveness probe. Must return 200.
app.all('/', (req, res, next) => {
  if (req.method === 'POST') return res.status(200).json({ status: 'ok' });
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    env: {
      hasToken: Boolean(process.env.KBC_TOKEN),
      hasQueryServiceUrl: Boolean(process.env.QUERY_SERVICE_URL),
      hasManifest: Boolean(process.env.KBC_WORKSPACE_MANIFEST_PATH),
      hasWorkspaceFallback: Boolean(process.env.WORKSPACE_ID),
      branchId: process.env.BRANCH_ID || null,
    },
  });
});

// Lazy-load runQuery so a missing token only breaks the /api/reports endpoints,
// not /api/health or POST /. The dashboard can still load, surface what's
// missing, and tell the user what to put in .env.local.
let _runQuery = null;
async function getRunQuery() {
  if (!_runQuery) {
    const mod = await import('./queryService.js');
    _runQuery = mod.runQuery;
  }
  return _runQuery;
}

import {
  kpisSQL,
  revenueTrendSQL,
  topCategoriesSQL,
  topProductsSQL,
  revenueByStateSQL,
  newVsReturningSQL,
  paymentMixSQL,
  reviewDistributionSQL,
  reviewTrendSQL,
  deliveryPerformanceSQL,
  topSellersSQL,
} from './reports.js';

function singleQueryHandler(name, sql) {
  return async (req, res) => {
    try {
      const runQuery = await getRunQuery();
      const rows = await runQuery(sql);
      res.json({ name, rows });
    } catch (err) {
      console.error(`[report:${name}] ${err.message}`);
      res.status(500).json({ name, error: err.message });
    }
  };
}

app.get('/api/reports/kpis',                singleQueryHandler('kpis', kpisSQL));
app.get('/api/reports/revenue-trend',       singleQueryHandler('revenue-trend', revenueTrendSQL));
app.get('/api/reports/top-categories',      singleQueryHandler('top-categories', topCategoriesSQL));
app.get('/api/reports/top-products',        singleQueryHandler('top-products', topProductsSQL));
app.get('/api/reports/revenue-by-state',    singleQueryHandler('revenue-by-state', revenueByStateSQL));
app.get('/api/reports/new-vs-returning',    singleQueryHandler('new-vs-returning', newVsReturningSQL));
app.get('/api/reports/payment-mix',         singleQueryHandler('payment-mix', paymentMixSQL));
app.get('/api/reports/delivery-performance',singleQueryHandler('delivery-performance', deliveryPerformanceSQL));
app.get('/api/reports/top-sellers',         singleQueryHandler('top-sellers', topSellersSQL));

// Reviews report is two queries (distribution + monthly trend) in one payload.
app.get('/api/reports/reviews', async (req, res) => {
  try {
    const runQuery = await getRunQuery();
    const [distribution, trend] = await Promise.all([
      runQuery(reviewDistributionSQL),
      runQuery(reviewTrendSQL),
    ]);
    res.json({ name: 'reviews', distribution, trend });
  } catch (err) {
    console.error(`[report:reviews] ${err.message}`);
    res.status(500).json({ name: 'reviews', error: err.message });
  }
});

if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(JSON.stringify({
    level: 'info',
    event: 'server_start',
    port: PORT,
    distAvailable: existsSync(distDir),
    timestamp: new Date().toISOString(),
  }));
});
