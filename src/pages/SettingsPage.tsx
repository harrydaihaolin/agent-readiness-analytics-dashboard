import { color } from "@/design/tokens";

export function SettingsPage() {
  return (
    <>
      <h1
        style={{
          margin: "0 0 12px",
          fontSize: 22,
          color: color.textPrimary,
        }}
      >
        Settings
      </h1>
      <p style={{ color: color.textMuted, fontSize: 13 }}>
        Configuration UI coming in a follow-up. For now, scan timeout and
        retention are configured via environment variables
        (<code>AGENT_READINESS_SCAN_TIMEOUT_S</code>,
        <code>AGENT_READINESS_SCAN_RETENTION</code>) and the editor URL
        handler uses a sensible default per OS (vscode://, cursor://).
      </p>
    </>
  );
}
