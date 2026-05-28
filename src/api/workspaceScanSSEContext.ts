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
import type { OnboardingEvent } from "@/types/onboarding";

export interface LiveWorkspaceState {
  snapshot: WorkspaceScanSnapshot | null;

  recentFindings: RepoFindingAddedEvent[];

  recentLogs: LogLineEvent[];

  repoProgress: Record<string, number>;

  lastOnboardingEvent: OnboardingEvent | null;

  connecting: boolean;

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
