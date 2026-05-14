import React from 'react';

type Props = { children: React.ReactNode; variant?: 'card' | 'page' };
type State = { error: Error | null; stack?: string };

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error, stack: error.stack };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error);
    console.error('[ErrorBoundary] componentStack:', info.componentStack);
  }

  render() {
    if (this.state.error) {
      if (this.props.variant === 'page') {
        return (
          <div className="min-h-screen bg-rose-50 dark:bg-rose-950 p-8">
            <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-800 shadow-sm p-6">
              <h1 className="text-lg font-semibold text-rose-700 dark:text-rose-300">
                Dashboard crashed while rendering
              </h1>
              <p className="mt-2 text-sm text-rose-600 dark:text-rose-400 font-mono break-words">
                {this.state.error.message}
              </p>
              {this.state.stack && (
                <pre className="mt-4 text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-3 overflow-auto max-h-96">
                  {this.state.stack}
                </pre>
              )}
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Open the browser DevTools console for the full stack trace.
              </p>
            </div>
          </div>
        );
      }
      return (
        <div className="h-64 flex items-center justify-center text-rose-600 dark:text-rose-400 text-sm p-4">
          <div className="max-w-md">
            <div className="font-semibold mb-1">Chart crashed while rendering</div>
            <div className="text-xs text-rose-500 dark:text-rose-400 font-mono break-words">
              {this.state.error.message}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
