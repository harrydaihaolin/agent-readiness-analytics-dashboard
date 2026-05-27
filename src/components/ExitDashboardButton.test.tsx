import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ExitDashboardButton } from "./ExitDashboardButton";

describe("ExitDashboardButton", () => {
  it("POSTs to /api/scans/<id>/exit with source=button", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ exited_at: "now" }), { status: 200 }));
    render(
      <ExitDashboardButton
        scanId="abc"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    fireEvent.click(screen.getByLabelText("exit-dashboard-mode"));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("/api/scans/abc/exit");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ source: "button" }));
    await waitFor(() =>
      expect(screen.getByLabelText("dashboard-mode-exited")).toBeInTheDocument(),
    );
  });

  it("shows an error message if exit fails", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("nope", { status: 500 }));
    render(
      <ExitDashboardButton
        scanId="abc"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    fireEvent.click(screen.getByLabelText("exit-dashboard-mode"));
    await waitFor(() => expect(screen.getByText(/Exit failed/)).toBeInTheDocument());
  });
});
