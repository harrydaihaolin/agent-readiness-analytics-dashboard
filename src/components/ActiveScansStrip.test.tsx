import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ActiveScansStrip } from "./ActiveScansStrip";
import type { ActiveScanSummary } from "@/types";

const ACTIVE: ActiveScanSummary[] = [
  {
    scan_id: "ws-live",
    workspace_path: "/abs/live",
    dashboard_url: "http://127.0.0.1:5000/#/live/ws-live",
    progress: { completed: 1, total: 4, in_flight: ["/abs/live/repo-x"] },
    log_file: "/tmp/ws-live/scan.log",
  },
];

describe("ActiveScansStrip", () => {
  it("Stop posts a stop intent with the scan_id", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "int-x", action: "stop", status: "pending" }),
    });
    render(
      <MemoryRouter>
        <ActiveScansStrip scans={ACTIVE} fetcher={fetcher as unknown as typeof fetch} />
      </MemoryRouter>,
    );
    const row = screen.getByTestId("active-scan-ws-live");
    fireEvent.click(within(row).getByRole("button", { name: /stop/i }));

    await waitFor(() => {
      const post = fetcher.mock.calls.find((c) => c[0] === "/api/intents");
      expect(post).toBeTruthy();
      expect(JSON.parse(post![1].body)).toEqual({ action: "stop", scan_id: "ws-live" });
    });
  });
});
