import { color, fontSize, radius, space } from "@/design/tokens";
import { WaterFlowBar } from "./WaterFlowBar";

interface Repo {
  id: string;
  name: string;
  path: string;
}

interface Props {
  repo: Repo;
  state: "queued" | "scanning" | "completed" | "failed";
  progressPct: number;
  score: number | null;
  errorMessage?: string;
}

export function LiveRepoCard({ repo, state, progressPct, score, errorMessage }: Props) {
  const borderColor =
    state === "completed" ? color.success :
    state === "failed" ? color.danger :
    state === "scanning" ? color.accentPrimary :
    color.borderDefault;

  return (
    <div
      style={{
        padding: space.lg,
        background: color.bgSurface,
        border: `1px solid ${borderColor}`,
        borderRadius: radius.card,
        display: "flex",
        flexDirection: "column",
        gap: space.sm,
        minHeight: 110,
      }}
    >
      <div style={{ color: color.textPrimary, fontSize: fontSize.md, fontWeight: 600 }}>
        {repo.name}
      </div>
      <div style={{ color: color.textMuted, fontSize: fontSize.xs }}>
        {repo.path}
      </div>
      <div style={{ flex: 1 }} />
      {state === "queued" && (
        <div style={{ color: color.textFaint, fontSize: fontSize.sm }}>Waiting…</div>
      )}
      {state === "scanning" && (
        <>
          <div style={{ color: color.textSecondary, fontSize: fontSize.xs, marginBottom: 2 }}>
            Scanning… {Math.round(progressPct)}%
          </div>
          <WaterFlowBar pct={progressPct} />
        </>
      )}
      {state === "completed" && score !== null && (
        <div style={{ color: color.success, fontSize: fontSize.xl, fontWeight: 700 }}>
          {score.toFixed(1)}
        </div>
      )}
      {state === "failed" && (
        <div style={{ color: color.danger, fontSize: fontSize.sm }}>
          {errorMessage ?? "Scan failed"}
        </div>
      )}
    </div>
  );
}
