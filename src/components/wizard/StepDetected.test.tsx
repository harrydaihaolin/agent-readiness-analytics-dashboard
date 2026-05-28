import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StepDetected } from "./StepDetected";
import { OnboardingContext } from "@/api/onboardingContext";
import type { OnboardingState } from "@/types/onboarding";

const REPOS = [
  { path: "/x/a", name: "a", has_git: true, has_readme: true, has_pyproject: true, has_package_json: false, has_agents_md: false, size_kb: 100, language_guess: "Python", last_commit: "1 day ago" },
  { path: "/x/b", name: "b", has_git: true, has_readme: false, has_pyproject: false, has_package_json: true, has_agents_md: false, size_kb: 200, language_guess: "TypeScript", last_commit: null },
];

const FAKE_STATE = {
  scan_id: "abc",
  committed_type: "workspace" as const,
  enumeration: { root: "/x", root_has_git: false, repos: REPOS, directories_walked: 142, elapsed_ms: 64 },
  classification: { suggested_type: "workspace" as const, confidence: "medium" as const, rationale: "multiple independent repos detected" },
  selection: null,
  created_at: "2026-05-27T00:00:00Z",
};

function withCtx(state: OnboardingState = FAKE_STATE) {
  return {
    scanId: "abc",
    phase: "ready" as const,
    state,
    errorMessage: null,
    commit: vi.fn(),
    reconfigure: vi.fn(),
  };
}

describe("StepDetected", () => {
  it("shows the KPI strip with repo count and walk count", () => {
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepDetected onNext={() => {}} onSwitchType={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    expect(screen.getByText(/2 repos/i)).toBeInTheDocument();
    expect(screen.getByText(/142/)).toBeInTheDocument();
  });

  it("displays the suggested type with confidence and rationale", () => {
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepDetected onNext={() => {}} onSwitchType={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    expect(screen.getByText(/workspace/i)).toBeInTheDocument();
    expect(screen.getByText(/medium/i)).toBeInTheDocument();
    expect(screen.getByText(/multiple independent repos detected/)).toBeInTheDocument();
  });

  it("Next button calls onNext", () => {
    const onNext = vi.fn();
    render(
      <OnboardingContext.Provider value={withCtx()}>
        <StepDetected onNext={onNext} onSwitchType={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("shows classifier suggestion even when committedType differs", () => {
    const state = {
      ...FAKE_STATE,
      committed_type: "monorepo" as const,
      classification: {
        suggested_type: "workspace" as const,
        confidence: "high" as const,
        rationale: "looks like independent repos",
      },
    };
    render(
      <OnboardingContext.Provider value={withCtx(state)}>
        <StepDetected onNext={() => {}} onSwitchType={() => {}} committedType="monorepo" />
      </OnboardingContext.Provider>,
    );
    expect(screen.getByText(/^workspace$/i)).toBeInTheDocument();
    expect(screen.getByText(/differs from CLI command/i)).toBeInTheDocument();
  });
});
