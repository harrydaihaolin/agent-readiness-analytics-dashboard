import {
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { INLINED, fetchJson } from "./scanFetcher";
import { WorkspaceScanContext } from "./workspaceScanContext";
import type { ScanEnvelope } from "@/types";

interface Props {
  scanId: string;
  pollMs?: number;
  fetcher?: typeof fetch;
  children: ReactNode;
}

export function WorkspaceScanProvider({
  scanId,
  pollMs = 1500,
  fetcher,
  children,
}: Props) {
  const [env, setEnv] = useState<ScanEnvelope | null>(null);
  const stopped = useRef(false);

  useEffect(() => {
    stopped.current = false;
    const path =
      scanId === "_inlined" ? INLINED : `/data/scans/${scanId}/scan.json`;

    const tick = async (): Promise<void> => {
      const data = await fetchJson<ScanEnvelope>(path, { fetcher });
      if (data) setEnv(data);
      if (data && ["completed", "failed", "cancelled"].includes(data.status)) {
        if (!stopped.current) {
          stopped.current = true;
          setTimeout(async () => {
            const final = await fetchJson<ScanEnvelope>(path, { fetcher });
            if (final) setEnv(final);
          }, pollMs);
        }
      }
    };

    tick();
    const id = setInterval(() => {
      if (stopped.current) return;
      tick();
    }, pollMs);
    return () => {
      stopped.current = true;
      clearInterval(id);
    };
  }, [scanId, pollMs, fetcher]);

  return (
    <WorkspaceScanContext.Provider value={env}>
      {children}
    </WorkspaceScanContext.Provider>
  );
}

