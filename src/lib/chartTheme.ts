import { useEffect, useState } from 'react';
import { getTheme, subscribeToTheme } from '../theme';

export type ChartTheme = {
  text: string;
  textMuted: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  series: string[];
  primary: string;
  positive: string;
  warning: string;
  negative: string;
};

const LIGHT: ChartTheme = {
  text: '#0f172a',
  textMuted: '#64748b',
  grid: '#e2e8f0',
  tooltipBg: '#ffffff',
  tooltipBorder: '#cbd5e1',
  tooltipText: '#0f172a',
  // Modest, distinguishable palette tuned for both themes.
  series: ['#0891b2', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#ec4899', '#84cc16'],
  primary: '#0891b2',
  positive: '#10b981',
  warning: '#f59e0b',
  negative: '#ef4444',
};

const DARK: ChartTheme = {
  text: '#e2e8f0',
  textMuted: '#94a3b8',
  grid: '#334155',
  tooltipBg: '#0f172a',
  tooltipBorder: '#475569',
  tooltipText: '#e2e8f0',
  series: ['#22d3ee', '#c084fc', '#fbbf24', '#34d399', '#f87171', '#60a5fa', '#f472b6', '#a3e635'],
  primary: '#22d3ee',
  positive: '#34d399',
  warning: '#fbbf24',
  negative: '#f87171',
};

export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState(getTheme());
  useEffect(() => subscribeToTheme((t) => setTheme(t)), []);
  return theme === 'dark' ? DARK : LIGHT;
}
