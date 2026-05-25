import { useState } from "react";
import { Button } from "@/components/Button";
import { WorkspaceCard } from "@/components/WorkspaceCard";
import { ScanCommandModal } from "@/components/ScanCommandModal";
import {
  useActiveScans,
  useScanIndex,
} from "@/api/scanIndexContext";
import { color } from "@/design/tokens";

export function WorkspacesPage() {
  const idx = useScanIndex();
  const active = useActiveScans();
  const [modalOpen, setModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"overall" | "name" | "last_scan">(
    "overall",
  );

  if (!idx) {
    return (
      <p style={{ color: color.textMuted }}>Loading workspaces…</p>
    );
  }

  const activeIds = new Set(active.map((a) => a.scan_id));
  const workspaces = [...idx.workspaces].sort((x, y) => {
    if (sortBy === "name") {
      return x.workspace_path.localeCompare(y.workspace_path);
    }
    if (sortBy === "last_scan") {
      return (y.completed_at ?? "").localeCompare(x.completed_at ?? "");
    }
    return (y.overall_score ?? -1) - (x.overall_score ?? -1);
  });

  if (workspaces.length === 0) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: 60,
          color: color.textMuted,
        }}
      >
        <p>No workspaces yet.</p>
        <p style={{ fontSize: 13, marginTop: 8 }}>
          Run{" "}
          <code>agent-readiness scan-and-view ~/some/path</code> in a
          terminal to get started.
        </p>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          + Scan workspace
        </Button>
        {modalOpen && <ScanCommandModal onClose={() => setModalOpen(false)} />}
      </div>
    );
  }

  return (
    <>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 14,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22, color: color.textPrimary }}>
          All workspaces ({workspaces.length})
        </h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ color: color.textMuted, fontSize: 12 }}>Sort:</span>
          {(["overall", "name", "last_scan"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setSortBy(k)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: sortBy === k ? color.accentPrimary : color.textMuted,
                fontSize: 12,
              }}
            >
              {k.replace("_", " ")}
            </button>
          ))}
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            + Scan workspace
          </Button>
        </div>
      </header>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          gap: 12,
        }}
      >
        {workspaces.map((ws) => {
          const activeMatch = active.find((a) => a.scan_id === ws.scan_id);
          return (
            <WorkspaceCard
              key={ws.scan_id}
              ws={ws}
              isActive={activeIds.has(ws.scan_id)}
              activeProgress={activeMatch?.progress}
            />
          );
        })}
      </div>
      {modalOpen && <ScanCommandModal onClose={() => setModalOpen(false)} />}
    </>
  );
}
