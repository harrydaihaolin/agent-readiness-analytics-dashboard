import { Button } from "@/components/Button";
import type { WorkspaceType } from "@/types/onboarding";
import { color, fontSize, radius, space } from "@/design/tokens";

interface Props {
  onPick: (type: WorkspaceType) => void;
  onClose: () => void;
}

const OPTIONS: { id: WorkspaceType; label: string; hint: string }[] = [
  { id: "single_repo", label: "Single repo", hint: "One project. One score. Two-step wizard." },
  { id: "monorepo", label: "Monorepo", hint: "One .git, many packages. Picker groups by folder." },
  { id: "workspace", label: "Workspace", hint: "Many independent repos. Flat picker grid." },
];

export function SwitchTypeModal({ onPick, onClose }: Props) {
  return (
    <div
      role="dialog"
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 100,
      }}
    >
      <div
        style={{
          width: "90%", maxWidth: 800,
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          padding: space["2xl"],
        }}
      >
        <h2 style={{ color: color.textPrimary, margin: 0, fontSize: fontSize.xl }}>
          Pick a different scan type
        </h2>
        <p style={{ color: color.textMuted, marginTop: space.sm }}>
          The classifier got it wrong? Pick what matches your project.
        </p>
        <div
          style={{
            marginTop: space["2xl"],
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: space.lg,
          }}
        >
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => onPick(o.id)}
              style={{
                padding: space.lg,
                background: color.bgSurfaceRaised,
                border: `1px solid ${color.borderDefault}`,
                borderRadius: radius.card,
                textAlign: "left",
                cursor: "pointer",
                color: color.textPrimary,
              }}
            >
              <div style={{ fontSize: fontSize.md, fontWeight: 600 }}>{o.label}</div>
              <div style={{ color: color.textMuted, fontSize: fontSize.xs, marginTop: space.sm }}>
                {o.hint}
              </div>
            </button>
          ))}
        </div>
        <div style={{ marginTop: space["2xl"], display: "flex", justifyContent: "flex-end" }}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}
