import { useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspaces } from "@/api/scanIndexContext";
import { color, gradeColor, radius, tabularNumeric } from "@/design/tokens";

function gradeFromScore(s: number): string {
  if (s >= 95) return "S";
  if (s >= 90) return "A";
  if (s >= 80) return "B";
  if (s >= 70) return "C";
  if (s >= 60) return "D";
  return "F";
}

export function HistoryPage() {
  const workspaces = useWorkspaces();
  const [selected, setSelected] = useState<string | null>(
    workspaces[0]?.scan_id ?? null,
  );
  const ws = workspaces.find((w) => w.scan_id === selected);

  return (
    <>
      <h1
        style={{
          margin: "0 0 12px",
          fontSize: 22,
          color: color.textPrimary,
        }}
      >
        History
      </h1>
      <p
        style={{
          color: color.textMuted,
          fontSize: 13,
          marginBottom: 16,
        }}
      >
        Pick a workspace to see its scan history. Click any past scan to view
        its snapshot. Deep diff view + regression alerts arrive in a follow-up.
      </p>

      <div
        style={{
          display: "flex",
          gap: 12,
          marginBottom: 16,
          alignItems: "center",
        }}
      >
        <span style={{ color: color.textMuted, fontSize: 13 }}>
          Workspace:
        </span>
        <select
          value={selected ?? ""}
          onChange={(e) => setSelected(e.target.value)}
          style={{
            background: color.bgSurface,
            color: color.textPrimary,
            border: `1px solid ${color.borderDefault}`,
            borderRadius: radius.button,
            padding: "6px 10px",
            fontSize: 13,
          }}
        >
          {workspaces.length === 0 && <option value="">No workspaces yet</option>}
          {workspaces.map((w) => (
            <option key={w.scan_id} value={w.scan_id}>
              {w.workspace_path}
            </option>
          ))}
        </select>
      </div>

      {ws && (
        <section
          style={{
            background: color.bgSurface,
            border: `1px solid ${color.borderDefault}`,
            borderRadius: radius.card,
            padding: 16,
          }}
        >
          <div
            style={{
              fontSize: 13,
              color: color.textPrimary,
              fontWeight: 600,
              marginBottom: 10,
            }}
          >
            {ws.workspace_path}
          </div>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
            }}
          >
            <thead>
              <tr style={{ color: color.textMuted, textAlign: "left" }}>
                <th style={{ padding: "6px 8px" }}>Scan</th>
                <th style={{ padding: "6px 8px", textAlign: "right" }}>
                  Score
                </th>
                <th style={{ padding: "6px 8px", textAlign: "right" }}>
                  Grade
                </th>
              </tr>
            </thead>
            <tbody>
              {ws.trend_points
                .map((p, i) => {
                  const grade = gradeFromScore(p);
                  return (
                    <tr
                      key={i}
                      style={{ borderTop: `1px solid ${color.borderDefault}` }}
                    >
                      <td
                        style={{ padding: "6px 8px", color: color.textMuted }}
                      >
                        scan #{ws.trend_points.length - i}
                      </td>
                      <td
                        style={{
                          padding: "6px 8px",
                          textAlign: "right",
                          ...tabularNumeric,
                          color: color.textPrimary,
                        }}
                      >
                        {p.toFixed(1)}
                      </td>
                      <td
                        style={{
                          padding: "6px 8px",
                          textAlign: "right",
                          color: gradeColor(grade),
                          fontWeight: 700,
                        }}
                      >
                        {grade}
                      </td>
                    </tr>
                  );
                })
                .reverse()}
            </tbody>
          </table>
          <div style={{ marginTop: 12 }}>
            <Link
              to={`/workspaces/${ws.scan_id}`}
              style={{ color: color.accentPrimary, fontSize: 13 }}
            >
              Open current scan →
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
