import { color, fontSize, radius, space } from "@/design/tokens";
import { PromptPage } from "./PromptPage";

interface Props {
  steps: string[];
  currentStep: number; // 0-indexed
  children: React.ReactNode;
}

export function WizardLayout({ steps, currentStep, children }: Props) {
  return (
    <PromptPage>
      <ul
        style={{
          display: "flex",
          gap: space.lg,
          padding: 0,
          margin: `0 0 ${space["3xl"]}px 0`,
          listStyle: "none",
          justifyContent: "center",
        }}
      >
        {steps.map((label, i) => {
          const active = i === currentStep;
          const done = i < currentStep;
          return (
            <li
              key={label}
              role="listitem"
              data-active={active ? "true" : "false"}
              style={{
                display: "flex",
                alignItems: "center",
                gap: space.sm,
                fontSize: fontSize.sm,
                color: active
                  ? color.textPrimary
                  : done
                  ? color.textSecondary
                  : color.textFaint,
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: radius.pill,
                  background: active
                    ? color.accentPrimary
                    : done
                    ? color.success
                    : color.bgSurfaceRaised,
                  color: active || done ? color.bgCanvas : color.textMuted,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {done ? "✓" : i + 1}
              </span>
              {label}
            </li>
          );
        })}
      </ul>
      <div>{children}</div>
    </PromptPage>
  );
}
