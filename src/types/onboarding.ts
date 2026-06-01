// Hand-written mirror of agent-readiness-insights-protocol v0.12.0
// dashboard module (onboarding section). Keep in sync with
// src/agent_readiness_insights_protocol/dashboard.py on every protocol
// bump. If protocol model fields change, this file MUST update.
//
// Schema is intentionally NOT regenerated from JSON schema here — the
// protocol package's export_schema.py only covers the Rule model. Once
// dashboard models land in the schema export, replace this file with
// generated types.

export type WorkspaceType = "single_repo" | "monorepo" | "workspace";

export type ClassificationConfidence = "high" | "medium" | "low";

export interface RepoCandidate {
  path: string;
  name: string;
  has_git: boolean;
  has_readme: boolean;
  has_pyproject: boolean;
  has_package_json: boolean;
  has_agents_md: boolean;
  size_kb: number;
  language_guess: string | null;
  last_commit: string | null;
}

export interface EnumerationResult {
  root: string;
  root_has_git: boolean;
  repos: RepoCandidate[];
  directories_walked: number;
  elapsed_ms: number;
}

export interface OnboardingClassification {
  suggested_type: WorkspaceType;
  confidence: ClassificationConfidence;
  rationale: string;
}

export interface InspectResult {
  enumeration: EnumerationResult;
  classification: OnboardingClassification;
}

export interface OnboardingSelection {
  type: WorkspaceType;
  selected_paths: string[];
  revision: number;
  committed_at: string; // ISO-8601
}

export interface OnboardingState {
  scan_id: string;
  committed_type: WorkspaceType;
  enumeration: EnumerationResult;
  classification: OnboardingClassification;
  selection: OnboardingSelection | null;
  created_at: string; // ISO-8601
}

// SSE events (mirror protocol dashboard.py Tasks 5-8).

interface _BaseOnboardingEvent {
  seq: number;
  at: string; // ISO-8601
}

export interface OnboardingEnumeratedEvent extends _BaseOnboardingEvent {
  event: "onboarding.enumerated";
  directories_walked: number;
  git_repos_found: number;
  root_has_git: boolean;
  repos: RepoCandidate[];
  elapsed_ms: number;
}

export interface OnboardingClassifiedEvent extends _BaseOnboardingEvent {
  event: "onboarding.classified";
  suggested_type: WorkspaceType;
  confidence: ClassificationConfidence;
  rationale: string;
}

export interface OnboardingCommittedEvent extends _BaseOnboardingEvent {
  event: "onboarding.committed";
  type: WorkspaceType;
  selected_paths: string[];
  revision: number;
}

export interface OnboardingReconfiguredEvent extends _BaseOnboardingEvent {
  event: "onboarding.reconfigured";
  previous_revision: number;
}

export type OnboardingEvent =
  | OnboardingEnumeratedEvent
  | OnboardingClassifiedEvent
  | OnboardingCommittedEvent
  | OnboardingReconfiguredEvent;

// Scan history index row (GET /api/scans).

export interface ScanIndexRow {
  scan_id: string;
  type: WorkspaceType;
  workspace_path: string;
  created_at: string; // ISO-8601
  status: "onboarding" | "running" | "completed" | "failed";
  repos_total: number;
  repos_selected: number;
}

export interface ScansIndexResponse {
  scans: ScanIndexRow[];
}

// Commit/reconfigure response shapes.

export interface CommitOnboardingResponse {
  status: "scanning";
  revision: number;
  next_url: string;
}

export interface ReconfigureResponse {
  status: "reconfigured";
  previous_revision: number;
  next_url: string;
}
