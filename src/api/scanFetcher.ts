// Sentinel: when this path is requested AND window.__SCAN_ENVELOPE__ is
// present, return that instead of hitting the network. This lets static
// reports (Plan 1, render_workspace_report) work under file:// where
// fetch is blocked by CORS.
export const INLINED = "/data/scan.json" as const;

export interface FetchOptions {
  fetcher?: typeof fetch;
  signal?: AbortSignal;
}

declare global {
  interface Window {
    __SCAN_ENVELOPE__?: unknown;
  }
}

export async function fetchJson<T = unknown>(
  path: string,
  opts: FetchOptions = {},
): Promise<T | null> {
  if (
    path === INLINED &&
    typeof window !== "undefined" &&
    window.__SCAN_ENVELOPE__
  ) {
    return window.__SCAN_ENVELOPE__ as T;
  }
  const f = opts.fetcher ?? fetch.bind(globalThis);
  try {
    const res = await f(path, { signal: opts.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
