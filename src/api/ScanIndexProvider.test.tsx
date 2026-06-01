import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ScanIndexProvider } from "./ScanIndexProvider";
import { useScanIndex } from "./scanIndexContext";
import type { ScanIndex } from "@/types";

function Probe() {
  const idx = useScanIndex();
  if (!idx) return <p>loading</p>;
  return <p data-testid="count">{idx.workspaces.length}</p>;
}

describe("ScanIndexProvider", () => {
  it("renders null then index after first fetch", async () => {
    const idx: ScanIndex = {
      schema: 1,
      generated_at: "2026-05-25T00:00:00Z",
      workspaces: [
        {
          scan_id: "a",
          workspace_path: "/a",
          overall_score: 80,
          status: "completed",
          completed_at: "2026-05-24T00:00:00Z",
          repo_count: 5,
          trend_points: [70, 75, 80],
        },
      ],
      active: [],
    };
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(idx), { status: 200 }));
    render(
      <ScanIndexProvider
        pollMs={50_000}
        fetcher={fetchSpy as unknown as typeof fetch}
      >
        <Probe />
      </ScanIndexProvider>,
    );
    expect(screen.getByText("loading")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("count").textContent).toBe("1"),
    );
  });

  it("polls at the configured interval", async () => {
    const idx: ScanIndex = {
      schema: 1,
      generated_at: "x",
      workspaces: [],
      active: [],
    };
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(idx), { status: 200 }));
    render(
      <ScanIndexProvider
        pollMs={20}
        fetcher={fetchSpy as unknown as typeof fetch}
      >
        <Probe />
      </ScanIndexProvider>,
    );
    await waitFor(() =>
      expect(fetchSpy.mock.calls.length).toBeGreaterThanOrEqual(3),
    );
  });

  it("fetches the live workspace index endpoint, not the static index.json", async () => {
    const idx: ScanIndex = {
      schema: 1,
      generated_at: "x",
      workspaces: [],
      active: [],
    };
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(idx), { status: 200 }));
    render(
      <ScanIndexProvider
        pollMs={50_000}
        fetcher={fetchSpy as unknown as typeof fetch}
      >
        <Probe />
      </ScanIndexProvider>,
    );
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/workspaces");
  });
});
