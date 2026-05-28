import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { StepStart } from "./StepStart";
import { OnboardingContext } from "@/api/onboardingContext";

const FAKE_STATE = {
  scan_id: "abc",
  committed_type: "workspace" as const,
  enumeration: { root: "/x", root_has_git: false, repos: [], directories_walked: 1, elapsed_ms: 1 },
  classification: { suggested_type: "workspace" as const, confidence: "medium" as const, rationale: "x" },
  selection: null,
  created_at: "2026-05-27T00:00:00Z",
};

describe("StepStart", () => {
  it("shows the committed type and number of selected repos", () => {
    render(
      <OnboardingContext.Provider
        value={{ scanId: "abc", phase: "ready", state: FAKE_STATE, errorMessage: null, commit: vi.fn(), reconfigure: vi.fn() }}
      >
        <StepStart selectedPaths={["a", "b", "c"]} onStarted={() => {}} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    expect(screen.getByText(/workspace/i)).toBeInTheDocument();
    expect(screen.getByText(/3 repos/i)).toBeInTheDocument();
  });

  it("Start button calls commit() with type + paths, then onStarted", async () => {
    const commit = vi.fn().mockResolvedValue(undefined);
    const onStarted = vi.fn();
    render(
      <OnboardingContext.Provider
        value={{ scanId: "abc", phase: "ready", state: FAKE_STATE, errorMessage: null, commit, reconfigure: vi.fn() }}
      >
        <StepStart selectedPaths={["a", "b"]} onStarted={onStarted} committedType="workspace" />
      </OnboardingContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^start/i }));
    await waitFor(() => expect(commit).toHaveBeenCalledWith("workspace", ["a", "b"]));
    await waitFor(() => expect(onStarted).toHaveBeenCalled());
  });
});
