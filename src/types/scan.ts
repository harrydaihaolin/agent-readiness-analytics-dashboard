// Mirror of agent-readiness Plan 1 Task 3 envelope schema.
// Any change to the Python envelope shape must be reflected here.

export const PILLARS = [
  "cognitive_load",
  "feedback",
  "flow",
  "safety",
  "ontology",
  "coordination", // deprecated alias of ontology — kept for back-compat
] as const;
export type Pillar = (typeof PILLARS)[number];

export type ScanStatus = "in_progress" | "completed" | "failed" | "cancelled";

export interface ScanProgress {
  completed: number;
  total: number;
  in_flight: string[];
  eta_minutes?: number;
  eta_confidence?: "high" | "low";
}

export interface TopAction {
  scope: "workspace" | "child";
  child_path: string | null;
  check_id: string;
  pillar: Pillar;
  severity: "info" | "warn" | "error";
  message: string;
  action: Record<string, unknown> | null;
  verify: Record<string, unknown> | null;
}

export interface ChildReadiness {
  path: string;
  overall_score: number;
  pillar_scores: Partial<Record<Pillar, number>>;
  safety_cap_applied: unknown | null;
  top_action: TopAction | null;
}

export interface CoordinationFinding {
  check_id: string;
  pillar: Pillar;
  message: string;
  severity: "info" | "warn" | "error";
  action: Record<string, unknown> | null;
  verify: Record<string, unknown> | null;
}

export interface ScanEnvelope {
  schema: 1;
  status: ScanStatus;
  progress: ScanProgress;
  started_at: string;
  completed_at: string | null;
  repo_path: string;
  overall_score: number | null;
  pillar_scores: Partial<Record<Pillar, number>>;
  children: ChildReadiness[];
  coordination_findings: CoordinationFinding[];
  top_action: TopAction | null;
  stats: {
    scan_duration_ms: number | null;
    children_failed_paths: string[];
    failure_reason?: string;
  };
  safety_caps_applied: unknown[];
}

// Top-level index — produced by Plan 1's CLI (writes to
// ~/.agent-readiness/scans/*/meta.json aggregated into public/data/index.json
// by `make dashboard-fixtures`).
export interface WorkspaceSummary {
  scan_id: string; // workspace_hash, e.g. "mle-a3f2c1"
  workspace_path: string;
  overall_score: number | null;
  status: ScanStatus;
  completed_at: string | null;
  repo_count: number | null;
  trend_points: number[]; // last 10 overall scores, oldest-first
  delta?: number; // overall - prior_overall, when 2+ points exist
}

export interface ActiveScanSummary {
  scan_id: string;
  workspace_path: string;
  dashboard_url: string;
  progress: ScanProgress;
  log_file: string;
}

export interface ScanIndex {
  schema: 1;
  generated_at: string;
  workspaces: WorkspaceSummary[];
  active: ActiveScanSummary[];
}
