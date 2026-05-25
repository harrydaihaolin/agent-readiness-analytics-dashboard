import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INLINED, fetchJson } from "./scanFetcher";

describe("fetchJson", () => {
  beforeEach(() => {
    delete (window as { __SCAN_ENVELOPE__?: unknown }).__SCAN_ENVELOPE__;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as { __SCAN_ENVELOPE__?: unknown }).__SCAN_ENVELOPE__;
  });

  it("returns null on non-200", async () => {
    const f = vi.fn().mockResolvedValue(new Response("nope", { status: 404 }));
    const out = await fetchJson("/data/x.json", {
      fetcher: f as unknown as typeof fetch,
    });
    expect(out).toBeNull();
  });

  it("returns parsed JSON on 200", async () => {
    const f = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ a: 1 }), { status: 200 }));
    const out = await fetchJson<{ a: number }>("/data/x.json", {
      fetcher: f as unknown as typeof fetch,
    });
    expect(out).toEqual({ a: 1 });
  });

  it("uses window.__SCAN_ENVELOPE__ when path is INLINED", async () => {
    (window as { __SCAN_ENVELOPE__?: unknown }).__SCAN_ENVELOPE__ = {
      schema: 1,
    };
    const f = vi.fn();
    const out = await fetchJson(INLINED, {
      fetcher: f as unknown as typeof fetch,
    });
    expect(out).toEqual({ schema: 1 });
    expect(f).not.toHaveBeenCalled();
  });
});
