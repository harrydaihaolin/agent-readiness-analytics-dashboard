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
  });

  it("shows empty state + 'Start new scan' card when no scans", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => ({ scans: [] }),
    });
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcher as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText(/no scans yet/i)).toBeInTheDocument());
    expect(screen.getByText(/start your first scan/i)).toBeInTheDocument();
  });
});
