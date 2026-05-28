import { color, radius } from "@/design/tokens";

interface Props {
  pct: number; // 0-100
}

const KEYFRAMES_ID = "agent-readiness-waterflow-keyframes";

function ensureKeyframes() {
  if (typeof document === "undefined") return;
  if (document.getElementById(KEYFRAMES_ID)) return;
  const style = document.createElement("style");
  style.id = KEYFRAMES_ID;
  style.textContent = `
    @keyframes ar-waterflow {
      0%   { transform: translateX(-100%); }
      100% { transform: translateX(100%);  }
    }
  `;
  document.head.appendChild(style);
}

export function WaterFlowBar({ pct }: Props) {
  ensureKeyframes();
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{
        position: "relative",
        height: 6,
        width: "100%",
        background: color.bgSurfaceRaised,
        borderRadius: radius.pill,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0, left: 0, bottom: 0,
          width: `${clamped}%`,
          background: color.success,
          transition: "width 200ms ease-out",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0, bottom: 0, left: 0,
            width: "40%",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.32) 50%, transparent 100%)",
            animation: "ar-waterflow 1.6s linear infinite",
          }}
        />
      </div>
    </div>
  );
}
