import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { GroupedPicker } from "./GroupedPicker";

const REPOS = [
  { path: "/x/projects/a", name: "a", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
  { path: "/x/projects/b", name: "b", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
  { path: "/x/scratch/c", name: "c", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
];

describe("GroupedPicker", () => {
  it("groups repos by parent directory and shows the parent as a header", () => {
    render(
      <GroupedPicker repos={REPOS} selected={new Set()} onToggle={() => {}} />,
    );
    expect(screen.getByText("projects")).toBeInTheDocument();
    expect(screen.getByText("scratch")).toBeInTheDocument();
    expect(screen.getAllByTestId("mini-repo-card")).toHaveLength(3);
  });
});
