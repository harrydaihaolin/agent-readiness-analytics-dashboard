import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { OnboardingProvider } from "@/api/OnboardingProvider";
import { useOnboarding } from "@/api/onboardingContext";
import { color } from "@/design/tokens";
import { StepDetected } from "@/components/wizard/StepDetected";
import { StepPickRepos } from "@/components/wizard/StepPickRepos";
import { StepStart } from "@/components/wizard/StepStart";
import { WizardLayout } from "@/components/wizard/WizardLayout";
import type { WorkspaceType } from "@/types/onboarding";

interface Props {
  fetcherOverride?: typeof fetch;
}

export function OnboardingPage({ fetcherOverride }: Props = {}) {
  const { scanId = "" } = useParams<{ scanId: string }>();
  return (
    <OnboardingProvider scanId={scanId} fetcher={fetcherOverride}>
      <OnboardingPageInner />
    </OnboardingProvider>
  );
}

function OnboardingPageInner() {
  const { state, phase, errorMessage } = useOnboarding();
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [typeOverride, setTypeOverride] = useState<WorkspaceType | null>(null);
  const resumeApplied = useRef(false);

  useEffect(() => {
    if (!state || resumeApplied.current) return;
    resumeApplied.current = true;
    const t = typeOverride ?? state.committed_type;
    const priorPaths = state.selection?.selected_paths;
    if (t !== "single_repo" && priorPaths && priorPaths.length > 0) {
      setStepIndex(1);
      setSelectedPaths(priorPaths);
    }
  }, [state, typeOverride]);

  if (phase === "loading") return <p style={{ color: color.textMuted }}>Loading…</p>;
  if (phase === "error") return <p style={{ color: color.danger }}>Onboarding error: {errorMessage}</p>;
  if (!state) return null;

  const effectiveType = typeOverride ?? state.committed_type;
  const isSingleRepo = effectiveType === "single_repo";
  const steps = isSingleRepo
    ? ["Detected", "Start"]
    : ["Detected", "Pick repos", "Start"];

  // A single repo enumerates as root_has_git with zero NESTED repos, so
  // enumeration.repos is []. Fall back to the workspace root itself, or the
  // scan commits an empty selection and the worker scans nothing.
  const enumeratedPaths = isSingleRepo
    ? [state.enumeration.root]
    : state.enumeration.repos.map((r) => r.path);
  const effectiveSelection = selectedPaths.length ? selectedPaths : enumeratedPaths;

  let content: React.ReactNode;
  if (stepIndex === 0) {
    content = (
      <StepDetected
        committedType={effectiveType}
        onSwitchType={setTypeOverride}
        onNext={() => setStepIndex(1)}
      />
    );
  } else if (!isSingleRepo && stepIndex === 1) {
    content = (
      <StepPickRepos
        committedType={effectiveType}
        onNext={(paths) => {
          setSelectedPaths(paths);
          setStepIndex(2);
        }}
      />
    );
  } else {
    content = (
      <StepStart
        committedType={effectiveType}
        selectedPaths={effectiveSelection}
        onStarted={() => navigate(`/live/${state.scan_id}`)}
      />
    );
  }

  return (
    <WizardLayout steps={steps} currentStep={stepIndex}>
      {content}
    </WizardLayout>
  );
}
