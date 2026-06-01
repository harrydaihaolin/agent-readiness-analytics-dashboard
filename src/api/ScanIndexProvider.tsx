import {
  ReactNode,
  useEffect,
  useState,
} from "react";
import { fetchJson } from "./scanFetcher";
import {
  ScanIndexContext,
} from "./scanIndexContext";
import type { ScanIndex } from "@/types";

interface ProviderProps {
  pollMs?: number;
  fetcher?: typeof fetch;
  children: ReactNode;
}

export function ScanIndexProvider({
  pollMs = 5000,
  fetcher,
  children,
}: ProviderProps) {
  const [idx, setIdx] = useState<ScanIndex | null>(null);
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      // Live mode: the scanner computes the workspace index (grouping +
      // trends) and serves it here. The old static `/data/index.json` only
      // exists in static-export builds and 404s under the live server,
      // which left the History page permanently empty.
      const data = await fetchJson<ScanIndex>("/api/workspaces", { fetcher });
      if (!cancelled && data) setIdx(data);
    };
    tick();
    const id = setInterval(tick, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pollMs, fetcher]);
  return (
    <ScanIndexContext.Provider value={idx}>
      {children}
    </ScanIndexContext.Provider>
  );
}
