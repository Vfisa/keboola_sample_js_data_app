type Props = { lines?: number; height?: string };

export function Loading({ lines = 4, height = 'h-4' }: Props) {
  return (
    <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Loading data">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={`${height} bg-slate-200 dark:bg-slate-800 rounded`}
          style={{ width: `${60 + ((i * 17) % 35)}%` }}
        />
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 280 }: { height?: number }) {
  return (
    <div
      className="animate-pulse bg-slate-200/60 dark:bg-slate-800/60 rounded"
      style={{ height }}
      aria-busy="true"
      aria-label="Loading chart"
    />
  );
}

export function ErrorPanel({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3">
      <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
        Failed to load
      </div>
      <div className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-mono break-words">
        {message}
      </div>
      <div className="mt-2 text-[11px] text-rose-500 dark:text-rose-400">
        Check <code>/api/health</code> to see which env vars are missing in <code>.env.local</code>.
      </div>
    </div>
  );
}
