import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WorkspacesPage } from "./WorkspacesPage";

function fetcherWith(scans: unknown[]) {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ scans }),
  });
}

const THREE_SCANS = [
  { scan_id: "scan-a", type: "workspace", workspace_path: "/ws-a", created_at: "2026-05-27T00:00:00Z", status: "completed", repos_total: 2, repos_selected: 2 },
  { scan_id: "scan-b", type: "workspace", workspace_path: "/ws-b", created_at: "2026-05-26T00:00:00Z", status: "completed", repos_total: 3, repos_selected: 3 },
  { scan_id: "scan-c", type: "workspace", workspace_path: "/ws-a", created_at: "2026-05-20T00:00:00Z", status: "completed", repos_total: 1, repos_selected: 1 },
];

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

  it("shows each scan's workspace_path", async () => {
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcherWith(THREE_SCANS) as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText("scan-a")).toBeInTheDocument());
    // Scoped to the row (the path also appears as a filter-dropdown option).
    const row = screen.getByText("scan-b").closest("a") as HTMLElement;
    expect(within(row).getByText("/ws-b")).toBeInTheDocument();
  });

  it("filters the scan list by workspace", async () => {
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcherWith(THREE_SCANS) as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText("scan-b")).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/filter by workspace/i), {
      target: { value: "/ws-a" },
    });

    expect(screen.getByText("scan-a")).toBeInTheDocument();
    expect(screen.getByText("scan-c")).toBeInTheDocument();
    expect(screen.queryByText("scan-b")).not.toBeInTheDocument();
  });

  it("filters the scan list by a since-date", async () => {
    render(
      <MemoryRouter>
        <WorkspacesPage fetcherOverride={fetcherWith(THREE_SCANS) as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText("scan-c")).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/scans since/i), {
      target: { value: "2026-05-25" },
    });

    expect(screen.getByText("scan-a")).toBeInTheDocument();
    expect(screen.getByText("scan-b")).toBeInTheDocument();
    expect(screen.queryByText("scan-c")).not.toBeInTheDocument();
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
