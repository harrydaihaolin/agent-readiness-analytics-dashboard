import { createContext, useContext } from "react";
import type { ScanEnvelope } from "@/types";

export const WorkspaceScanContext = createContext<ScanEnvelope | null>(null);

export function useWorkspaceScan(): ScanEnvelope | null {
  return useContext(WorkspaceScanContext);
}
