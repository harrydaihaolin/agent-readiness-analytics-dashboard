import type {
  CommitOnboardingResponse,
  OnboardingState,
  ReconfigureResponse,
  ScansIndexResponse,
  WorkspaceType,
} from "@/types/onboarding";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

type Fetcher = typeof fetch;

async function _jsonOrThrow<T>(resp: Response, label: string): Promise<T> {
  if (!resp.ok) {
    let body: unknown = null;
    try {
      body = await resp.json();
    } catch {
      // ignore — fall through to status-only error
    }
    const detail =
      body && typeof body === "object" && "error" in body
        ? (body as { error: string }).error
        : resp.statusText;
    throw new Error(`${label} failed with ${resp.status}: ${detail}`);
  }
  return (await resp.json()) as T;
}

export async function fetchOnboardingState(
  scanId: string,
  fetcher: Fetcher = fetch,
): Promise<OnboardingState> {
  const resp = await fetcher(`/api/scans/${scanId}/onboarding`, {
    headers: JSON_HEADERS,
  });
  return _jsonOrThrow<OnboardingState>(resp, "GET /api/scans/<id>/onboarding");
}

export async function postOnboardingCommit(
  scanId: string,
  body: { type: WorkspaceType; selected_paths: string[] },
  fetcher: Fetcher = fetch,
): Promise<CommitOnboardingResponse> {
  const resp = await fetcher(`/api/scans/${scanId}/onboarding/commit`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
  return _jsonOrThrow<CommitOnboardingResponse>(resp, "POST onboarding/commit");
}

export async function postReconfigure(
  scanId: string,
  fetcher: Fetcher = fetch,
): Promise<ReconfigureResponse> {
  const resp = await fetcher(`/api/scans/${scanId}/reconfigure`, {
    method: "POST",
    headers: JSON_HEADERS,
  });
  return _jsonOrThrow<ReconfigureResponse>(resp, "POST reconfigure");
}

export async function fetchScans(
  fetcher: Fetcher = fetch,
): Promise<ScansIndexResponse> {
  const resp = await fetcher("/api/scans", { headers: JSON_HEADERS });
  return _jsonOrThrow<ScansIndexResponse>(resp, "GET /api/scans");
}

export interface IntentRequest {
  action: "start" | "stop";
  path?: string;
  scan_id?: string;
}

export interface ScanIntent {
  id: string;
  action: "start" | "stop";
  status: "pending" | "claimed" | "done" | "failed";
}

export async function postIntent(
  body: IntentRequest,
  fetcher: Fetcher = fetch,
): Promise<ScanIntent> {
  const resp = await fetcher("/api/intents", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
  return _jsonOrThrow<ScanIntent>(resp, "POST /api/intents");
}
