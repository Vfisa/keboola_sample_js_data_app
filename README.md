# Olist Brazilian E-commerce — Keboola JS Data App

A sample Keboola Data App that surfaces 10 reports over the
`in.c-olist-brazilian-ecommerce` bucket in project **5725 ("Cuesta Training — Master")**.

- **Stack:** Vite + React + TypeScript + Tailwind + Recharts (frontend) · Express on Node (backend) · Query Service for live Snowflake reads.
- **Theme:** Light + Dark, system-preference default, persisted in `localStorage`.
- **Data:** ~99,441 orders, 2016‑09 → 2018‑10, 11 source tables. Revenue queries restrict to delivered orders.

## The 10 reports

| # | Report | Visualisation | Source tables |
|---:|---|---|---|
| 1 | KPI overview tiles | 6 metric tiles | orders, items, customers, reviews |
| 2 | Revenue trend (monthly) | line + bar | orders, items |
| 3 | Top product categories | horizontal bar | items, products, category translation |
| 4 | Top 20 products | sortable table | items, products, reviews |
| 5 | Revenue by Brazilian state | horizontal bar (top 10 + Other) | orders, items, customers |
| 6 | New vs returning buyers | stacked bar | orders, customers |
| 7 | Payment method mix | donut + breakdown | payments |
| 8 | Reviews — distribution & monthly trend | bar + line | reviews |
| 9 | Delivery performance | bar + bucket cards | orders |
| 10 | Top 20 sellers | sortable table | items, sellers, reviews |

## Run locally

```bash
cp .env.example .env.local       # then edit .env.local — see env-var list below
npm install
npm run dev                      # Vite on :5173, Express on :3030 (concurrently)
# Or: production-like mode
PORT=3030 npm start              # Express serves built assets + API on :3030
```

Open <http://localhost:5173> (dev mode hot reload) or <http://localhost:3030> (built).

> Why 3030 and not 3000? Local dev defaults to 3030 to avoid colliding with other
> Node services that grab 3000. Inside the Keboola container, supervisord sets
> `PORT=3000` and nginx proxies 8888 → 127.0.0.1:3000, so production is unaffected.

### Required environment variables

Fill these in `.env.local` before running. The dashboard shows a yellow banner up top listing whatever's missing.

| Var | What to put |
|---|---|
| `BRANCH_ID` | `default` is fine — `server/queryService.js` auto-resolves it to a numeric ID via Storage REST at startup. |
| `KBC_TOKEN` | A Storage API token. Keboola → Settings → API Tokens. |
| `QUERY_SERVICE_URL` | `https://query.us-east4.gcp.keboola.com` for project 5725 (GCP US East 4 — note: NO `-service` in the hostname; verify with `host query.us-east4.gcp.keboola.com`). |
| `WORKSPACE_ID` | The numeric ID of a Snowflake workspace you own in project 5725. Keboola → Workspaces. (Or set `KBC_WORKSPACE_MANIFEST_PATH` to a JSON file with `{"workspaceId": "..."}`.) |

Quick sanity checks once running:

```bash
curl http://localhost:3000/api/health           # 200 with env flags
curl -X POST http://localhost:3000/             # 200 — Keboola liveness probe
curl http://localhost:3000/api/reports/kpis     # JSON {rows: [...]}; needs env filled in
```

## Layout

```
keboola_sample_js_data_app/
├── server/
│   ├── index.js                 # Express, GET+POST /, /api/health, /api/reports/*
│   ├── queryService.js          # Query Service client (typed-row helper, branch resolver)
│   └── reports.js               # SQL for all 10 reports
├── src/
│   ├── main.tsx                 # ErrorBoundary wraps App; window error/rejection handlers
│   ├── App.tsx                  # Dashboard shell + env-banner + 10 report cards
│   ├── ErrorBoundary.tsx        # variant="page" (root) and variant="card" (per chart)
│   ├── theme.ts                 # Dark/light toggle + system-pref tracking
│   ├── components/              # Card, KpiTile, DataTable, ThemeToggle, Loading
│   ├── lib/                     # api.ts (fetch + useReport hook), format.ts, chartTheme.ts
│   └── reports/                 # 10 report components
├── keboola-config/              # nginx + supervisord + setup.sh (for the Keboola container)
├── package.json
├── vite.config.ts               # proxies /api → :3000 in dev mode
├── tailwind.config.js           # darkMode: 'class'
├── .env.example                 # template — copy to .env.local
└── README.md
```

## Dark mode

Click the **☀ / 🌙** toggle in the header. The choice is persisted in
`localStorage` under the `theme` key. If you've never clicked it, the
dashboard follows your OS's `prefers-color-scheme` and updates live when
you change it.

Every chart reads colors from `useChartTheme()`, which swaps a curated
palette tuned for contrast in each mode. No hard-coded `#000` strokes —
toggling won't leak light-mode colors into dark-mode charts.

## Deploying to Keboola (when you're ready)

This task scaffolds + validates locally only. To deploy:

1. **Push to a git remote** — Keboola Data Apps build from a git URL.
   `git remote add origin <url> && git push -u origin main`.
2. In Keboola → **Apps → Create App → Python/JS**, paste the repo URL,
   pick the branch.
3. In **Advanced Settings → Storage Access**, enable Storage Access and
   add the 11 Olist tables (read-only is enough — none of the reports
   write back).
4. Don't redeclare `BRANCH_ID` / `KBC_TOKEN` / `QUERY_SERVICE_URL` /
   `KBC_WORKSPACE_MANIFEST_PATH` as custom secrets — the platform
   injects them automatically when Storage Access is on.
5. Deploy → wait for build → open the URL → hit `/api/health` first to
   confirm env vars made it in.

## Validating data

The 10 reports all hit the live bucket. Spot-check the KPI tiles
against MCP `query_data` if you want to cross-validate:

- **Delivered orders** = 96,478 (`SELECT COUNT(*) FROM "in.c-olist-brazilian-ecommerce"."olist_orders_dataset" WHERE "order_status" = 'delivered'`)
- **Gross revenue** ≈ R$ 15.42M
- **Avg review** = 4.09 ★
- **On-time delivery** ≈ 91.9%
- **Top state** = SP (São Paulo)
- **Top category** = health_beauty (~R$ 1.26M)

## Notes & gotchas

- **All source columns are TEXT.** Aggregates use `TRY_CAST(... AS FLOAT)`. Timestamps use `TO_TIMESTAMP_NTZ(...)`.
- **Output aliases are quoted** (`AS "month"`, not `AS month`) so Snowflake doesn't fold them to uppercase. The React code destructures lowercase keys.
- **Snowflake database name is not hardcoded.** The Keboola workspace sets the session default DB. In Main it's `KBC_USE4_5725`; in a dev branch it's a different one — hardcoding would break branched deploys.
- **`customer_id` vs. `customer_unique_id`** — `customer_id` is per-order, not per-buyer. All "unique buyers" metrics dedup on `customer_unique_id`.
