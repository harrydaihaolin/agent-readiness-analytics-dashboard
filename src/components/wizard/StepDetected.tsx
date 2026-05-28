import { useState } from "react";

import { useOnboarding } from "@/api/onboardingContext";
import { Button } from "@/components/Button";
import type { WorkspaceType } from "@/types/onboarding";
import { color, fontSize, radius, space } from "@/design/tokens";
import { SwitchTypeModal } from "./SwitchTypeModal";

interface Props {
  onNext: () => void;
  onSwitchType: (type: WorkspaceType) => void;
  committedType: WorkspaceType;
}

export function StepDetected({ onNext, onSwitchType, committedType }: Props) {
  const { state } = useOnboarding();
  const [showSwitch, setShowSwitch] = useState(false);
  if (!state) return null;
  const { enumeration: enum_, classification: cls } = state;
  const isSingleRepo = committedType === "single_repo";

  return (
    <div>
      <h1 style={{ fontSize: fontSize["2xl"], color: color.textPrimary, margin: 0 }}>
        Detected your project
      </h1>
      <p style={{ color: color.textMuted, marginTop: space.sm }}>
        Quick scan of <code>{enum_.root}</code> finished in {enum_.elapsed_ms}ms.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: space.lg,
          marginTop: space["2xl"],
        }}
      >
        <Kpi label="Git repos found" value={`${enum_.repos.length} repos`} />
        <Kpi label="Directories walked" value={`${enum_.directories_walked}`} />
        <Kpi label="Root has .git" value={enum_.root_has_git ? "Yes" : "No"} />
      </div>

      <div
        style={{
          marginTop: space["3xl"],
          padding: space["2xl"],
          background: color.bgSurfaceRaised,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
        }}
      >
        <div style={{ color: color.textMuted, fontSize: fontSize.xs, textTransform: "uppercase", letterSpacing: 1 }}>
          Suggested classification
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: space.md,
            marginTop: space.sm,
          }}
        >
          <span style={{ fontSize: fontSize.xl, color: color.accentPrimary, fontWeight: 600 }}>
            {cls.suggested_type.replace("_", " ")}
          </span>
          {committedType !== cls.suggested_type && (
            <span style={{ color: color.textMuted, fontSize: fontSize.xs }}>
              (differs from CLI command)
            </span>
          )}
          <span style={{ color: color.textMuted, fontSize: fontSize.sm }}>
            {cls.confidence} confidence
          </span>
        </div>
        <p style={{ color: color.textSecondary, marginTop: space.md }}>{cls.rationale}</p>
      </div>

      <div
        style={{
          marginTop: space["3xl"],
          display: "flex",
          gap: space.md,
          justifyContent: "flex-end",
        }}
      >
        <Button variant="ghost" onClick={() => setShowSwitch(true)}>
          Switch type
        </Button>
        <Button variant="primary" onClick={onNext}>
          {isSingleRepo ? "Start scan →" : "Next: pick repos →"}
        </Button>
      </div>

      {showSwitch && (
        <SwitchTypeModal
          onPick={(t) => {
            onSwitchType(t);
            setShowSwitch(false);
          }}
          onClose={() => setShowSwitch(false)}
        />
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        padding: space.lg,
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
      }}
    >
      <div style={{ color: color.textMuted, fontSize: fontSize.xs, textTransform: "uppercase", letterSpacing: 1 }}>
        {label}
      </div>
      <div style={{ color: color.textPrimary, fontSize: fontSize.xl, fontWeight: 600, marginTop: space.xs }}>
        {value}
      </div>
    </div>
  );
}
