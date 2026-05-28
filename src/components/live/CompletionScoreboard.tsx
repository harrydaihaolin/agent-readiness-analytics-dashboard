import { color, fontSize, radius, space } from "@/design/tokens";

interface Props {
  overallScore: number;
  pillarScores: Record<string, number>;
  repoCount: number;
}

export function CompletionScoreboard({ overallScore, pillarScores, repoCount }: Props) {
  return (
    <div
      style={{
        padding: space["2xl"],
        background: color.bgSurfaceRaised,
        border: `1px solid ${color.success}`,
        borderRadius: radius.card,
        display: "grid",
        gridTemplateColumns: "auto 1fr",
        gap: space["3xl"],
        marginBottom: space["2xl"],
      }}
    >
      <div>
        <div style={{ color: color.textMuted, fontSize: fontSize.xs, textTransform: "uppercase", letterSpacing: 1 }}>
          Scan complete
        </div>
        <div style={{ color: color.success, fontSize: 48, fontWeight: 700, marginTop: space.sm }}>
          {overallScore.toFixed(1)}
        </div>
        <div style={{ color: color.textMuted, fontSize: fontSize.sm }}>
          {repoCount} repos scored
        </div>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: space.lg,
        }}
      >
        {Object.entries(pillarScores).map(([k, v]) => (
          <div key={k}>
            <div style={{ color: color.textMuted, fontSize: fontSize.xs, textTransform: "capitalize" }}>
              {k.replace("_", " ")}
            </div>
            <div style={{ color: color.textPrimary, fontSize: fontSize.lg, fontWeight: 600, marginTop: 4 }}>
              {v.toFixed(0)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
