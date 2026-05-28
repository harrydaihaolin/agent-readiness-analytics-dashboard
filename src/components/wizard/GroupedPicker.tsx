import type { RepoCandidate } from "@/types/onboarding";
import { MiniRepoCard } from "./MiniRepoCard";
import { color, fontSize, space } from "@/design/tokens";

interface Props {
  repos: RepoCandidate[];
  selected: Set<string>;
  onToggle: (path: string) => void;
}

export function GroupedPicker({ repos, selected, onToggle }: Props) {
  const groups = groupByParent(repos);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: space["2xl"] }}>
      {Object.entries(groups).map(([parent, items]) => (
        <div key={parent}>
          <h3
            style={{
              color: color.textSecondary,
              fontSize: fontSize.sm,
              textTransform: "uppercase",
              letterSpacing: 1,
              margin: `0 0 ${space.md}px 0`,
            }}
          >
            {parent || "(root)"}
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: space.lg,
            }}
          >
            {items.map((r) => (
              <MiniRepoCard
                key={r.path}
                repo={r}
                selected={selected.has(r.path)}
                onToggle={onToggle}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function groupByParent(repos: RepoCandidate[]): Record<string, RepoCandidate[]> {
  const out: Record<string, RepoCandidate[]> = {};
  for (const r of repos) {
    const segments = r.path.split("/");
    const parent = segments[segments.length - 2] ?? "";
    (out[parent] ??= []).push(r);
  }
  return out;
}
