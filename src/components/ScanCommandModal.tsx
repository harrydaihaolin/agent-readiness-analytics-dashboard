import { useState } from "react";
import { Button } from "./Button";
import { color, radius } from "@/design/tokens";

export function ScanCommandModal({ onClose }: { onClose: () => void }) {
  const [path, setPath] = useState("");
  const cmd = path.trim()
    ? `agent-readiness scan-and-view ${path.trim()}`
    : "agent-readiness scan-and-view <workspace-path>";

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: color.bgSurface,
          border: `1px solid ${color.borderDefault}`,
          borderRadius: radius.card,
          padding: 24,
          maxWidth: 560,
          width: "90%",
        }}
      >
        <h2 style={{ margin: "0 0 12px", fontSize: 18, color: color.textPrimary }}>
          Scan a workspace
        </h2>
        <p style={{ color: color.textMuted, fontSize: 13, margin: "0 0 16px" }}>
          The dashboard is read-only. Copy the command below and run it in
          your terminal to start a scan. The new scan will appear here
          automatically as soon as the local server is up.
        </p>
        <label style={{ display: "block", marginBottom: 16 }}>
          <span
            style={{
              color: color.textSecondary,
              fontSize: 12,
              display: "block",
              marginBottom: 4,
            }}
          >
            Workspace path
          </span>
          <input
            aria-label="workspace path"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="/Users/you/Documents/projects"
            autoFocus
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: color.bgCanvas,
              color: color.textPrimary,
              border: `1px solid ${color.borderDefault}`,
              borderRadius: radius.button,
              padding: "8px 10px",
              fontSize: 13,
            }}
          />
        </label>
        <pre
          style={{
            background: color.bgCanvas,
            padding: 12,
            borderRadius: radius.button,
            fontSize: 12,
            color: color.textPrimary,
            margin: 0,
            overflowX: "auto",
          }}
        >
          {cmd}
        </pre>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            marginTop: 16,
          }}
        >
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              navigator.clipboard?.writeText(cmd);
            }}
          >
            Copy command
          </Button>
        </div>
      </div>
    </div>
  );
}
