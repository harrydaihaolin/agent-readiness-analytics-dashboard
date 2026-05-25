import { Link, useParams } from "react-router-dom";
import { KpiCard } from "@/components/KpiCard";
import { PillarRadar } from "@/components/PillarRadar";
import { RepoRow, type RepoRowState } from "@/components/RepoRow";
import { WorkspaceScanProvider } from "@/api/WorkspaceScanProvider";
import { useWorkspaceScan } from "@/api/workspaceScanContext";
import { color, gradeColor, radius } from "@/design/tokens";
import {
  PILLARS,
  type Pillar,
  type ScanEnvelope,
  type ScanProgress,
} from "@/types";

function gradeFromScore(s: number | null | undefined): string {
  if (s == null) return "—";
  if (s >= 95) return "S";
  if (s >= 90) return "A";
  if (s >= 80) return "B";
  if (s >= 70) return "C";
  if (s >= 60) return "D";
  return "F";
}

function buildRows(env: ScanEnvelope): RepoRowState[] {
  const rows: RepoRowState[] = [];
  for (const c of env.children) {
    rows.push({
      kind: "completed",
      path: c.path,
      overall_score: c.overall_score,
    });
  }
  for (const p of env.progress.in_flight) {
    rows.push({ kind: "scanning", path: p });
  }
  for (const fp of env.stats.children_failed_paths) {
    rows.push({ kind: "failed", path: fp });
  }
  const queuedCount = env.progress.total - rows.length;
  for (let i = 0; i < Math.max(0, queuedCount); i++) {
    rows.push({ kind: "queued" });
  }
  return rows;
}

function weakestPillar(
  scores: ScanEnvelope["pillar_scores"],
): Pillar | null {
  let weakest: Pillar | null = null;
  let lowest = Infinity;
  for (const p of PILLARS) {
    const v = scores[p];
    if (typeof v === "number" && v < lowest) {
      lowest = v;
      weakest = p;
    }
  }
  return weakest;
}

function ScanningBanner({ progress }: { progress: ScanProgress }) {
  const pct =
    progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;
  const inFlight = progress.in_flight[0]?.split("/").pop() ?? "preparing…";
  return (
    <div
      style={{
        background: "rgba(124,58,237,0.12)",
        border: "1px solid rgba(167,139,250,0.4)",
        borderRadius: 6,
        padding: 12,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          fontSize: 13,
          color: color.accentPrimary,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          fontWeight: 600,
        }}
      >
        Scanning…
      </div>
      <div
        style={{
          fontWeight: 600,
          margin: "4px 0",
          color: color.textPrimary,
        }}
      >
        {progress.completed} of {progress.total} repos · scanning{" "}
        <code>{inFlight}</code>
        {progress.eta_minutes &&
          progress.eta_confidence === "high" &&
          ` · ~${progress.eta_minutes} min (estimate, may vary)`}
      </div>
      <div
        style={{
          height: 6,
          background: color.borderDefault,
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: color.accentPrimary,
          }}
        />
      </div>
    </div>
  );
}

function FailedBanner({ env }: { env: ScanEnvelope }) {
  const cmd = `agent-readiness scan-and-view ${env.repo_path}`;
  const reason = env.stats.failure_reason ?? env.status;
  return (
    <div
      style={{
        background: "rgba(248,81,73,0.1)",
        border: `1px solid ${color.danger}`,
        borderRadius: 6,
        padding: 12,
        marginBottom: 16,
      }}
    >
      <div
        style={{ color: color.danger, fontWeight: 600, marginBottom: 4 }}
      >
        Scan failed
      </div>
      <div
        style={{
          color: color.textPrimary,
          fontSize: 13,
          marginBottom: 8,
        }}
      >
        Reason: <code>{reason}</code>
      </div>
      <div
        style={{ fontSize: 12, color: color.textMuted, marginBottom: 4 }}
      >
        Re-run with the following command:
      </div>
      <pre
        style={{
          background: color.bgCanvas,
          padding: 8,
          borderRadius: 4,
          fontSize: 12,
          color: color.textPrimary,
          margin: 0,
          overflowX: "auto",
        }}
      >
        {cmd}
      </pre>
    </div>
  );
}

interface Props {
  fetcherOverride?: typeof fetch;
}

export function WorkspacePage({ fetcherOverride }: Props = {}) {
  const { scanId = "" } = useParams<{ scanId: string }>();
  return (
    <WorkspaceScanProvider scanId={scanId} fetcher={fetcherOverride}>
      <WorkspacePageInner scanId={scanId} />
    </WorkspaceScanProvider>
  );
}

function WorkspacePageInner({ scanId }: { scanId: string }) {
  const env = useWorkspaceScan();
  if (!env)
    return (
      <p style={{ color: color.textMuted }}>Loading workspace…</p>
    );

  const weakest = weakestPillar(env.pillar_scores);
  const grade = gradeFromScore(env.overall_score);
  const rows = buildRows(env);

  return (
    <>
      <div style={{ fontSize: 12, color: color.textMuted, marginBottom: 4 }}>
        <Link to="/" style={{ color: color.textMuted }}>
          ← Workspaces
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
            {env.repo_path}
          </h1>
          <div
            style={{
              color: color.textMuted,
              fontSize: 12,
              marginTop: 4,
            }}
          >
            {env.progress.total} repos · status <code>{env.status}</code>
            {env.completed_at &&
              ` · ${new Date(env.completed_at).toLocaleString()}`}
          </div>
        </div>
      </header>

      {env.status === "in_progress" && (
        <ScanningBanner progress={env.progress} />
      )}
      {(env.status === "failed" || env.status === "cancelled") && (
        <FailedBanner env={env} />
      )}

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <KpiCard
          label="Overall"
          value={env.overall_score?.toFixed(1) ?? "—"}
          accent={
            env.overall_score !== null ? gradeColor(grade) : undefined
          }
          hint={
            env.overall_score !== null ? `grade ${grade}` : undefined
          }
        />
        <KpiCard
          label="Weakest pillar"
          value={weakest ? weakest.replace("_", " ") : "—"}
          hint={
            weakest
              ? `${(env.pillar_scores[weakest] ?? 0).toFixed(1)} / 100`
              : undefined
          }
        />
        <KpiCard
          label="Failed children"
          value={String(env.stats.children_failed_paths.length)}
          hint={`of ${env.progress.total} attempted`}
        />
        <KpiCard
          label="Findings"
          value={String(env.coordination_findings.length)}
          hint="workspace-level only"
        />
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div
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
            Pillar mix
          </div>
          {Object.keys(env.pillar_scores).length > 0 ? (
            <PillarRadar
              pillars={env.pillar_scores as Record<string, number>}
              weakest={weakest ?? "feedback"}
            />
          ) : (
            <p style={{ color: color.textMuted, fontSize: 13 }}>
              Awaiting first scores…
            </p>
          )}
        </div>
        <div
          style={{
            background: color.bgSurface,
            border: `1px solid ${color.borderDefault}`,
            borderRadius: radius.card,
            padding: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: color.accentPrimary,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: 6,
            }}
          >
            Top action
          </div>
          {env.top_action ? (
            <>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: color.textPrimary,
                }}
              >
                {env.top_action.message}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: color.textMuted,
                  marginTop: 6,
                }}
              >
                {env.top_action.scope === "workspace"
                  ? "Workspace-level"
                  : "From child"}
                : {env.top_action.check_id}
              </div>
            </>
          ) : (
            <p
              style={{
                color: color.textMuted,
                fontSize: 13,
                margin: 0,
              }}
            >
              No action recommended.
            </p>
          )}
        </div>
      </section>

      {env.coordination_findings.length > 0 && (
        <section
          style={{
            marginBottom: 16,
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
            Coordination findings ({env.coordination_findings.length})
          </div>
          {env.coordination_findings.map((f, i) => (
            <div
              key={i}
              style={{
                display: "grid",
                gridTemplateColumns: "60px 1fr",
                gap: 10,
                padding: "6px 0",
                borderTop: `1px solid ${color.borderDefault}`,
                fontSize: 12,
              }}
            >
              <span
                style={{
                  color:
                    f.severity === "error"
                      ? color.danger
                      : f.severity === "warn"
                        ? color.warn
                        : color.info,
                  fontWeight: 600,
                  textTransform: "uppercase",
                }}
              >
                {f.severity}
              </span>
              <span style={{ color: color.textPrimary }}>{f.message}</span>
            </div>
          ))}
        </section>
      )}

      <section
        style={{
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: 14,
            fontSize: 13,
            color: color.textPrimary,
            fontWeight: 600,
          }}
        >
          Repos ({rows.length})
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 80px 80px 100px",
            padding: "6px 14px",
            borderTop: `1px solid ${color.borderDefault}`,
            fontSize: 10,
            color: color.textFaint,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          <span>Repo</span>
          <span style={{ textAlign: "right" }}>Score</span>
          <span style={{ textAlign: "right" }}>Grade</span>
          <span>State</span>
        </div>
        {rows.map((row, i) => (
          <RepoRow key={i} scanId={scanId} row={row} />
        ))}
      </section>
    </>
  );
}
