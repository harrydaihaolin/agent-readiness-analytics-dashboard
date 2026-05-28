import { Link, NavLink, Route, Routes } from "react-router-dom";
import { ActiveScansStrip } from "@/components/ActiveScansStrip";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";
import { HistoryPage } from "@/pages/HistoryPage";
import { LivePage } from "@/pages/LivePage";
import { OnboardingPage } from "@/pages/OnboardingPage";
import { RepoPage } from "@/pages/Repo";
import { SettingsPage } from "@/pages/SettingsPage";
import { WorkspacePage } from "@/pages/WorkspacePage";
import { WorkspacesPage } from "@/pages/WorkspacesPage";
import { useActiveScans } from "@/api/scanIndexContext";
import { color } from "@/design/tokens";

const navStyle = ({ isActive }: { isActive: boolean }) => ({
  color: isActive ? color.accentPrimary : color.textSecondary,
  textDecoration: "none",
  fontSize: 14,
  paddingBottom: 2,
  borderBottom: isActive
    ? `2px solid ${color.accentPrimary}`
    : "2px solid transparent",
});

export function App() {
  const active = useActiveScans();
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          height: 56,
          borderBottom: `1px solid ${color.borderDefault}`,
          background: "rgba(11,13,16,0.8)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <div
          style={{
            maxWidth: 1152,
            margin: "0 auto",
            padding: "0 24px",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
            <Link to="/" style={{ textDecoration: "none" }}>
              <BrandMark />
            </Link>
            <nav style={{ display: "flex", gap: 24 }}>
              <NavLink to="/" end style={navStyle}>
                Workspaces
              </NavLink>
              <NavLink to="/history" style={navStyle}>
                History
              </NavLink>
              <NavLink to="/settings" style={navStyle}>
                Settings
              </NavLink>
            </nav>
          </div>
          <div style={{ fontSize: 13, color: color.textMuted }}>
            {active.length > 0
              ? `${active.length} active scan${active.length === 1 ? "" : "s"}`
              : "Local dashboard"}
          </div>
        </div>
      </header>
      <ActiveScansStrip scans={active} />
      <main
        style={{
          maxWidth: 1152,
          width: "100%",
          margin: "0 auto",
          padding: "32px 24px",
          flex: 1,
        }}
      >
        <Routes>
          <Route path="/" element={<WorkspacesPage />} />
          <Route path="/workspaces/:scanId" element={<WorkspacePage />} />
          <Route
            path="/workspaces/:scanId/repos/:repoId"
            element={<RepoPage />}
          />
          {/* Bundle D — live dashboard mode (SSE + interactive prompts). */}
          <Route path="/onboarding/:scanId" element={<OnboardingPage />} />
          <Route path="/live/:scanId" element={<LivePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
      <div
        style={{
          maxWidth: 1152,
          width: "100%",
          margin: "0 auto",
          padding: "0 24px",
        }}
      >
        <SiteFooter />
      </div>
    </div>
  );
}
