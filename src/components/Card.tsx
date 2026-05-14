import React from 'react';
import { ErrorBoundary } from '../ErrorBoundary';

type Props = {
  title: string;
  subtitle?: string;
  className?: string;
  children: React.ReactNode;
};

export function Card({ title, subtitle, className = '', children }: Props) {
  return (
    <section
      className={
        'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden ' +
        className
      }
    >
      <header className="px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </header>
      <div className="p-4">
        <ErrorBoundary variant="card">{children}</ErrorBoundary>
      </div>
    </section>
  );
}
