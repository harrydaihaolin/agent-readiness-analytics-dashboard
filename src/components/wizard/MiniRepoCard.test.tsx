import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MiniRepoCard } from "./MiniRepoCard";

const REPO = {
  path: "/x/a", name: "alpha",
  has_git: true, has_readme: true, has_pyproject: true,
  has_package_json: false, has_agents_md: true,
  size_kb: 4096, language_guess: "Python", last_commit: "2 days ago",
};

describe("MiniRepoCard", () => {
  it("renders name, language, size, last commit", () => {
    render(<MiniRepoCard repo={REPO} selected={true} onToggle={() => {}} />);
    expect(screen.getByText("alpha")).toBeInTheDocument();
    expect(screen.getByText(/Python/)).toBeInTheDocument();
    expect(screen.getByText(/2 days ago/)).toBeInTheDocument();
    expect(screen.getByText(/4 MB/i)).toBeInTheDocument();
  });

  it("shows AGENTS.md badge when has_agents_md is true", () => {
    render(<MiniRepoCard repo={REPO} selected={true} onToggle={() => {}} />);
    expect(screen.getByText(/AGENTS\.md/)).toBeInTheDocument();
  });

  it("clicking the card calls onToggle with the path", () => {
    const onToggle = vi.fn();
    render(<MiniRepoCard repo={REPO} selected={true} onToggle={onToggle} />);
    fireEvent.click(screen.getByText("alpha").closest("[data-testid=mini-repo-card]")!);
    expect(onToggle).toHaveBeenCalledWith("/x/a");
  });

  it("indicates selected vs unselected visually via aria-checked", () => {
    const { rerender } = render(
      <MiniRepoCard repo={REPO} selected={true} onToggle={() => {}} />,
    );
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("true");
    rerender(<MiniRepoCard repo={REPO} selected={false} onToggle={() => {}} />);
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("false");
  });
});
