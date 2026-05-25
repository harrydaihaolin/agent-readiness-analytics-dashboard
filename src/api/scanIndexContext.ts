import { createContext, useContext } from "react";
import type { ScanIndex } from "@/types";

export const ScanIndexContext = createContext<ScanIndex | null>(null);

export function useScanIndex(): ScanIndex | null {
  return useContext(ScanIndexContext);
}

export function useWorkspaces() {
  return useScanIndex()?.workspaces ?? [];
}

export function useActiveScans() {
  return useScanIndex()?.active ?? [];
}
