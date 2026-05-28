import type { RepoCandidate } from "@/types/onboarding";
import { color, fontSize, radius, space } from "@/design/tokens";

interface Props {
  repo: RepoCandidate;
  selected: boolean;
  onToggle: (path: string) => void;
}

export function MiniRepoCard({ repo, selected, onToggle }: Props) {
  return (
    <div
      data-testid="mini-repo-card"
      onClick={() => onToggle(repo.path)}
      style={{
        padding: space.lg,
        background: color.bgSurface,
        border: `1px solid ${selected ? color.accentPrimary : color.borderDefault}`,
        borderRadius: radius.card,
        cursor: "pointer",
        opacity: selected ? 1 : 0.65,
        transition: "border-color 100ms, opacity 100ms",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ color: color.textPrimary, fontSize: fontSize.md, fontWeight: 600 }}>
            {repo.name}
          </div>
          <div style={{ color: color.textMuted, fontSize: fontSize.xs, marginTop: 2 }}>
            {repo.language_guess ?? "Unknown lang"}
            {" · "}
            {formatSize(repo.size_kb)}
            {repo.last_commit && ` · ${repo.last_commit}`}
          </div>
        </div>
        <div
          role="checkbox"
          aria-checked={selected ? "true" : "false"}
          style={{
            width: 18, height: 18,
            border: `1.5px solid ${selected ? color.accentPrimary : color.textFaint}`,
            borderRadius: 4,
            background: selected ? color.accentPrimary : "transparent",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: color.bgCanvas, fontSize: 12, fontWeight: 700,
          }}
        >
          {selected ? "✓" : ""}
        </div>
      </div>
      <div style={{ marginTop: space.sm, display: "flex", flexWrap: "wrap", gap: space.xs }}>
        {repo.has_agents_md && <Badge>AGENTS.md</Badge>}
        {repo.has_readme && <Badge>README</Badge>}
        {repo.has_pyproject && <Badge>pyproject</Badge>}
        {repo.has_package_json && <Badge>package.json</Badge>}
      </div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontSize: 10,
        padding: "2px 6px",
        background: color.bgSurfaceRaised,
        color: color.textSecondary,
        borderRadius: radius.pill,
        border: `1px solid ${color.borderDefault}`,
      }}
    >
      {children}
    </span>
  );
}

function formatSize(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / 1024 / 1024).toFixed(1)} GB`;
  if (kb >= 1024) return `${Math.round(kb / 1024)} MB`;
  return `${kb} KB`;
}
