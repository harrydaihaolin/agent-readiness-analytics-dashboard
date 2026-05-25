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
      const data = await fetchJson<ScanIndex>("/data/index.json", { fetcher });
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

