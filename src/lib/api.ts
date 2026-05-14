import { useEffect, useState } from 'react';

const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  payload: unknown;
  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

export async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json' },
  });
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    /* leave null */
  }
  if (!res.ok) {
    const msg = (body && (body.error || body.message)) || `Request failed: ${res.status}`;
    throw new ApiError(msg, res.status, body);
  }
  return body as T;
}

type State<T> =
  | { status: 'loading'; data: null; error: null }
  | { status: 'ok'; data: T; error: null }
  | { status: 'error'; data: null; error: Error };

export function useReport<T>(path: string): State<T> {
  const [state, setState] = useState<State<T>>({ status: 'loading', data: null, error: null });
  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', data: null, error: null });
    getJSON<T>(path)
      .then((data) => {
        if (!cancelled) setState({ status: 'ok', data, error: null });
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ status: 'error', data: null, error: err });
      });
    return () => {
      cancelled = true;
    };
  }, [path]);
  return state;
}
