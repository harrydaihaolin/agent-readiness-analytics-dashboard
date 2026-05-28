import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WorkspacesPage } from "./WorkspacesPage";

describe("WorkspacesPage", () => {
  it("renders scan history rows from /api/scans", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200,
      json: async () => ({
        scans: [
          { scan_id: "scan-y", type: "workspace", created_at: "2026-05-27T00:00:00Z", status: "completed", repos_total: 5, repos_selected: 5 },
          { scan_id: "scan-x", type: "single_repo", created_at: "2026-05-26T00:00:00Z", status: "completed", repos_total: 1, repos_selected: 1 },
        ],
      }),
    });
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcher as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText("scan-y")).toBeInTheDocument());
    expect(screen.getByText("scan-x")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /start a new scan/i })).toBeInTheDocument();
  });

  it("shows Start a new scan kickoff when history is empty", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => ({ scans: [] }),
    });
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcher as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /start a new scan/i })).toBeInTheDocument(),
    );
    expect(screen.getByText(/agent-readiness inspect/i)).toBeInTheDocument();
    expect(screen.getByText(/agent-readiness scan-workspace/i)).toBeInTheDocument();
  });

  it("shows empty state message when no scans", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => ({ scans: [] }),
    });
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcher as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText(/no scans on this machine yet/i)).toBeInTheDocument());
  });
});
