import { useEffect, useState } from 'react';
import { getTheme, toggleTheme, subscribeToTheme } from '../theme';

export function ThemeToggle() {
  const [theme, setLocal] = useState(getTheme());
  useEffect(() => subscribeToTheme((t) => setLocal(t)), []);

  return (
    <button
      onClick={toggleTheme}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      <span aria-hidden>{theme === 'dark' ? '☀' : '🌙'}</span>
      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
