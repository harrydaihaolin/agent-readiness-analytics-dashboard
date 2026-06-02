import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { fetchScans, postIntent } from "@/api/onboardingClient";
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
        <StartNewScan fetcher={fetcherOverride} />
        <p style={{ textAlign: "center", color: color.textMuted, marginTop: space["3xl"] }}>
          No scans on this machine yet.
        </p>
      </div>
    );
  }

  return (
    <div>
      <StartNewScan fetcher={fetcherOverride} />
      <h1 style={{ color: color.textPrimary, fontSize: fontSize.xl, margin: `${space["3xl"]}px 0 0 0` }}>
        Scan history
      </h1>
      <ScanHistory scans={scans} fetcher={fetcherOverride} />
    </div>
  );
}

function ScanHistory({ scans, fetcher }: { scans: ScanIndexRow[]; fetcher?: typeof fetch }) {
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
          <ScanRow key={row.scan_id} row={row} fetcher={fetcher} />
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

function StartNewScan({ fetcher }: { fetcher?: typeof fetch }) {
  const [path, setPath] = useState("");
  const [queued, setQueued] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    const trimmed = path.trim();
    if (!trimmed) return;
    setError(null);
    try {
      await postIntent({ action: "start", path: trimmed }, fetcher);
      setQueued(true);
      setPath("");
    } catch {
      setError("Could not queue the scan.");
    }
  };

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
        Enter a repo or workspace path. The scan is queued for your assistant —
        run <code>/agent-readiness watch</code> so it picks the request up.
      </p>
      <div style={{ marginTop: space.lg, display: "flex", gap: space.md }}>
        <input
          aria-label="New scan path"
          type="text"
          value={path}
          placeholder="/path/to/repo-or-workspace"
          onChange={(e) => { setPath(e.target.value); setQueued(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") start(); }}
          style={{
            flex: 1,
            background: color.bgSurface,
            color: color.textPrimary,
            border: `1px solid ${color.borderDefault}`,
            borderRadius: radius.button,
            padding: `${space.md}px ${space.lg}px`,
            fontSize: fontSize.sm,
          }}
        />
        <Button onClick={start}>Start</Button>
      </div>
      {queued && (
        <p style={{ color: color.success, fontSize: fontSize.sm, marginTop: space.md }}>
          Queued. Your assistant will pick it up in watch mode.
        </p>
      )}
      {error && (
        <p style={{ color: color.danger, fontSize: fontSize.sm, marginTop: space.md }}>
          {error}
        </p>
      )}
    </section>
  );
}

function ScanRow({ row, fetcher }: { row: ScanIndexRow; fetcher?: typeof fetch }) {
  const href =
    row.status === "onboarding" ? `/onboarding/${row.scan_id}` : `/live/${row.scan_id}`;
  const [queued, setQueued] = useState(false);

  const rescan = async () => {
    try {
      await postIntent({ action: "start", path: row.workspace_path }, fetcher);
      setQueued(true);
    } catch {
      // surfaced via the (re)scan never confirming; non-fatal here
    }
  };

  return (
    <div
      data-testid={`scan-row-${row.scan_id}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: space.lg,
        padding: space.lg,
        background: color.bgSurface,
        border: `1px solid ${color.borderDefault}`,
        borderRadius: radius.card,
      }}
    >
      <Link
        to={href}
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr auto auto",
          gap: space.lg,
          alignItems: "center",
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
      </Link>
      <div style={{ display: "flex", gap: space.sm, alignItems: "center" }}>
        {queued ? (
          <span style={{ color: color.success, fontSize: fontSize.xs }}>Queued</span>
        ) : (
          <Button variant="ghost" onClick={rescan}>Re-scan</Button>
        )}
        <Link to={href} style={{ textDecoration: "none" }}>
          <Button variant="ghost">Open →</Button>
        </Link>
      </div>
    </div>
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
