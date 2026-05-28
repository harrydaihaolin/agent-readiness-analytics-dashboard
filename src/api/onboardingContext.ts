import { createContext, useContext } from "react";

import type { OnboardingState } from "@/types/onboarding";

export type OnboardingPhase =
  | "loading"
  | "ready"       // OnboardingState loaded, no selection yet
  | "committing"  // POST /commit in flight
  | "committed"   // selection set; wizard will navigate to /live
  | "reconfiguring" // POST /reconfigure in flight
  | "error";

export interface OnboardingContextValue {
  scanId: string;
  phase: OnboardingPhase;
  state: OnboardingState | null;
  errorMessage: string | null;
  commit(type: OnboardingState["committed_type"], selectedPaths: string[]): Promise<void>;
  reconfigure(): Promise<void>;
}

export const OnboardingContext = createContext<OnboardingContextValue | null>(
  null,
);

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error("useOnboarding must be used inside an OnboardingProvider");
  }
  return ctx;
}
