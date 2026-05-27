// Exit-dashboard-mode button. POSTs to `/api/scans/<id>/exit` and shows
// a small confirmation. The scan KEEPS RUNNING in the background — only
// the skill's chat-side hookup is unwound. The button does not redirect
// or close the tab so the user can keep watching live updates if they
// want; the in-chat skill is what changes mode.
//
// Per spec § 5 ("dual exit channels"), the same endpoint is hit from
// the skill via a chat command — both flows produce the same
// `scan.exited` SSE event with `source: "button" | "chat"`.

import { useState } from "react";
import { Button } from "./Button";
import { DashboardApiError, exitDashboardMode } from "@/api/dashboardClient";
import { color } from "@/design/tokens";

interface Props {
  scanId: string;
  onExited?: () => void;
  // Test seam — defaults to the real fetcher.
  fetcher?: typeof fetch;
}

export function ExitDashboardButton({ scanId, onExited, fetcher }: Props) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const click = async () => {
    setBusy(true);
    setErr(null);
    try {
      await exitDashboardMode(scanId, "button", fetcher);
      setDone(true);
      onExited?.();
    } catch (e) {
      setErr(
        e instanceof DashboardApiError
          ? `Exit failed (HTTP ${e.status})`
          : e instanceof Error
            ? e.message
            : "Exit failed",
      );
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <span
        style={{
          fontSize: 12,
          color: color.textMuted,
          padding: "8px 14px",
        }}
        aria-label="dashboard-mode-exited"
      >
        Dashboard mode exited. Scan is still running in the background.
      </span>
    );
  }

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", gap: 4 }}>
      <Button
        variant="secondary"
        onClick={click}
        disabled={busy}
        aria-label="exit-dashboard-mode"
      >
        {busy ? "Exiting…" : "Exit dashboard mode"}
      </Button>
      {err && (
        <span style={{ fontSize: 11, color: color.danger }}>{err}</span>
      )}
    </div>
  );
}
