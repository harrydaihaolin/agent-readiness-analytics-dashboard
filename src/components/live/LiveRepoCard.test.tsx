import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LiveRepoCard } from "./LiveRepoCard";
import { SkeletonRepoCard } from "./SkeletonRepoCard";

const REPO = {
  id: "r1", name: "alpha", path: "/x/a",
};

describe("LiveRepoCard", () => {
  it("shows WaterFlowBar when state is scanning", () => {
    render(<LiveRepoCard repo={REPO} state="scanning" progressPct={42} score={null} />);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("42");
  });

  it("shows score and no progressbar when completed", () => {
    render(<LiveRepoCard repo={REPO} state="completed" progressPct={100} score={84.5} />);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("84.5")).toBeInTheDocument();
  });

  it("queued cards show 'Waiting'", () => {
    render(<LiveRepoCard repo={REPO} state="queued" progressPct={0} score={null} />);
    expect(screen.getByText(/waiting/i)).toBeInTheDocument();
  });

  it("failed cards show the error in red", () => {
    render(<LiveRepoCard repo={REPO} state="failed" progressPct={0} score={null} errorMessage="boom" />);
    expect(screen.getByText(/boom/i)).toBeInTheDocument();
  });

  it("SkeletonRepoCard renders without crashing", () => {
    render(<SkeletonRepoCard />);
  });
});
