import * as React from "react";
import { Link } from "react-router-dom";
import { color, gradeColor, tabularNumeric } from "@/design/tokens";

function gradeFromScore(s: number): string {
  if (s >= 95) return "S";
  if (s >= 90) return "A";
  if (s >= 80) return "B";
  if (s >= 70) return "C";
  if (s >= 60) return "D";
  return "F";
}

export type RepoRowState =
  | { kind: "completed"; path: string; overall_score: number }
  | { kind: "scanning"; path: string }
  | { kind: "queued" }
  | { kind: "failed"; path: string };

const cellStyle: React.CSSProperties = { padding: "8px 14px", fontSize: 13 };
const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "2fr 80px 80px 100px",
  alignItems: "center",
  borderTop: `1px solid ${color.borderDefault}`,
};

export function RepoRow({
  scanId,
  row,
}: {
  scanId: string;
  row: RepoRowState;
}) {
  if (row.kind === "queued") {
    return (
      <div style={gridStyle}>
        <div style={{ ...cellStyle, color: color.textMuted }}>—</div>
        <div
          style={{ ...cellStyle, textAlign: "right", color: color.textMuted }}
        >
          —
        </div>
        <div
          style={{ ...cellStyle, textAlign: "right", color: color.textMuted }}
        >
          —
        </div>
        <div style={{ ...cellStyle, color: color.textMuted }}>queued</div>
      </div>
    );
  }
  if (row.kind === "scanning") {
    return (
      <div style={{ ...gridStyle, background: "rgba(167,139,250,0.05)" }}>
        <div style={cellStyle}>
          <code style={{ color: color.textPrimary }}>
            {row.path.split("/").pop()}
          </code>
        </div>
        <div
          style={{ ...cellStyle, textAlign: "right", color: color.textMuted }}
        >
          —
        </div>
        <div
          style={{ ...cellStyle, textAlign: "right", color: color.textMuted }}
        >
          —
        </div>
        <div style={{ ...cellStyle, color: color.accentPrimary }}>
          scanning…
        </div>
      </div>
    );
  }
  if (row.kind === "failed") {
    return (
      <div style={gridStyle}>
        <div style={cellStyle}>
          <code style={{ color: color.textPrimary }}>
            {row.path.split("/").pop()}
          </code>
        </div>
        <div
          style={{ ...cellStyle, textAlign: "right", color: color.danger }}
        >
          —
        </div>
        <div
          style={{
            ...cellStyle,
            textAlign: "right",
            color: color.danger,
            fontWeight: 700,
          }}
        >
          F
        </div>
        <div style={{ ...cellStyle, color: color.danger }}>failed</div>
      </div>
    );
  }
  const g = gradeFromScore(row.overall_score);
  const repoSlug = encodeURIComponent(row.path);
  return (
    <Link
      to={`/workspaces/${scanId}/repos/${repoSlug}`}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div style={gridStyle}>
        <div style={cellStyle}>
          <code style={{ color: color.textPrimary }}>
            {row.path.split("/").pop()}
          </code>
        </div>
        <div
          style={{
            ...cellStyle,
            textAlign: "right",
            color: color.textPrimary,
            ...tabularNumeric,
          }}
        >
          {row.overall_score.toFixed(1)}
        </div>
        <div
          style={{
            ...cellStyle,
            textAlign: "right",
            color: gradeColor(g),
            fontWeight: 700,
          }}
        >
          {g}
        </div>
        <div style={{ ...cellStyle, color: color.success }}>scanned</div>
      </div>
    </Link>
  );
}
