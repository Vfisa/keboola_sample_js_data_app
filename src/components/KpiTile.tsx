import React from 'react';

type Props = {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: 'default' | 'positive' | 'warning' | 'negative';
};

const toneClass: Record<NonNullable<Props['tone']>, string> = {
  default: 'text-slate-900 dark:text-slate-100',
  positive: 'text-emerald-600 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  negative: 'text-rose-600 dark:text-rose-400',
};

export function KpiTile({ label, value, hint, tone = 'default' }: Props) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm p-4 flex flex-col gap-1">
      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className={`text-2xl font-semibold ${toneClass[tone]}`}>{value}</div>
      {hint && (
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{hint}</div>
      )}
    </div>
  );
}
