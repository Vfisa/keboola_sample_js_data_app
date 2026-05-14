import React, { useMemo, useState } from 'react';

export type Column<T> = {
  key: keyof T & string;
  header: string;
  align?: 'left' | 'right';
  width?: string;
  /** Render cell value. Default: stringify. */
  render?: (row: T) => React.ReactNode;
  /** Sort comparator override; default uses raw value. Numeric values are coerced. */
  sortValue?: (row: T) => string | number | null | undefined;
};

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  maxHeight?: number;
};

export function DataTable<T extends Record<string, any>>({ rows, columns, defaultSort, maxHeight = 360 }: Props<T>) {
  const [sort, setSort] = useState(defaultSort ?? null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const valueOf = col.sortValue ?? ((r: T) => r[col.key]);
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = valueOf(a);
      const bv = valueOf(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [rows, sort, columns]);

  function toggleSort(key: string) {
    setSort((cur) => {
      if (!cur || cur.key !== key) return { key, dir: 'desc' };
      return { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' };
    });
  }

  return (
    <div
      className="overflow-auto rounded-lg border border-slate-100 dark:border-slate-800"
      style={{ maxHeight }}
    >
      <table className="min-w-full text-xs">
        <thead className="bg-slate-50 dark:bg-slate-900/80 sticky top-0 z-10">
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  className={
                    'px-3 py-2 font-medium uppercase tracking-wider text-[10px] text-slate-500 dark:text-slate-400 select-none cursor-pointer ' +
                    (c.align === 'right' ? 'text-right ' : 'text-left ')
                  }
                  style={c.width ? { width: c.width } : undefined}
                  onClick={() => toggleSort(c.key)}
                >
                  <span className="inline-flex items-center gap-1">
                    {c.header}
                    {active && (
                      <span aria-hidden className="text-slate-400">
                        {sort?.dir === 'asc' ? '▲' : '▼'}
                      </span>
                    )}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
              >
                No data.
              </td>
            </tr>
          )}
          {sorted.map((row, i) => (
            <tr
              key={i}
              className="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={
                    'px-3 py-1.5 ' +
                    (c.align === 'right'
                      ? 'text-right text-slate-700 dark:text-slate-200 tabular-nums '
                      : 'text-left text-slate-700 dark:text-slate-200 ')
                  }
                >
                  {c.render ? c.render(row) : row[c.key] != null ? String(row[c.key]) : '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
