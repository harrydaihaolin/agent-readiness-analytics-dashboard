// SSE-backed provider for dashboard mode (Bundle D).
//
// Lifecycle:
//   1. Fetch the materialized snapshot from
//      `GET /api/scans/<scan_id>/snapshot` so we can paint in <100 ms
//      without replaying the full SSE log.
//   2. Open an EventSource at `/sse/scans/<scan_id>?since=last_seq` so
//      the browser only receives events after what the snapshot
//      already captured. The browser's native EventSource auto-sets
//      `Last-Event-ID` on reconnect.
//   3. Reduce events into a derived `LiveWorkspaceState` that mirrors
//      the snapshot but updates in real time.
//   4. Tear down on unmount or when `scan.exited` flows through.
//
// Tests inject `eventSourceFactory` and `fetcher` so they can drive
// the stream from a fake — there is no real SSE in jsdom.

import {
  ReactNode,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import { fetchSnapshot } from "./dashboardClient";
import { LiveWorkspaceContext, type LiveWorkspaceState } from "./workspaceScanSSEContext";
import type {
  LogLineEvent,
  PromptRecord,
  RepoFindingAddedEvent,
  RepoEvaluatorTickEvent,
  SSEEvent,
  WorkspaceScanSnapshot,
} from "@/types";
import type { OnboardingEvent } from "@/types/onboarding";

const MAX_FINDINGS = 100;
const MAX_LOGS = 200;

export interface EventSourceLike {
  addEventListener(
    type: string,
    listener: (event: MessageEvent | Event) => void,
  ): void;
  removeEventListener(
    type: string,
    listener: (event: MessageEvent | Event) => void,
  ): void;
  close(): void;
}

export type EventSourceFactory = (url: string) => EventSourceLike;

interface ProviderProps {
  scanId: string;
  children: ReactNode;
  eventSourceFactory?: EventSourceFactory;
  fetcher?: typeof fetch;
  onReconfigured?: () => void;
}

type Action =
  | { type: "snapshot/loaded"; snapshot: WorkspaceScanSnapshot }
  | { type: "snapshot/error"; message: string }
  | { type: "sse/event"; event: SSEEvent }
  | { type: "sse/error"; message: string };

function clampPush<T>(prev: T[], next: T, cap: number): T[] {
  // Newest-first; bounded so long-running scans don't blow memory.
  const arr = [next, ...prev];
  return arr.length > cap ? arr.slice(0, cap) : arr;
}

function applyEvent(state: LiveWorkspaceState, ev: SSEEvent): LiveWorkspaceState {
  const snap = state.snapshot;
  if (!snap) return state;

  // Mutate a shallow copy of snapshot per event kind. The snapshot
  // shape mirrors the GET endpoint so the reducer logic here matches
  // (1:1) the Python build_snapshot fold in agent_readiness/live_scan/
  // snapshot.py. If you add a new event to the protocol, update both.
  const nextSnap: WorkspaceScanSnapshot = { ...snap };
  if (typeof ev.seq === "number" && ev.seq > nextSnap.last_seq) {
    nextSnap.last_seq = ev.seq;
  }

  switch (ev.event) {
    case "scan.queued":
      nextSnap.children = ev.children;
      nextSnap.repo_states = { ...nextSnap.repo_states };
      for (const c of ev.children) {
        if (!nextSnap.repo_states[c.id]) nextSnap.repo_states[c.id] = "queued";
      }
      break;
    case "scan.started":
      nextSnap.status = "running";
      nextSnap.started_at = ev.started_at;
      break;
    case "scan.completed":
      nextSnap.status = "completed";
      nextSnap.overall_score = ev.overall_score;
      nextSnap.pillar_scores = { ...ev.pillar_scores };
      nextSnap.completed_at = ev.at;
      break;
    case "scan.exited":
      nextSnap.status = "exited";
      nextSnap.mode_exit_requested = true;
      nextSnap.exit_source = ev.source;
      nextSnap.completed_at = ev.at;
      break;
    case "repo.queued":
      nextSnap.repo_states = { ...nextSnap.repo_states, [ev.repo_id]: "queued" };
      break;
    case "repo.scan.started":
      nextSnap.repo_states = { ...nextSnap.repo_states, [ev.repo_id]: "scanning" };
      break;
    case "repo.scan.completed":
      nextSnap.repo_states = { ...nextSnap.repo_states, [ev.repo_id]: "completed" };
      nextSnap.repo_scores = { ...nextSnap.repo_scores, [ev.repo_id]: ev.score };
      nextSnap.repo_finding_counts = {
        ...nextSnap.repo_finding_counts,
        [ev.repo_id]: ev.finding_counts,
      };
      break;
    case "repo.scan.failed":
      nextSnap.repo_states = { ...nextSnap.repo_states, [ev.repo_id]: "failed" };
      break;
    case "workspace.score.tick":
      nextSnap.overall_score = ev.overall_score;
      nextSnap.pillar_scores = { ...nextSnap.pillar_scores, ...ev.pillar_scores };
      break;
    case "prompt.requested": {
      // Hydrate to PromptRecord so PromptsQueue receives the same
      // shape the snapshot endpoint serves.
      const rec: PromptRecord = {
        seq: ev.seq,
        event: "requested",
        prompt_id: ev.prompt_id,
        at: ev.at,
        blocking: ev.blocking,
        payload: ev.payload,
        default_action: ev.default_action,
      };
      nextSnap.pending_prompts = [...nextSnap.pending_prompts, rec];
      break;
    }
    case "prompt.answered":
      nextSnap.pending_prompts = nextSnap.pending_prompts.filter(
        (p) => p.prompt_id !== ev.prompt_id,
      );
      break;
    case "prompt.expired":
      nextSnap.pending_prompts = nextSnap.pending_prompts.filter(
        (p) => p.prompt_id !== ev.prompt_id,
      );
      if (!nextSnap.default_used_for.includes(ev.prompt_id)) {
        nextSnap.default_used_for = [...nextSnap.default_used_for, ev.prompt_id];
      }
      break;
    // repo.evaluator.tick updates per-repo progress for the water-flow bar.
    case "repo.evaluator.tick": {
      const tick = ev as RepoEvaluatorTickEvent;
      return {
        ...state,
        snapshot: nextSnap,
        repoProgress: { ...state.repoProgress, [tick.repo_id]: tick.progress_pct },
      };
    }
    case "onboarding.enumerated":
    case "onboarding.classified":
    case "onboarding.committed":
      return {
        ...state,
        snapshot: nextSnap,
        lastOnboardingEvent: ev as OnboardingEvent,
      };
    case "onboarding.reconfigured":
      nextSnap.children = [];
      nextSnap.repo_states = {};
      return {
        ...state,
        snapshot: nextSnap,
        repoProgress: {},
        lastOnboardingEvent: ev as OnboardingEvent,
      };
    // repo.finding.added and log.line feed the side lists, not the snap.
    case "repo.finding.added":
      return {
        ...state,
        snapshot: nextSnap,
        recentFindings: clampPush(
          state.recentFindings,
          ev as RepoFindingAddedEvent,
          MAX_FINDINGS,
        ),
      };
    case "log.line":
      return {
        ...state,
        snapshot: nextSnap,
        recentLogs: clampPush(state.recentLogs, ev as LogLineEvent, MAX_LOGS),
      };
  }
  return { ...state, snapshot: nextSnap };
}

function reducer(state: LiveWorkspaceState, action: Action): LiveWorkspaceState {
  switch (action.type) {
    case "snapshot/loaded":
      return {
        ...state,
        snapshot: action.snapshot,
        connecting: true,
        errored: false,
        errorMessage: null,
      };
    case "snapshot/error":
      return {
        ...state,
        errored: true,
        errorMessage: action.message,
        connecting: false,
      };
    case "sse/event":
      // The first event past `snapshot/loaded` flips connecting → false.
      return { ...applyEvent(state, action.event), connecting: false };
    case "sse/error":
      return {
        ...state,
        errored: true,
        errorMessage: action.message,
        connecting: false,
      };
  }
}

const INITIAL_STATE: LiveWorkspaceState = {
  snapshot: null,
  recentFindings: [],
  recentLogs: [],
  repoProgress: {},
  lastOnboardingEvent: null,
  connecting: true,
  errored: false,
  errorMessage: null,
};

export function WorkspaceScanSSEProvider({
  scanId,
  children,
  eventSourceFactory,
  fetcher,
  onReconfigured,
}: ProviderProps) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const esRef = useRef<EventSourceLike | null>(null);
  const [pendingPrompts, setPendingPrompts] = useState<PromptRecord[]>([]);

  // Sync the derived pending_prompts so PromptsQueue can subscribe.
  useEffect(() => {
    setPendingPrompts(state.snapshot?.pending_prompts ?? []);
  }, [state.snapshot]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const snap = await fetchSnapshot(scanId, fetcher);
        if (cancelled) return;
        dispatch({ type: "snapshot/loaded", snapshot: snap });

        const url = `/sse/scans/${encodeURIComponent(scanId)}?since=${snap.last_seq}`;
        const factory: EventSourceFactory =
          eventSourceFactory ?? ((u) => new EventSource(u) as unknown as EventSourceLike);
        const es = factory(url);
        esRef.current = es;

        const onMessage = (event: MessageEvent | Event) => {
          if (!("data" in event)) return;
          try {
            const parsed = JSON.parse((event as MessageEvent).data as string) as SSEEvent;
            if (parsed.event === "onboarding.reconfigured") {
              onReconfigured?.();
            }
            dispatch({ type: "sse/event", event: parsed });
          } catch {
            // skip malformed payload — the server contract is strict
            // (extra="forbid"), so this should only fire on transport
            // corruption.
          }
        };
        const onError = () => {
          dispatch({ type: "sse/error", message: "SSE connection error" });
        };

        // Register a listener per known event name. The browser's
        // EventSource dispatches by `event:` line, falling back to
        // "message" when absent — we cover all 15 leaf kinds plus the
        // catch-all so nothing slips through.
        const kinds = [
          "message",
          "scan.queued",
          "scan.started",
          "scan.completed",
          "scan.exited",
          "repo.queued",
          "repo.scan.started",
          "repo.scan.completed",
          "repo.scan.failed",
          "repo.evaluator.tick",
          "repo.finding.added",
          "workspace.score.tick",
          "prompt.requested",
          "prompt.answered",
          "prompt.expired",
          "log.line",
          "onboarding.enumerated",
          "onboarding.classified",
          "onboarding.committed",
          "onboarding.reconfigured",
        ];
        for (const k of kinds) es.addEventListener(k, onMessage);
        es.addEventListener("error", onError);
      } catch (err) {
        if (cancelled) return;
        dispatch({
          type: "snapshot/error",
          message: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return () => {
      cancelled = true;
      esRef.current?.close();
      esRef.current = null;
    };
  }, [scanId, eventSourceFactory, fetcher, onReconfigured]);

  return (
    <LiveWorkspaceContext.Provider
      value={{
        ...state,
        pendingPrompts,
      }}
    >
      {children}
    </LiveWorkspaceContext.Provider>
  );
}
