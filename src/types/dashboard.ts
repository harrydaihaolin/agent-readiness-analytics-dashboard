// Mirror of agent-readiness-insights-protocol v0.11.0's `dashboard`
// submodule. The Python source of truth ships 15 SSE event kinds and
// 6 prompt payload / answer types as discriminated unions; this file
// reflects them in TypeScript so the SPA can typecheck against the
// same wire contract.
//
// Cross-repo change rule: if you add or rename a field here, ALSO
// change the matching Pydantic model in
// `agent-readiness-insights-protocol/src/agent_readiness_insights_protocol/dashboard.py`
// and bump the protocol package version. The two files MUST stay in
// lockstep — drift here means the SSE handshake either explodes at
// parse time (extra="forbid") or silently drops fields.

import type { Pillar } from "./scan";

// ---------------------------------------------------------------------
// Prompt payloads (one per of 6 prompt kinds)
// ---------------------------------------------------------------------

export type PromptType =
  | "classify"
  | "members"
  | "umbrella"
  | "topaction"
  | "ratify"
  | "clarify";

export interface ClassifyOption {
  id: string;
  label: string;
  confidence: number;
}

export interface ClassifyPromptPayload {
  type: "classify";
  options: ClassifyOption[];
  allow_freeform: boolean;
}

export interface MembersCandidate {
  id: string;
  name: string;
  path: string;
  detected_type: string;
}

export interface MembersPromptPayload {
  type: "members";
  candidates: MembersCandidate[];
  preselected: string[];
}

export interface UmbrellaCandidate {
  id: string;
  path: string;
}

export interface UmbrellaPromptPayload {
  type: "umbrella";
  candidates: UmbrellaCandidate[];
  preselected_id: string | null;
}

export interface TopActionPromptPayload {
  type: "topaction";
  check_id: string;
  action: Record<string, unknown>;
  verify: Record<string, unknown>;
  fix_hint: string | null;
}

export interface RatifyPromptPayload {
  type: "ratify";
  finding_id: string;
  suggested_action: "accept" | "reject" | "open_pr" | "defer";
  payload: Record<string, unknown>;
}

export interface ClarifyPromptPayload {
  type: "clarify";
  question: string;
  suggested_answers: string[];
  allow_freeform: boolean;
}

export type PromptPayload =
  | ClassifyPromptPayload
  | MembersPromptPayload
  | UmbrellaPromptPayload
  | TopActionPromptPayload
  | RatifyPromptPayload
  | ClarifyPromptPayload;

// ---------------------------------------------------------------------
// Prompt answers (same discriminator as payloads)
// ---------------------------------------------------------------------

export interface ClassifyAnswer {
  type: "classify";
  option_id?: string;
  freeform?: string;
}

export interface MembersAnswer {
  type: "members";
  included: string[];
}

export interface UmbrellaAnswer {
  type: "umbrella";
  manifest_id: string;
}

export interface TopActionAnswer {
  type: "topaction";
  // `show_diff` is a non-answering UI affordance backed by
  // GET /api/scans/<id>/topaction/diff — NOT a decision value.
  decision: "apply" | "skip";
}

export interface RatifyAnswer {
  type: "ratify";
  decision: "accept" | "reject" | "open_pr" | "defer";
}

export interface ClarifyAnswer {
  type: "clarify";
  option_id?: string;
  freeform?: string;
}

export type PromptAnswer =
  | ClassifyAnswer
  | MembersAnswer
  | UmbrellaAnswer
  | TopActionAnswer
  | RatifyAnswer
  | ClarifyAnswer;

export type PromptDefaultAction = PromptAnswer;

// ---------------------------------------------------------------------
// SSE event base + leaf types (15 kinds)
// ---------------------------------------------------------------------

export interface SSEEventBase {
  seq: number;
  at: string; // ISO-8601
}

export interface ScanChild {
  id: string;
  name: string;
  path: string;
}

export interface ScanQueuedEvent extends SSEEventBase {
  event: "scan.queued";
  workspace_path: string;
  children: ScanChild[];
  total: number;
}

export interface ScanStartedEvent extends SSEEventBase {
  event: "scan.started";
  started_at: string;
}

export interface ScanCompletedEvent extends SSEEventBase {
  event: "scan.completed";
  overall_score: number;
  pillar_scores: Partial<Record<string, number>>;
  top_action: Record<string, unknown> | null;
}

export interface ScanExitedEvent extends SSEEventBase {
  event: "scan.exited";
  source: "button" | "chat" | "idle_timeout";
}

export interface RepoQueuedEvent extends SSEEventBase {
  event: "repo.queued";
  repo_id: string;
}

export interface RepoScanStartedEvent extends SSEEventBase {
  event: "repo.scan.started";
  repo_id: string;
  started_at: string;
}

export interface RepoEvaluatorTickEvent extends SSEEventBase {
  event: "repo.evaluator.tick";
  repo_id: string;
  evaluator_id: string;
  progress_pct: number;
}

export interface RepoFindingSummary {
  rule_id: string;
  pillar: Pillar | string;
  severity: "info" | "warn" | "error";
  message: string;
}

export interface RepoFindingAddedEvent extends SSEEventBase {
  event: "repo.finding.added";
  repo_id: string;
  finding: RepoFindingSummary;
}

export interface RepoFindingCounts {
  warn: number;
  error: number;
  not_measured: number;
}

export interface RepoScanCompletedEvent extends SSEEventBase {
  event: "repo.scan.completed";
  repo_id: string;
  score: number;
  pillar_scores: Partial<Record<string, number>>;
  finding_counts: RepoFindingCounts;
  completed_at: string;
}

export interface RepoScanFailedEvent extends SSEEventBase {
  event: "repo.scan.failed";
  repo_id: string;
  error: string;
}

export interface WorkspaceScoreTickEvent extends SSEEventBase {
  event: "workspace.score.tick";
  overall_score: number;
  pillar_scores: Partial<Record<string, number>>;
  delta: number;
}

export interface PromptRequestedEvent extends SSEEventBase {
  event: "prompt.requested";
  prompt_id: string;
  blocking: boolean;
  payload: PromptPayload;
  default_action: PromptDefaultAction;
}

export interface PromptAnsweredEvent extends SSEEventBase {
  event: "prompt.answered";
  prompt_id: string;
  answer: PromptAnswer;
  source: "browser" | "default";
}

export interface PromptExpiredEvent extends SSEEventBase {
  event: "prompt.expired";
  prompt_id: string;
  default_action: PromptDefaultAction;
}

export interface LogLineEvent extends SSEEventBase {
  event: "log.line";
  repo_id: string | null;
  level: "debug" | "info" | "warn" | "error";
  message: string;
}

export type SSEEvent =
  | ScanQueuedEvent
  | ScanStartedEvent
  | ScanCompletedEvent
  | ScanExitedEvent
  | RepoQueuedEvent
  | RepoScanStartedEvent
  | RepoEvaluatorTickEvent
  | RepoFindingAddedEvent
  | RepoScanCompletedEvent
  | RepoScanFailedEvent
  | WorkspaceScoreTickEvent
  | PromptRequestedEvent
  | PromptAnsweredEvent
  | PromptExpiredEvent
  | LogLineEvent
  | import("./onboarding").OnboardingEvent;

// ---------------------------------------------------------------------
// Prompt persistence record (one line of prompts.jsonl)
// ---------------------------------------------------------------------

export interface PromptRecord {
  seq: number;
  event: "requested" | "answered" | "expired";
  prompt_id: string;
  at: string;
  payload?: PromptPayload | null;
  default_action?: PromptDefaultAction | null;
  blocking?: boolean | null;
  timeout_s?: number | null;
  answer?: PromptAnswer | null;
  source?: "browser" | "default" | null;
}

// ---------------------------------------------------------------------
// Snapshot — GET /api/scans/<id>/snapshot response shape
// ---------------------------------------------------------------------

export type WorkspaceScanStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "exited";

export interface WorkspaceScanSnapshot {
  scan_id: string;
  last_seq: number;
  workspace_path: string;
  status: WorkspaceScanStatus;
  started_at: string | null;
  completed_at: string | null;
  children: ScanChild[];
  repo_states: Record<string, "queued" | "scanning" | "completed" | "failed">;
  repo_scores: Record<string, number>;
  repo_finding_counts: Record<string, RepoFindingCounts>;
  overall_score: number | null;
  pillar_scores: Partial<Record<string, number>>;
  pending_prompts: PromptRecord[];
  default_used_for: string[];
  mode_exit_requested: boolean;
  exit_source: "button" | "chat" | "idle_timeout" | null;
}
