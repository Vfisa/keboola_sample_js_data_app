/**
 * Keboola Query Service wrapper — copied verbatim from the keboola-js-data-app skill.
 *
 * Handles three things v1.0 of this skill got wrong:
 *   1. Auto-resolves BRANCH_ID="default" → numeric ID via Storage REST.
 *   2. Loads workspace ID from the manifest file OR a local-dev WORKSPACE_ID fallback.
 *   3. Converts SDK row arrays into typed objects, respecting Snowflake's
 *      lowercase internal column type names (fixed, real, text, …).
 */
import { readFileSync } from 'node:fs';
import { Client } from '@keboola/query-service';

const CACHE_TTL_MS = 60_000;
const cache = new Map();

let _client = null;
let _branchId = null;
let _workspaceId = null;

function loadWorkspaceId() {
  const manifestPath = process.env.KBC_WORKSPACE_MANIFEST_PATH;
  if (manifestPath) {
    const raw = readFileSync(manifestPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.workspaceId) {
      throw new Error(`Workspace manifest at ${manifestPath} missing "workspaceId"`);
    }
    return String(parsed.workspaceId);
  }
  if (process.env.WORKSPACE_ID) return String(process.env.WORKSPACE_ID);
  throw new Error(
    'Missing workspace ID: set KBC_WORKSPACE_MANIFEST_PATH (production) or WORKSPACE_ID (local dev) in .env.local'
  );
}

async function resolveBranchId(baseUrl, token) {
  const raw = process.env.BRANCH_ID || 'default';
  if (/^\d+$/.test(raw)) return raw;
  const connectionUrl = baseUrl
    .replace('://query-service.', '://connection.')
    .replace('://query.', '://connection.');
  const res = await fetch(`${connectionUrl}/v2/storage/dev-branches`, {
    headers: { 'X-StorageApi-Token': token },
  });
  if (!res.ok) throw new Error(`Failed to resolve BRANCH_ID=${raw} via Storage API (${res.status})`);
  const branches = await res.json();
  const def = branches.find((b) => b.isDefault);
  if (!def) throw new Error(`No default branch found while resolving BRANCH_ID=${raw}`);
  return String(def.id);
}

async function getClient() {
  if (_client) return { client: _client, branchId: _branchId, workspaceId: _workspaceId };

  const baseUrl = process.env.QUERY_SERVICE_URL;
  const token = process.env.KBC_TOKEN;
  if (!baseUrl) throw new Error('QUERY_SERVICE_URL is not set');
  if (!token) throw new Error('KBC_TOKEN is not set');

  _branchId = await resolveBranchId(baseUrl, token);
  _workspaceId = loadWorkspaceId();
  _client = new Client({ baseUrl, token });

  console.log(JSON.stringify({
    level: 'info',
    event: 'query_service_init',
    branchId: _branchId,
    workspaceId: _workspaceId,
    baseUrl,
  }));

  return { client: _client, branchId: _branchId, workspaceId: _workspaceId };
}

const NUMERIC_TYPE = /^(fixed|real|number|float|double|decimal|integer|int|bigint|smallint|tinyint|numeric)$/i;

function toObjects(result) {
  const columns = result?.columns ?? [];
  const rows = result?.data ?? [];
  const isNumeric = columns.map((c) => NUMERIC_TYPE.test(c?.type ?? ''));
  return rows.map((row) => {
    const obj = {};
    for (let i = 0; i < columns.length; i++) {
      const raw = row[i];
      if (raw == null) {
        obj[columns[i].name] = null;
      } else if (isNumeric[i] && typeof raw === 'string' && raw !== '') {
        const n = Number(raw);
        obj[columns[i].name] = Number.isFinite(n) ? n : raw;
      } else {
        obj[columns[i].name] = raw;
      }
    }
    return obj;
  });
}

export async function runQuery(sql) {
  const cached = cache.get(sql);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.rows;

  const { client, branchId, workspaceId } = await getClient();
  const t0 = Date.now();
  const results = await client.executeQuery({
    branchId,
    workspaceId,
    statements: [sql],
    transactional: false,
  });

  const first = Array.isArray(results) ? results[0] : results;
  const rows = toObjects(first);

  cache.set(sql, { at: Date.now(), rows });

  console.log(JSON.stringify({
    level: 'info',
    event: 'query_executed',
    duration_ms: Date.now() - t0,
    row_count: rows.length,
  }));

  return rows;
}
