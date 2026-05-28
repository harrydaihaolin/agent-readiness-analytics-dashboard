// Dashboard-mode live page (Bundle D). Mounted at `/live/:scanId`.
//
// Wires the SSE provider together with the PromptsQueue, repo grid,
// score header, and ExitDashboardButton. The page is intentionally
// thin — most of the smarts live in the provider's reducer (which
// mirrors the engine's snapshot fold byte-for-byte).
//
// Composition map → spec § 11 sections:
//   header / score              → § 11.1 "live score + workspace path"
//   PromptsQueue                → § 11.2 "pending prompts surface"
//   repo grid                   → § 11.3 "per-repo state grid"
//   recent findings (sidebar)   → § 11.4 "live findings feed"
//   log tail (sidebar)          → § 11.5 "log tail"
//   ExitDashboardButton (top)   → § 5  "dual exit channels"

import { useParams } from "react-router-dom";
import { ExitDashboardButton } from "@/components/ExitDashboardButton";
import { PromptsQueue } from "@/components/PromptsQueue";
import { CompletionScoreboard } from "@/components/live/CompletionScoreboard";
import { LiveRepoCard } from "@/components/live/LiveRepoCard";
import { ReconfigureButton } from "@/components/live/ReconfigureButton";
import { WorkspaceScanSSEProvider } from "@/api/WorkspaceScanSSEProvider";
import { useLiveWorkspaceScan } from "@/api/workspaceScanSSEContext";
import { color, radius, space } from "@/design/tokens";

interface PageProps {
  // Test seam — defaults to the real EventSource + fetch.
  // (mirrors the WorkspacePage's `fetcherOverride` pattern).
  // The Provider takes both directly, so wire them through here.
  fetcherOverride?: typeof fetch;
}

export function LivePage({ fetcherOverride }: PageProps = {}) {
  const { scanId = "" } = useParams<{ scanId: string }>();
  return (
    <WorkspaceScanSSEProvider scanId={scanId} fetcher={fetcherOverride}>
      <LivePageInner scanId={scanId} fetcher={fetcherOverride} />
    </WorkspaceScanSSEProvider>
  );
}

function LivePageInner({
  scanId,
  fetcher,
}: {
  scanId: string;
  fetcher?: typeof fetch;
}) {
  const live = useLiveWorkspaceScan();
  const snap = live.snapshot;

  if (live.errored) {
    return (
      <p style={{ color: color.danger }}>
        Live dashboard unavailable: {live.errorMessage ?? "unknown error"}
      </p>
    );
  }
  if (!snap) {
    return <p style={{ color: color.textMuted }}>Connecting to live scan…</p>;
  }

  return (
    <>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 16,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 20, color: color.textPrimary }}>
            {snap.workspace_path}
          </h1>
          <div style={{ color: color.textMuted, fontSize: 12, marginTop: 4 }}>
            {snap.children.length} repos · status <code>{snap.status}</code>
            {snap.overall_score != null &&
              ` · overall ${snap.overall_score.toFixed(1)}`}
          </div>
        </div>
        <div style={{ display: "flex", gap: space.sm, alignItems: "center" }}>
          <ReconfigureButton scanId={scanId} fetcher={fetcher} />
          <ExitDashboardButton scanId={scanId} fetcher={fetcher} />
        </div>
      </header>

      <PromptsQueue
        scanId={scanId}
        prompts={live.pendingPrompts}
        fetcher={fetcher}
      />

      {snap.status === "completed" && snap.overall_score != null && (
        <CompletionScoreboard
          overallScore={snap.overall_score}
          pillarScores={Object.fromEntries(
            Object.entries(snap.pillar_scores ?? {}).filter(
              (entry): entry is [string, number] => typeof entry[1] === "number",
            ),
          )}
          repoCount={snap.children.length}
        />
      )}

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 280px",
          gap: 16,
          marginTop: 16,
        }}
      >
        <RepoGrid />
        <Sidebar />
      </section>
    </>
  );
}

function RepoGrid() {
  const { snapshot, repoProgress } = useLiveWorkspaceScan();
  if (!snapshot) return null;
  const children = snapshot.children;
  return (
    <div
      role="grid"
      aria-label="repo-grid"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
        gap: space.lg,
      }}
    >
      {children.map((c) => {
        const state = snapshot.repo_states[c.id] ?? "queued";
        const score = snapshot.repo_scores[c.id] ?? null;
        const progress = repoProgress[c.id] ?? 0;
        return (
          <LiveRepoCard
            key={c.id}
            repo={{ id: c.id, name: c.name, path: c.path }}
            state={state}
            progressPct={progress}
            score={score}
          />
        );
      })}
    </div>
  );
}

function Sidebar() {
  const live = useLiveWorkspaceScan();
  return (
    <aside style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <PillarSidebar />
      <FindingsFeed />
      <LogTail count={live.recentLogs.length} />
    </aside>
  );
}

function PillarSidebar() {
  const { snapshot } = useLiveWorkspaceScan();
  if (!snapshot) return null;
  const entries = Object.entries(snapshot.pillar_scores ?? {});
  if (entries.length === 0) {
    return (
      <section
        aria-label="pillar-sidebar"
        style={{
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          padding: 10,
          fontSize: 12,
          color: color.textMuted,
        }}
      >
        Awaiting first pillar scores…
      </section>
    );
  }
  return (
    <section
      aria-label="pillar-sidebar"
      style={{
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
        padding: 10,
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
        Pillars
      </div>
      {entries.map(([k, v]) => (
        <div
          key={k}
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            color: color.textPrimary,
            padding: "2px 0",
          }}
        >
          <span>{k.replace("_", " ")}</span>
          <span style={{ color: color.textMuted }}>
            {(v as number).toFixed(1)}
          </span>
        </div>
      ))}
    </section>
  );
}

function FindingsFeed() {
  const { recentFindings } = useLiveWorkspaceScan();
  if (recentFindings.length === 0) {
    return (
      <section
        aria-label="findings-feed"
        style={{
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          padding: 10,
          fontSize: 12,
          color: color.textMuted,
        }}
      >
        No findings yet.
      </section>
    );
  }
  return (
    <section
      aria-label="findings-feed"
      style={{
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
        padding: 10,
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
        Recent findings ({recentFindings.length})
      </div>
      {recentFindings.slice(0, 8).map((ev) => (
        <div
          key={ev.seq}
          style={{
            fontSize: 12,
            color: color.textPrimary,
            paddingBottom: 4,
            borderBottom: `1px solid ${color.borderDefault}`,
          }}
        >
          <span
            style={{
              color:
                ev.finding.severity === "error"
                  ? color.danger
                  : ev.finding.severity === "warn"
                    ? color.warn
                    : color.info,
              fontWeight: 600,
              marginRight: 4,
              textTransform: "uppercase",
              fontSize: 10,
            }}
          >
            {ev.finding.severity}
          </span>
          {ev.finding.message}
        </div>
      ))}
    </section>
  );
}

function LogTail({ count }: { count: number }) {
  // The full log tail (with text content) lives in a collapsed panel
  // in the spec mockup; keep the live count here so the sidebar stays
  // glanceable. Expand panel is out-of-scope for D-4 v1.
  return (
    <section
      aria-label="log-tail"
      style={{
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
        padding: 10,
        fontSize: 12,
        color: color.textMuted,
      }}
    >
      Log lines: <strong>{count}</strong>
    </section>
  );
}
