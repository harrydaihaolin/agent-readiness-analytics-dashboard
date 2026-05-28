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
      <div style={{ textAlign: "center", padding: 60 }}>
        <h1 style={{ fontSize: fontSize.xl, color: color.textPrimary }}>
          No scans yet
        </h1>
        <p style={{ color: color.textMuted, marginTop: space.sm }}>
          Start your first scan from the terminal:
        </p>
        <pre
          style={{
            display: "inline-block",
            padding: `${space.md}px ${space.lg}px`,
            background: color.bgSurfaceRaised,
            borderRadius: radius.button,
            color: color.textSecondary,
            marginTop: space.lg,
          }}
        >
          agent-readiness scan-workspace ~/some/path
        </pre>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ color: color.textPrimary, fontSize: fontSize.xl, margin: 0 }}>
        Scan history
      </h1>
      <p style={{ color: color.textMuted, marginTop: space.sm }}>
        {scans.length} scan{scans.length === 1 ? "" : "s"} on this machine.
      </p>
      <div style={{ marginTop: space["2xl"], display: "flex", flexDirection: "column", gap: space.md }}>
        {scans.map((row) => (
          <ScanRow key={row.scan_id} row={row} />
        ))}
      </div>
    </div>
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
