import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { OnboardingProvider } from "@/api/OnboardingProvider";
import { useOnboarding } from "@/api/onboardingContext";
import { color } from "@/design/tokens";
import { StepDetected } from "@/components/wizard/StepDetected";
import { StepPickRepos } from "@/components/wizard/StepPickRepos";
import { StepStart } from "@/components/wizard/StepStart";
import { WizardLayout } from "@/components/wizard/WizardLayout";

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

  if (phase === "loading") return <p style={{ color: color.textMuted }}>Loading…</p>;
  if (phase === "error") return <p style={{ color: color.danger }}>Onboarding error: {errorMessage}</p>;
  if (!state) return null;

  const isSingleRepo = state.committed_type === "single_repo";
  const steps = isSingleRepo
    ? ["Detected", "Start"]
    : ["Detected", "Pick repos", "Start"];

  // Default selection if user skipped Pick (single_repo) = all repos.
  const effectiveSelection = selectedPaths.length
    ? selectedPaths
    : state.enumeration.repos.map((r) => r.path);

  let content: React.ReactNode;
  if (stepIndex === 0) {
    content = <StepDetected onNext={() => setStepIndex(isSingleRepo ? 1 : 1)} />;
  } else if (!isSingleRepo && stepIndex === 1) {
    content = (
      <StepPickRepos
        onNext={(paths) => {
          setSelectedPaths(paths);
          setStepIndex(2);
        }}
      />
    );
  } else {
    content = (
      <StepStart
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
