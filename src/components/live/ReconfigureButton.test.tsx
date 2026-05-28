import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ReconfigureButton } from "./ReconfigureButton";

describe("ReconfigureButton", () => {
  beforeEach(() => {
    vi.stubGlobal("confirm", vi.fn(() => true));
  });

  it("POSTs to /reconfigure and navigates to /onboarding/<scanId>", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true, status: 200,
      json: async () => ({ status: "reconfigured", previous_revision: 1, next_url: "/#/onboarding/abc" }),
    });

    render(
      <MemoryRouter initialEntries={["/live/abc"]}>
        <Routes>
          <Route path="/live/:scanId" element={<ReconfigureButton scanId="abc" fetcher={fetcher as unknown as typeof fetch} />} />
          <Route path="/onboarding/:scanId" element={<div data-testid="onboarding">onboarding</div>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /reconfigure/i }));
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        "/api/scans/abc/reconfigure",
        expect.objectContaining({ method: "POST" }),
      ),
    );
    await waitFor(() =>
      expect(screen.getByTestId("onboarding")).toBeInTheDocument(),
    );
  });
});
