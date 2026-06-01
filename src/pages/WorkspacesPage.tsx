import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { fetchScans } from "@/api/onboardingClient";
import { Button } from "@/components/Button";
import type { ScanIndexRow } from "@/types/onboarding";
import { color, fontSize, radius, space } from "@/design/tokens";

interface Props {
  fetcherOverride?: typeof fetch;
}

export function WorkspacesPage({ fetcherOverride }: Props = {}) {
  const [scans, setScans] = useState<ScanIndexRow[] | null>(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const idx = await fetchScans(fetcherOverride);
        if (!cancelled) setScans(idx.scans);
      } catch {
        if (!cancelled) setErrored(true);
      }
    })();
    return () => { cancelled = true; };
  }, [fetcherOverride]);

  if (errored) {
    return <p style={{ color: color.danger }}>Could not load scans.</p>;
  }
  if (scans === null) {
    return <p style={{ color: color.textMuted }}>Loading scans…</p>;
  }

  if (scans.length === 0) {
    return (
      <div style={{ padding: `${space["2xl"]}px 0` }}>
        <StartNewScanKickoff />
        <p style={{ textAlign: "center", color: color.textMuted, marginTop: space["3xl"] }}>
          No scans on this machine yet.
        </p>
      </div>
    );
  }

  return (
    <div>
      <StartNewScanKickoff />
      <h1 style={{ color: color.textPrimary, fontSize: fontSize.xl, margin: `${space["3xl"]}px 0 0 0` }}>
        Scan history
      </h1>
      <ScanHistory scans={scans} />
    </div>
  );
}

function ScanHistory({ scans }: { scans: ScanIndexRow[] }) {
  const [workspace, setWorkspace] = useState<string>("");
  const [since, setSince] = useState<string>("");

  // Distinct workspaces for the filter dropdown, preserving the
  // newest-first order the server already returned.
  const workspaces: string[] = [];
  for (const s of scans) {
    if (!workspaces.includes(s.workspace_path)) workspaces.push(s.workspace_path);
  }

  const sinceMs = since ? new Date(since).getTime() : null;
  const filtered = scans.filter((s) => {
    if (workspace && s.workspace_path !== workspace) return false;
    if (sinceMs !== null && new Date(s.created_at).getTime() < sinceMs) return false;
    return true;
  });

  return (
    <>
      <div
        style={{
          marginTop: space.lg,
          display: "flex",
          gap: space.md,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <label style={{ color: color.textMuted, fontSize: fontSize.sm }}>
          Filter by workspace{" "}
          <select
            aria-label="Filter by workspace"
            value={workspace}
            onChange={(e) => setWorkspace(e.target.value)}
            style={selectStyle}
          >
            <option value="">All workspaces</option>
            {workspaces.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </label>
        <label style={{ color: color.textMuted, fontSize: fontSize.sm }}>
          Scans since{" "}
          <input
            aria-label="Scans since date"
            type="date"
            value={since}
            onChange={(e) => setSince(e.target.value)}
            style={selectStyle}
          />
        </label>
      </div>
      <p style={{ color: color.textMuted, marginTop: space.sm }}>
        {filtered.length} of {scans.length} scan{scans.length === 1 ? "" : "s"} on this machine.
      </p>
      <div style={{ marginTop: space["2xl"], display: "flex", flexDirection: "column", gap: space.md }}>
        {filtered.map((row) => (
          <ScanRow key={row.scan_id} row={row} />
        ))}
      </div>
    </>
  );
}

const selectStyle = {
  background: color.bgSurface,
  color: color.textPrimary,
  border: `1px solid ${color.borderDefault}`,
  borderRadius: radius.button,
  padding: "6px 10px",
  fontSize: fontSize.sm,
} as const;

function StartNewScanKickoff() {
  return (
    <section
      style={{
        padding: space["2xl"],
        background: color.bgSurfaceRaised,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
      }}
    >
      <h2 style={{ margin: 0, fontSize: fontSize.lg, color: color.textPrimary }}>
        Start a new scan
      </h2>
      <p style={{ color: color.textMuted, fontSize: fontSize.sm, marginTop: space.sm }}>
        The dashboard cannot start scans itself. Run a command in your terminal, or ask your
        assistant to invoke the agent-readiness MCP tool.
      </p>
      <pre
        style={{
          marginTop: space.lg,
          padding: `${space.md}px ${space.lg}px`,
          background: color.bgSurface,
          borderRadius: radius.button,
          color: color.textSecondary,
          fontSize: fontSize.sm,
          overflowX: "auto",
        }}
      >
        {`agent-readiness inspect <path>\nagent-readiness scan-workspace <path>`}
      </pre>
    </section>
  );
}

function ScanRow({ row }: { row: ScanIndexRow }) {
  const href =
    row.status === "onboarding" ? `/onboarding/${row.scan_id}` : `/live/${row.scan_id}`;
  return (
    <Link
      to={href}
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto auto auto",
        gap: space.lg,
        alignItems: "center",
        padding: space.lg,
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
        color: color.textPrimary,
        textDecoration: "none",
      }}
    >
      <div>
        <div style={{ fontWeight: 600 }}>{row.scan_id}</div>
        <div style={{ color: color.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
          {row.workspace_path}
        </div>
        <div style={{ color: color.textMuted, fontSize: fontSize.xs, marginTop: 2 }}>
          {row.type} · {row.repos_selected}/{row.repos_total} repos
        </div>
      </div>
      <StatusPill status={row.status} />
      <div style={{ color: color.textMuted, fontSize: fontSize.xs }}>
        {new Date(row.created_at).toLocaleString()}
      </div>
      <Button variant="ghost">Open →</Button>
    </Link>
  );
}

function StatusPill({ status }: { status: ScanIndexRow["status"] }) {
  const bg =
    status === "completed" ? color.success :
    status === "running" ? color.accentPrimary :
    status === "failed" ? color.danger :
    color.textMuted;
  return (
    <span
      style={{
        padding: "2px 10px",
        borderRadius: radius.pill,
        background: bg,
        color: color.bgCanvas,
        fontSize: fontSize.xs,
        fontWeight: 600,
        textTransform: "uppercase",
      }}
    >
      {status}
    </span>
  );
}
