import { useState } from "react";
import { Link } from "react-router-dom";
import { postIntent } from "@/api/onboardingClient";
import { Button } from "@/components/Button";
import { color } from "@/design/tokens";
import type { ActiveScanSummary } from "@/types";

export function ActiveScansStrip({
  scans,
  fetcher,
}: {
  scans: ActiveScanSummary[];
  fetcher?: typeof fetch;
}) {
  if (scans.length === 0) return null;
  return (
    <div
      style={{
        padding: "12px 24px",
        background:
          "linear-gradient(180deg, rgba(124,58,237,0.08), transparent)",
        borderBottom: `1px solid ${color.borderDefault}`,
      }}
    >
      <div
        style={{
          maxWidth: 1152,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: color.accentPrimary,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            fontWeight: 600,
          }}
        >
          Active scans ({scans.length})
        </div>
      </div>
      <div
        style={{
          maxWidth: 1152,
          margin: "0 auto",
          display: "grid",
          gap: 8,
        }}
      >
        {scans.map((s) => {
          const pct =
            s.progress.total > 0
              ? (s.progress.completed / s.progress.total) * 100
              : 0;
          const inFlight =
            s.progress.in_flight[0]?.split("/").pop() ?? "preparing…";
          return (
            <div
              key={s.scan_id}
              data-testid={`active-scan-${s.scan_id}`}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <Link
                to={`/workspaces/${s.scan_id}`}
                style={{ textDecoration: "none", flex: 1 }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 3fr 80px 60px",
                    gap: 12,
                    alignItems: "center",
                    background: color.bgSurface,
                    border: `1px solid ${color.borderDefault}`,
                    borderRadius: 6,
                    padding: "10px 14px",
                  }}
                >
                <div>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 13,
                      color: color.textPrimary,
                    }}
                  >
                    {s.workspace_path}
                  </div>
                  <div
                    style={{
                      color: color.textMuted,
                      fontSize: 11,
                    }}
                  >
                    {s.progress.completed} of {s.progress.total} · scanning{" "}
                    {inFlight}
                  </div>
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
                <div
                  style={{
                    fontSize: 12,
                    color: color.textMuted,
                    textAlign: "right",
                  }}
                >
                  {s.progress.eta_minutes &&
                  s.progress.eta_confidence === "high"
                    ? `~${s.progress.eta_minutes} min`
                    : ""}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: color.accentPrimary,
                    textAlign: "right",
                  }}
                >
                  Open →
                </div>
                </div>
              </Link>
              <StopScanButton scanId={s.scan_id} fetcher={fetcher} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StopScanButton({
  scanId,
  fetcher,
}: {
  scanId: string;
  fetcher?: typeof fetch;
}) {
  const [requested, setRequested] = useState(false);

  const stop = async () => {
    try {
      await postIntent({ action: "stop", scan_id: scanId }, fetcher);
      setRequested(true);
    } catch {
      // non-fatal; the scan keeps running and the user can retry
    }
  };

  if (requested) {
    return (
      <span style={{ color: color.textMuted, fontSize: 12 }}>Stopping…</span>
    );
  }
  return (
    <Button variant="ghost" onClick={stop}>
      Stop
    </Button>
  );
}
