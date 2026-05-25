import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { WorkspaceScanProvider } from "./WorkspaceScanProvider";
import { useWorkspaceScan } from "./workspaceScanContext";
import type { ScanEnvelope } from "@/types";

function Probe() {
  const env = useWorkspaceScan();
  if (!env) return <p>loading</p>;
  return <p data-testid="status">{env.status}</p>;
}

function envelope(status: ScanEnvelope["status"]): ScanEnvelope {
  return {
    schema: 1,
    status,
    progress: { completed: 0, total: 0, in_flight: [] },
    started_at: "2026-05-25T00:00:00Z",
    completed_at: null,
    repo_path: "/x",
    overall_score: null,
    pillar_scores: {},
    children: [],
    coordination_findings: [],
    top_action: null,
    stats: { scan_duration_ms: null, children_failed_paths: [] },
    safety_caps_applied: [],
  };
}

describe("WorkspaceScanProvider", () => {
  it("reflects completed status after first fetch", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(envelope("completed")), { status: 200 }),
      );

    render(
      <WorkspaceScanProvider
        scanId="abc"
        pollMs={50_000}
        fetcher={fetchSpy as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("completed"),
    );
  });

  it("transitions from in_progress to completed and stops polling", async () => {
    let call = 0;
    const fetchSpy = vi.fn().mockImplementation(() => {
      call += 1;
      const status: ScanEnvelope["status"] =
        call === 1 ? "in_progress" : "completed";
      return Promise.resolve(
        new Response(JSON.stringify(envelope(status)), { status: 200 }),
      );
    });

    render(
      <WorkspaceScanProvider
        scanId="abc"
        pollMs={20}
        fetcher={fetchSpy as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("completed"),
    );
    const callsAtTerminal = fetchSpy.mock.calls.length;
    await new Promise((r) => setTimeout(r, 200));
    expect(fetchSpy.mock.calls.length).toBeLessThanOrEqual(
      callsAtTerminal + 2,
    );
  });
});
