import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { OnboardingProvider } from "./OnboardingProvider";
import { useOnboarding } from "./onboardingContext";

function Probe() {
  const o = useOnboarding();
  return (
    <div>
      <span data-testid="phase">{o.phase}</span>
      <span data-testid="type">{o.state?.committed_type ?? "-"}</span>
      <span data-testid="repos">{o.state?.enumeration.repos.length ?? -1}</span>
    </div>
  );
}

const FAKE_STATE = {
  scan_id: "abc",
  committed_type: "workspace",
  enumeration: { root: "/x", root_has_git: false, repos: [], directories_walked: 1, elapsed_ms: 1 },
  classification: { suggested_type: "workspace", confidence: "medium", rationale: "x" },
  selection: null,
  created_at: "2026-05-27T00:00:00Z",
};

describe("OnboardingProvider", () => {
  it("loads state from /api/scans/<id>/onboarding on mount", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => FAKE_STATE,
    });
    render(
      <OnboardingProvider scanId="abc" fetcher={fetcher as unknown as typeof fetch}>
        <Probe />
      </OnboardingProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("phase").textContent).toBe("ready"),
    );
    expect(screen.getByTestId("type").textContent).toBe("workspace");
    expect(screen.getByTestId("repos").textContent).toBe("0");
  });

  it("commit() posts to /commit then sets phase to committed", async () => {
    let getCalls = 0;
    const fetcher = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith("/onboarding")) {
        getCalls += 1;
        return Promise.resolve({
          ok: true, status: 200, json: async () => FAKE_STATE,
        });
      }
      if (url.endsWith("/commit")) {
        return Promise.resolve({
          ok: true, status: 200,
          json: async () => ({ status: "scanning", revision: 1, next_url: "/#/live/abc" }),
        });
      }
      throw new Error("unexpected url " + url);
    });
    let ctx: ReturnType<typeof useOnboarding> | null = null;
    function Capture() {
      ctx = useOnboarding();
      return null;
    }
    render(
      <OnboardingProvider scanId="abc" fetcher={fetcher as unknown as typeof fetch}>
        <Capture />
      </OnboardingProvider>,
    );
    await waitFor(() => expect(ctx!.phase).toBe("ready"));
    await act(async () => {
      await ctx!.commit("workspace", ["a", "b"]);
    });
    expect(ctx!.phase).toBe("committed");
    expect(getCalls).toBe(1);
  });
});
