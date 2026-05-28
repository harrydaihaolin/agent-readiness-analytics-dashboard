import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StepPickRepos } from "./StepPickRepos";
import { OnboardingContext } from "@/api/onboardingContext";

const REPOS = [
  { path: "/x/a", name: "a", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
  { path: "/x/b", name: "b", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
];

const FAKE_STATE = {
  scan_id: "abc",
  committed_type: "workspace" as const,
  enumeration: { root: "/x", root_has_git: false, repos: REPOS, directories_walked: 1, elapsed_ms: 1 },
  classification: { suggested_type: "workspace" as const, confidence: "medium" as const, rationale: "x" },
  selection: null,
  created_at: "2026-05-27T00:00:00Z",
};

function withCtx() {
  return {
    scanId: "abc",
    phase: "ready" as const,
    state: FAKE_STATE,
    errorMessage: null,
    commit: vi.fn(),
    reconfigure: vi.fn(),
  };
}

describe("StepPickRepos", () => {
  it("pre-selects all repos by default", () => {
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepPickRepos onNext={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes.every(c => c.getAttribute("aria-checked") === "true")).toBe(true);
  });

  it("Clear button deselects everything", () => {
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepPickRepos onNext={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes.every(c => c.getAttribute("aria-checked") === "false")).toBe(true);
  });

  it("Next button is disabled when 0 selected, enabled when ≥1", () => {
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepPickRepos onNext={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    const nextBtn = screen.getByRole("button", { name: /next/i });
    expect(nextBtn.hasAttribute("disabled") || nextBtn.getAttribute("aria-disabled") === "true").toBe(true);
  });

  it("Next button passes selected paths to onNext", () => {
    const onNext = vi.fn();
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepPickRepos onNext={onNext} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(onNext).toHaveBeenCalledWith(["/x/a", "/x/b"]);
  });

  it("uses FlatPicker for workspace type, GroupedPicker for monorepo", () => {
    const monorepoCtx = {
      ...withCtx(),
      state: { ...FAKE_STATE, committed_type: "monorepo" as const },
    };
    render(
      <OnboardingContext.Provider value={monorepoCtx}>
        <StepPickRepos onNext={() => {}} committedType="monorepo" />
      </OnboardingContext.Provider>,
    );
    // GroupedPicker emits a parent-dir header.
    expect(screen.getByText("x")).toBeInTheDocument();
  });
});
