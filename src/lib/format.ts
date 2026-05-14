const brl = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});
const brlPrecise = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});
const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const compactFmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const pctFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

export function formatBRL(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '—';
  return brl.format(v);
}

export function formatBRLPrecise(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '—';
  return brlPrecise.format(v);
}

export function formatInt(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '—';
  return intFmt.format(v);
}

export function formatCompact(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '—';
  return compactFmt.format(v);
}

export function formatPct(v: number | null | undefined, suffix = '%'): string {
  if (v == null || !Number.isFinite(v)) return '—';
  return `${pctFmt.format(v)}${suffix}`;
}

export function formatStars(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '—';
  return `${v.toFixed(2)} ★`;
}

/** Shorten a 32-char hex id for table display. */
export function shortHex(s: string | null | undefined): string {
  if (!s) return '—';
  return s.length > 12 ? `${s.slice(0, 8)}…${s.slice(-4)}` : s;
}
