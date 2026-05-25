import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { KpiCard } from "@/components/KpiCard";
import { ScoreTrend, type TrendPoint } from "@/components/ScoreTrend";
import { WorkspaceScanProvider } from "@/api/WorkspaceScanProvider";
import { useWorkspaceScan } from "@/api/workspaceScanContext";
import { color, gradeColor, radius } from "@/design/tokens";
import { PILLARS, type Pillar } from "@/types";

function gradeFromScore(s: number): string {
  if (s >= 95) return "S";
  if (s >= 90) return "A";
  if (s >= 80) return "B";
  if (s >= 70) return "C";
  if (s >= 60) return "D";
  return "F";
}

interface Props {
  fetcherOverride?: typeof fetch;
}

export function RepoPage({ fetcherOverride }: Props = {}) {
  const { scanId = "", repoId = "" } = useParams<{
    scanId: string;
    repoId: string;
  }>();
  return (
    <WorkspaceScanProvider scanId={scanId} fetcher={fetcherOverride}>
      <RepoPageInner
        repoPath={decodeURIComponent(repoId)}
        scanId={scanId}
      />
    </WorkspaceScanProvider>
  );
}

function RepoPageInner({
  repoPath,
  scanId,
}: {
  repoPath: string;
  scanId: string;
}) {
  const env = useWorkspaceScan();
  const [trendView, setTrendView] = useState<"overall" | "per_pillar">(
    "overall",
  );

  if (!env)
    return <p style={{ color: color.textMuted }}>Loading…</p>;

  const child = env.children.find((c) => c.path === repoPath);

  if (!child) {
    const isQueuedOrScanning =
      env.progress.in_flight.includes(repoPath) ||
      (env.status === "in_progress" &&
        !env.stats.children_failed_paths.includes(repoPath));
    return (
      <div
        style={{
          textAlign: "center",
          padding: 60,
          color: color.textMuted,
        }}
      >
        <p>
          {isQueuedOrScanning
            ? "Not scanned yet. This repo will appear when its scan completes."
            : `No data for ${repoPath} in this scan.`}
        </p>
        <Link to={`/workspaces/${scanId}`}>← back to workspace</Link>
      </div>
    );
  }

  const grade = gradeFromScore(child.overall_score);
  const points: TrendPoint[] = [
    { scanned_at: env.started_at, overall_score: child.overall_score },
  ];

  return (
    <>
      <div style={{ fontSize: 12, color: color.textMuted, marginBottom: 4 }}>
        <Link to={`/workspaces/${scanId}`} style={{ color: color.textMuted }}>
          ← {env.repo_path}
        </Link>
      </div>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 16,
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 20,
              color: color.textPrimary,
            }}
          >
            <code>{repoPath.split("/").pop()}</code>
          </h1>
          <div
            style={{
              color: color.textMuted,
              fontSize: 12,
              marginTop: 4,
            }}
          >
            {repoPath}
          </div>
        </div>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <KpiCard
          label="Score"
          value={child.overall_score.toFixed(1)}
          accent={gradeColor(grade)}
          hint={`grade ${grade}`}
        />
        <KpiCard
          label="Pillar count"
          value={String(Object.keys(child.pillar_scores).length)}
          hint="scored pillars"
        />
      </section>

      <section
        style={{
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          padding: 14,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 8,
          }}
        >
          <div
            style={{
              fontSize: 13,
              color: color.textPrimary,
              fontWeight: 600,
            }}
          >
            Score trend
          </div>
          <div style={{ fontSize: 11, color: color.textMuted }}>
            view:{" "}
            <button
              onClick={() => setTrendView("overall")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color:
                  trendView === "overall"
                    ? color.accentPrimary
                    : color.textMuted,
              }}
            >
              overall
            </button>
            {" · "}
            <button
              onClick={() => setTrendView("per_pillar")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color:
                  trendView === "per_pillar"
                    ? color.accentPrimary
                    : color.textMuted,
              }}
            >
              per-pillar
            </button>
          </div>
        </div>
        <ScoreTrend points={points} events={[]} />
        <div style={{ marginTop: 4, fontSize: 11, color: color.textFaint }}>
          {trendView === "overall"
            ? "Showing overall score across visible scans."
            : "Per-pillar view arrives once multi-scan trend data is available."}
        </div>
      </section>

      <section
        style={{
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          padding: 14,
        }}
      >
        <div
          style={{
            fontSize: 13,
            color: color.textPrimary,
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          Pillar scores
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            {PILLARS.map((p) => {
              const v = child.pillar_scores[p as Pillar];
              if (v == null) return null;
              return (
                <tr key={p}>
                  <td
                    style={{ padding: "6px 0", color: color.textSecondary }}
                  >
                    {p.replace("_", " ")}
                  </td>
                  <td
                    style={{
                      padding: "6px 0",
                      textAlign: "right",
                      color: color.textPrimary,
                    }}
                  >
                    {v.toFixed(1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}
