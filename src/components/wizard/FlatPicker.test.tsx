import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FlatPicker } from "./FlatPicker";

const REPOS = [
  { path: "/x/a", name: "a", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
  { path: "/x/b", name: "b", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 20, language_guess: null, last_commit: null },
];

describe("FlatPicker", () => {
  it("renders one MiniRepoCard per repo", () => {
    render(
      <FlatPicker repos={REPOS} selected={new Set(["/x/a"])} onToggle={() => {}} />,
    );
    expect(screen.getAllByTestId("mini-repo-card")).toHaveLength(2);
  });

  it("propagates toggle clicks", () => {
    const onToggle = vi.fn();
    render(
      <FlatPicker repos={REPOS} selected={new Set()} onToggle={onToggle} />,
    );
    fireEvent.click(screen.getByText("a").closest("[data-testid=mini-repo-card]")!);
    expect(onToggle).toHaveBeenCalledWith("/x/a");
  });
});
