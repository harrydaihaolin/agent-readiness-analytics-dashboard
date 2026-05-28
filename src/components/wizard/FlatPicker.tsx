import type { RepoCandidate } from "@/types/onboarding";
import { MiniRepoCard } from "./MiniRepoCard";
import { space } from "@/design/tokens";

interface Props {
  repos: RepoCandidate[];
  selected: Set<string>;
  onToggle: (path: string) => void;
}

export function FlatPicker({ repos, selected, onToggle }: Props) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: space.lg,
      }}
    >
      {repos.map((repo) => (
        <MiniRepoCard
          key={repo.path}
          repo={repo}
          selected={selected.has(repo.path)}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}
