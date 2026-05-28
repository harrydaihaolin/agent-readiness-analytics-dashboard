import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import {
  WorkspaceScanSSEProvider,
  type EventSourceFactory,
  type EventSourceLike,
} from "./WorkspaceScanSSEProvider";
import { useLiveWorkspaceScan } from "./workspaceScanSSEContext";
import type {
  PromptRequestedEvent,
  RepoScanCompletedEvent,
  ScanQueuedEvent,
  WorkspaceScanSnapshot,
} from "@/types";

/** Bare-bones EventSource fake. Tests dispatch events synchronously. */
class FakeEventSource implements EventSourceLike {
  url: string;
  listeners: Map<string, Set<(e: MessageEvent | Event) => void>> = new Map();
  closed = false;
  constructor(url: string) {
    this.url = url;
  }
  addEventListener(type: string, fn: (e: MessageEvent | Event) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: (e: MessageEvent | Event) => void) {
    this.listeners.get(type)?.delete(fn);
  }
  close() {
    this.closed = true;
  }
  dispatch(type: string, payload: unknown) {
    const ev = new MessageEvent(type, { data: JSON.stringify(payload) });
    this.listeners.get(type)?.forEach((fn) => fn(ev));
  }
  dispatchError() {
    const ev = new Event("error");
    this.listeners.get("error")?.forEach((fn) => fn(ev));
  }
}

function makeSnapshot(over: Partial<WorkspaceScanSnapshot> = {}): WorkspaceScanSnapshot {
  return {
    scan_id: "abc",
    last_seq: 0,
    workspace_path: "/x",
    status: "queued",
    started_at: null,
    completed_at: null,
    children: [],
    repo_states: {},
    repo_scores: {},
    repo_finding_counts: {},
    overall_score: null,
    pillar_scores: {},
    pending_prompts: [],
    default_used_for: [],
    mode_exit_requested: false,
    exit_source: null,
    ...over,
  };
}

function Probe() {
  const live = useLiveWorkspaceScan();
  if (live.errored)
    return <p data-testid="state">errored: {live.errorMessage}</p>;
  if (!live.snapshot) return <p data-testid="state">loading</p>;
  return (
    <div>
      <p data-testid="status">{live.snapshot.status}</p>
      <p data-testid="repo-count">{live.snapshot.children.length}</p>
      <p data-testid="pending-count">{live.pendingPrompts.length}</p>
      <p data-testid="findings-count">{live.recentFindings.length}</p>
    </div>
  );
}

function mockFetch(snap: WorkspaceScanSnapshot, opts: { ok?: boolean } = {}) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(snap), {
      status: opts.ok === false ? 500 : 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function makeFactory(): { factory: EventSourceFactory; es: FakeEventSource[] } {
  const created: FakeEventSource[] = [];
  const factory: EventSourceFactory = (url: string) => {
    const es = new FakeEventSource(url);
    created.push(es);
    return es;
  };
  return { factory, es: created };
}

describe("WorkspaceScanSSEProvider", () => {
  it("loads the snapshot and exposes it through context", async () => {
    const fetcher = mockFetch(makeSnapshot({ status: "running" }));
    const { factory } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("running"),
    );
  });

  it("opens SSE with ?since=<last_seq> from the snapshot", async () => {
    const fetcher = mockFetch(makeSnapshot({ last_seq: 42 }));
    const { factory, es } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() => expect(es.length).toBe(1));
    expect(es[0].url).toBe("/sse/scans/abc?since=42");
  });

  it("reduces scan.queued + repo.scan.completed into snapshot state", async () => {
    const fetcher = mockFetch(makeSnapshot());
    const { factory, es } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() => expect(es.length).toBe(1));

    const queued: ScanQueuedEvent = {
      seq: 1,
      at: "2026-01-01T00:00:00Z",
      event: "scan.queued",
      workspace_path: "/x",
      children: [
        { id: "r1", name: "rules", path: "/x/r1" },
        { id: "r2", name: "mcp", path: "/x/r2" },
      ],
      total: 2,
    };
    const repoDone: RepoScanCompletedEvent = {
      seq: 5,
      at: "2026-01-01T00:00:10Z",
      event: "repo.scan.completed",
      repo_id: "r1",
      score: 88.5,
      pillar_scores: { feedback: 80 },
      finding_counts: { warn: 2, error: 0, not_measured: 1 },
      completed_at: "2026-01-01T00:00:10Z",
    };
    act(() => {
      es[0].dispatch("scan.queued", queued);
      es[0].dispatch("repo.scan.completed", repoDone);
    });

    await waitFor(() =>
      expect(screen.getByTestId("repo-count").textContent).toBe("2"),
    );
  });

  it("collects prompt.requested events into pendingPrompts", async () => {
    const fetcher = mockFetch(makeSnapshot());
    const { factory, es } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() => expect(es.length).toBe(1));

    const requested: PromptRequestedEvent = {
      seq: 7,
      at: "2026-01-01T00:00:00Z",
      event: "prompt.requested",
      prompt_id: "p-1",
      blocking: false,
      payload: { type: "clarify", question: "?", suggested_answers: [], allow_freeform: true },
      default_action: { type: "clarify", freeform: "default" },
    };
    act(() => {
      es[0].dispatch("prompt.requested", requested);
    });

    await waitFor(() =>
      expect(screen.getByTestId("pending-count").textContent).toBe("1"),
    );

    act(() => {
      es[0].dispatch("prompt.answered", {
        seq: 8,
        at: "2026-01-01T00:00:01Z",
        event: "prompt.answered",
        prompt_id: "p-1",
        answer: { type: "clarify", freeform: "user" },
        source: "browser",
      });
    });
    await waitFor(() =>
      expect(screen.getByTestId("pending-count").textContent).toBe("0"),
    );
  });

  it("flips to errored on snapshot fetch failure", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("nope", { status: 500 }));
    const { factory } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("state").textContent).toMatch(/errored/),
    );
  });

  it("collects repo.finding.added into recentFindings (newest first, capped)", async () => {
    const fetcher = mockFetch(makeSnapshot());
    const { factory, es } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() => expect(es.length).toBe(1));
    act(() => {
      es[0].dispatch("repo.finding.added", {
        seq: 10,
        at: "2026-01-01T00:00:00Z",
        event: "repo.finding.added",
        repo_id: "r1",
        finding: {
          rule_id: "ci.tests_in_workflow",
          pillar: "feedback",
          severity: "warn",
          message: "add tests",
        },
      });
    });
    await waitFor(() =>
      expect(screen.getByTestId("findings-count").textContent).toBe("1"),
    );
  });

  it("ignores onboarding.* events gracefully (no throw, no state change)", async () => {
    const fetcher = mockFetch(makeSnapshot({ status: "running" }));
    const { factory, es } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() => expect(es.length).toBe(1));

    act(() => {
      es[0].dispatch("onboarding.enumerated", {
        seq: 99,
        at: "2026-01-01T00:00:00Z",
        event: "onboarding.enumerated",
        directories_walked: 10,
        git_repos_found: 2,
        root_has_git: false,
        repos: [],
        elapsed_ms: 5,
      });
      es[0].dispatch("onboarding.classified", {
        seq: 100,
        at: "2026-01-01T00:00:01Z",
        event: "onboarding.classified",
        suggested_type: "workspace",
        confidence: "high",
        rationale: "test",
      });
    });

    await waitFor(() =>
      expect(screen.getByTestId("status").textContent).toBe("running"),
    );
  });

  it("onboarding.reconfigured triggers navigation hint via callback", async () => {
    const fetcher = mockFetch(makeSnapshot());
    const { factory, es } = makeFactory();
    const onReconfigured = vi.fn();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
        onReconfigured={onReconfigured}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() => expect(es.length).toBe(1));

    act(() => {
      es[0].dispatch("onboarding.reconfigured", {
        seq: 101,
        at: "2026-01-01T00:00:02Z",
        event: "onboarding.reconfigured",
        previous_revision: 1,
      });
    });

    await waitFor(() => expect(onReconfigured).toHaveBeenCalledTimes(1));
  });

  it("onboarding.reconfigured clears live grid state", async () => {
    const fetcher = mockFetch(
      makeSnapshot({
        children: [{ id: "r1", name: "alpha", path: "/x/a" }],
        repo_states: { r1: "scanning" },
      }),
    );
    const { factory, es } = makeFactory();
    render(
      <WorkspaceScanSSEProvider
        scanId="abc"
        eventSourceFactory={factory}
        fetcher={fetcher as unknown as typeof fetch}
      >
        <Probe />
      </WorkspaceScanSSEProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("repo-count").textContent).toBe("1"),
    );

    act(() => {
      es[0].dispatch("onboarding.reconfigured", {
        seq: 102,
        at: "2026-01-01T00:00:03Z",
        event: "onboarding.reconfigured",
        previous_revision: 2,
      });
    });

    await waitFor(() =>
      expect(screen.getByTestId("repo-count").textContent).toBe("0"),
    );
  });
});
