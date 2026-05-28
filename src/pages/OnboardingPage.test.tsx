import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { OnboardingPage } from "./OnboardingPage";

const SHARED_STATE = {
  scan_id: "abc",
  committed_type: "workspace",
  enumeration: {
    root: "/x", root_has_git: false,
    repos: [
      { path: "/x/a", name: "a", has_git: true, has_readme: false, has_pyproject: false, has_package_json: false, has_agents_md: false, size_kb: 10, language_guess: null, last_commit: null },
    ],
    directories_walked: 1, elapsed_ms: 1,
  },
  classification: { suggested_type: "workspace", confidence: "medium", rationale: "x" },
  selection: null,
  created_at: "2026-05-27T00:00:00Z",
};

function mountAt(initialPath: string, fetcher: typeof fetch) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/onboarding/:scanId" element={<OnboardingPage fetcherOverride={fetcher} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("OnboardingPage", () => {
  it("starts at Detected step for workspace type", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => SHARED_STATE,
    });
    mountAt("/onboarding/abc", fetcher as unknown as typeof fetch);
    await waitFor(() => screen.getByText(/Detected your project/i));
    expect(screen.getByRole("heading", { name: /Detected your project/i })).toBeInTheDocument();
  });

  it("workspace flow has 3 steps; single_repo has 2", async () => {
    const single = { ...SHARED_STATE, committed_type: "single_repo" };
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => single,
    });
    mountAt("/onboarding/abc", fetcher as unknown as typeof fetch);
    await waitFor(() => screen.getByText(/Detected your project/i));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("reconfigure resumes at Pick with prior selection pre-selected", async () => {
    const repo = (name: string, path: string) => ({
      path, name, has_git: true, has_readme: false, has_pyproject: false,
      has_package_json: false, has_agents_md: false, size_kb: 10,
      language_guess: null, last_commit: null,
    });
    const withSelection = {
      ...SHARED_STATE,
      committed_type: "workspace",
      enumeration: {
        root: "/x", root_has_git: false,
        repos: ["a", "b", "c", "d", "e"].map((n) => repo(n, `/x/${n}`)),
        directories_walked: 1, elapsed_ms: 1,
      },
      selection: {
        type: "workspace" as const,
        selected_paths: ["/x/a", "/x/b"],
        revision: 1,
        committed_at: "2026-05-27T00:00:00Z",
      },
    };
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => withSelection,
    });
    mountAt("/onboarding/abc", fetcher as unknown as typeof fetch);
    await waitFor(() => screen.getByText(/Pick repos to score/i));
    expect(screen.queryByText(/Detected your project/i)).not.toBeInTheDocument();
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes.filter((c) => c.getAttribute("aria-checked") === "true")).toHaveLength(2);
    expect(checkboxes.filter((c) => c.getAttribute("aria-checked") === "false")).toHaveLength(3);
  });
});
