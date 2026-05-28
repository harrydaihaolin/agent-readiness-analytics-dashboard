import { useCallback, useEffect, useMemo, useState } from "react";

import type { OnboardingState, WorkspaceType } from "@/types/onboarding";
import {
  fetchOnboardingState,
  postOnboardingCommit,
  postReconfigure,
} from "./onboardingClient";
import {
  OnboardingContext,
  type OnboardingContextValue,
  type OnboardingPhase,
} from "./onboardingContext";

interface Props {
  scanId: string;
  children: React.ReactNode;
  // Test seam — defaults to global fetch.
  fetcher?: typeof fetch;
}

export function OnboardingProvider({ scanId, children, fetcher = fetch }: Props) {
  const [phase, setPhase] = useState<OnboardingPhase>("loading");
  const [state, setState] = useState<OnboardingState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await fetchOnboardingState(scanId, fetcher);
        if (cancelled) return;
        setState(s);
        setPhase("ready");
      } catch (e) {
        if (cancelled) return;
        setErrorMessage(e instanceof Error ? e.message : String(e));
        setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [scanId, fetcher]);

  const commit = useCallback(
    async (type: WorkspaceType, selectedPaths: string[]) => {
      setPhase("committing");
      try {
        await postOnboardingCommit(scanId, { type, selected_paths: selectedPaths }, fetcher);
        setPhase("committed");
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : String(e));
        setPhase("error");
      }
    },
    [scanId, fetcher],
  );

  const reconfigure = useCallback(async () => {
    setPhase("reconfiguring");
    try {
      await postReconfigure(scanId, fetcher);
      // Reload state so UI reflects the cleared selection (frontend
      // routes back to /onboarding/:scanId via next_url).
      const s = await fetchOnboardingState(scanId, fetcher);
      setState(s);
      setPhase("ready");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : String(e));
      setPhase("error");
    }
  }, [scanId, fetcher]);

  const value: OnboardingContextValue = useMemo(
    () => ({ scanId, phase, state, errorMessage, commit, reconfigure }),
    [scanId, phase, state, errorMessage, commit, reconfigure],
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}
