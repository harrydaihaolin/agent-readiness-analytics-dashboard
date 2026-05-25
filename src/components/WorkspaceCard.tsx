import { Link } from "react-router-dom";
import { color, gradeColor, tabularNumeric } from "@/design/tokens";
import type { ScanProgress, WorkspaceSummary } from "@/types";

function gradeFromScore(score: number): string {
  if (score >= 95) return "S";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function MiniSparkline({ points }: { points: number[] }) {
  if (points.length < 2) return <div style={{ height: 24 }} />;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const w = 200,
    h = 24;
  const xs = points.map((_, i) => (i / (points.length - 1)) * w);
  const ys = points.map((p) => h - ((p - min) / range) * h);
  const path = xs
    .map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${ys[i].toFixed(1)}`)
    .join(" ");
  const last = points[points.length - 1];
  const first = points[0];
  const stroke = last >= first ? color.success : color.danger;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h}>
      <path d={path} fill="none" stroke={stroke} strokeWidth={1.5} />
    </svg>
  );
}

interface Props {
  ws: WorkspaceSummary;
  isActive: boolean;
  activeProgress?: ScanProgress;
}

export function WorkspaceCard({ ws, isActive, activeProgress }: Props) {
  const borderColor = isActive ? color.accentPrimary : color.borderDefault;
  const grade =
    ws.overall_score !== null ? gradeFromScore(ws.overall_score) : null;
  return (
    <Link
      to={`/workspaces/${ws.scan_id}`}
      style={{ textDecoration: "none" }}
    >
      <div
        style={{
          background: color.bgSurface,
          border: `1px solid ${borderColor}`,
          borderRadius: 6,
          padding: 14,
          position: "relative",
        }}
      >
        {isActive && (
          <span
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              background: "rgba(167,139,250,0.2)",
              color: color.accentPrimary,
              fontSize: 10,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              fontWeight: 600,
              padding: "2px 8px",
              borderRadius: 3,
            }}
          >
            SCANNING
          </span>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
          }}
        >
          <div
            style={{
              fontWeight: 600,
              fontSize: 14,
              color: color.textPrimary,
            }}
          >
            {ws.workspace_path}
          </div>
          {ws.overall_score !== null && (
            <div
              style={{
                color: grade ? gradeColor(grade) : color.textPrimary,
                fontWeight: 700,
                fontSize: 18,
                ...tabularNumeric,
              }}
            >
              {ws.overall_score.toFixed(1)}
            </div>
          )}
        </div>
        <div style={{ color: color.textMuted, fontSize: 12, marginTop: 2 }}>
          {ws.repo_count ?? "?"} repos{grade ? ` · grade ${grade}` : ""}
          {ws.completed_at
            ? ` · ${new Date(ws.completed_at).toLocaleDateString()}`
            : ""}
        </div>
        <div
          style={{
            marginTop: 10,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {isActive && activeProgress ? (
            <>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  background: color.borderDefault,
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${(activeProgress.completed / activeProgress.total) * 100}%`,
                    background: color.accentPrimary,
                  }}
                />
              </div>
              <span style={{ color: color.accentPrimary, fontSize: 11 }}>
                {activeProgress.completed}/{activeProgress.total}
              </span>
            </>
          ) : (
            <>
              <MiniSparkline points={ws.trend_points} />
              {ws.delta !== undefined && (
                <span
                  style={{
                    color: ws.delta >= 0 ? color.success : color.danger,
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {ws.delta >= 0 ? "+" : ""}
                  {ws.delta.toFixed(1)}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
