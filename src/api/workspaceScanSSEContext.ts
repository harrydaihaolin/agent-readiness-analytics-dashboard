// Context for the SSE-backed dashboard-mode workspace scan. Mirrors
// `workspaceScanContext.ts` (polling provider) but carries the richer
// snapshot shape introduced by Bundle D.
//
// Components in `src/components/Live*.tsx` and `src/pages/LivePage.tsx`
// read this via `useLiveWorkspaceScan()`. Outside of dashboard mode
// (static-JSON or polling) keep using the legacy `useWorkspaceScan()`.

import { createContext, useContext } from "react";
import type {
  LogLineEvent,
  PromptRecord,
  RepoFindingAddedEvent,
  WorkspaceScanSnapshot,
} from "@/types";

export interface LiveWorkspaceState {
  snapshot: WorkspaceScanSnapshot | null;

  // Recent findings, newest-first, capped to avoid unbounded growth in
  // long-running scans (the page can pop bottom entries).
  recentFindings: RepoFindingAddedEvent[];

  // Recent log lines, capped similarly.
  recentLogs: LogLineEvent[];

  // True between snapshot fetch start and first SSE event delivery.
  connecting: boolean;

  // True after the EventSource emits `error` and our retry budget is
  // exhausted, OR after the snapshot fetch fails outright.
  errored: boolean;
  errorMessage: string | null;
}

export interface LiveWorkspaceContextValue extends LiveWorkspaceState {
  // Pending prompts surfaced separately so PromptsQueue doesn't have to
  // re-filter the snapshot on every render.
  pendingPrompts: PromptRecord[];
}

export const LiveWorkspaceContext =
  createContext<LiveWorkspaceContextValue | null>(null);

export function useLiveWorkspaceScan(): LiveWorkspaceContextValue {
  const ctx = useContext(LiveWorkspaceContext);
  if (ctx === null) {
    throw new Error(
      "useLiveWorkspaceScan must be used inside <WorkspaceScanSSEProvider>",
    );
  }
  return ctx;
}
