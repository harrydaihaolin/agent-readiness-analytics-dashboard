import { useState } from "react";

import { useOnboarding } from "@/api/onboardingContext";
import { Button } from "@/components/Button";
import type { WorkspaceType } from "@/types/onboarding";
import { color, fontSize, radius, space } from "@/design/tokens";

interface Props {
  selectedPaths: string[];
  onStarted: () => void;
  committedType: WorkspaceType;
}

export function StepStart({ selectedPaths, onStarted, committedType }: Props) {
  const { state, commit, phase } = useOnboarding();
  const [submitting, setSubmitting] = useState(false);
  if (!state) return null;

  const handleStart = async () => {
    setSubmitting(true);
    try {
      await commit(committedType, selectedPaths);
      onStarted();
    } finally {
      setSubmitting(false);
    }
  };

  const etaSec = selectedPaths.length * 30; // rough estimate; real ETA comes from spec § 6.6

  return (
    <div>
      <h1 style={{ fontSize: fontSize["2xl"], color: color.textPrimary, margin: 0 }}>
        Ready to start
      </h1>
      <p style={{ color: color.textMuted, marginTop: space.sm }}>
        Confirm the scan settings, then we'll fire up the workers.
      </p>

      <div
        style={{
          marginTop: space["2xl"],
          padding: space["2xl"],
          background: color.bgSurfaceRaised,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          display: "grid",
          gridTemplateColumns: "120px 1fr",
          gap: space.md,
          color: color.textSecondary,
        }}
      >
        <div style={{ color: color.textMuted }}>Type</div>
        <div style={{ color: color.textPrimary, fontWeight: 500 }}>
          {committedType.replace("_", " ")}
        </div>
        <div style={{ color: color.textMuted }}>Repos selected</div>
        <div style={{ color: color.textPrimary, fontWeight: 500 }}>
          {selectedPaths.length} repos
        </div>
        <div style={{ color: color.textMuted }}>ETA estimate</div>
        <div style={{ color: color.textPrimary }}>~{Math.ceil(etaSec / 60)} min</div>
      </div>

      <div style={{ marginTop: space["3xl"], display: "flex", justifyContent: "flex-end" }}>
        <Button
          variant="primary"
          disabled={submitting || phase === "committing"}
          onClick={handleStart}
        >
          {submitting ? "Starting…" : "Start scan →"}
        </Button>
      </div>
    </div>
  );
}
