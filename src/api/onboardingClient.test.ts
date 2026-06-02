import { describe, it, expect, vi } from "vitest";

import {
  fetchOnboardingState,
  postIntent,
  postOnboardingCommit,
  postReconfigure,
  fetchScans,
} from "./onboardingClient";

describe("onboardingClient", () => {
  it("fetchOnboardingState returns the state on 200", async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ scan_id: "abc", committed_type: "workspace" }),
    });
    const state = await fetchOnboardingState("abc", fakeFetch as unknown as typeof fetch);
    expect(state.scan_id).toBe("abc");
    expect(fakeFetch).toHaveBeenCalledWith(
      "/api/scans/abc/onboarding",
      expect.any(Object),
    );
  });

  it("fetchOnboardingState throws on non-200", async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ error: "missing" }),
    });
    await expect(fetchOnboardingState("abc", fakeFetch as unknown as typeof fetch)).rejects.toThrow(
      /404/,
    );
  });

  it("postIntent posts a start intent to /api/intents", async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "int-abc", action: "start", status: "pending" }),
    });
    const rec = await postIntent(
      { action: "start", path: "/abs/ws" },
      fakeFetch as unknown as typeof fetch,
    );
    expect(rec.id).toBe("int-abc");
    const [url, opts] = fakeFetch.mock.calls[0];
    expect(url).toBe("/api/intents");
    expect(opts.method).toBe("POST");
    expect(JSON.parse(opts.body)).toEqual({ action: "start", path: "/abs/ws" });
  });

  it("postOnboardingCommit sends type + selected_paths in body", async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "scanning", revision: 1, next_url: "/#/live/abc" }),
    });
    const resp = await postOnboardingCommit(
      "abc",
      { type: "workspace", selected_paths: ["a", "b"] },
      fakeFetch as unknown as typeof fetch,
    );
    expect(resp.revision).toBe(1);
    expect(fakeFetch).toHaveBeenCalledWith(
      "/api/scans/abc/onboarding/commit",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ type: "workspace", selected_paths: ["a", "b"] }),
      }),
    );
  });

  it("postReconfigure POSTs and returns next_url", async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: "reconfigured",
        previous_revision: 1,
        next_url: "/#/onboarding/abc",
      }),
    });
    const resp = await postReconfigure("abc", fakeFetch as unknown as typeof fetch);
    expect(resp.next_url).toBe("/#/onboarding/abc");
  });

  it("fetchScans returns the index", async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        scans: [{ scan_id: "x", type: "workspace", created_at: "2026-05-27T00:00:00Z", status: "completed", repos_total: 3, repos_selected: 3 }],
      }),
    });
    const idx = await fetchScans(fakeFetch as unknown as typeof fetch);
    expect(idx.scans).toHaveLength(1);
  });
});
