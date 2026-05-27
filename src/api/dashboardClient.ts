// Thin POST/GET client for the bundled scan-and-view server's Bundle D
// JSON API. All endpoints are same-origin (the server hosts the SPA),
// so no auth or CORS. Each helper returns the parsed JSON body or
// throws a `DashboardApiError` carrying the HTTP status — the page can
// distinguish 404 (unknown prompt), 410 (scan exited), and 422
// (invalid answer body) from generic failures.

import type {
  PromptAnswer,
  WorkspaceScanSnapshot,
} from "@/types";

export class DashboardApiError extends Error {
  readonly status: number;
  readonly body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "DashboardApiError";
    this.status = status;
    this.body = body;
  }
}

async function _request(
  path: string,
  init: RequestInit,
  fetcher: typeof fetch = fetch,
): Promise<unknown> {
  const resp = await fetcher(path, init);
  const text = await resp.text();
  let body: unknown = text;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!resp.ok) {
    throw new DashboardApiError(
      `${init.method ?? "GET"} ${path} → ${resp.status}`,
      resp.status,
      body,
    );
  }
  return body;
}

export async function fetchSnapshot(
  scanId: string,
  fetcher?: typeof fetch,
): Promise<WorkspaceScanSnapshot> {
  return (await _request(
    `/api/scans/${encodeURIComponent(scanId)}/snapshot`,
    { method: "GET", headers: { Accept: "application/json" } },
    fetcher,
  )) as WorkspaceScanSnapshot;
}

export async function answerPrompt(
  scanId: string,
  promptId: string,
  answer: PromptAnswer,
  fetcher?: typeof fetch,
): Promise<{ accepted_at: string; seq: number; superseded: boolean }> {
  return (await _request(
    `/api/scans/${encodeURIComponent(scanId)}/prompts/${encodeURIComponent(promptId)}/answer`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    },
    fetcher,
  )) as { accepted_at: string; seq: number; superseded: boolean };
}

export async function exitDashboardMode(
  scanId: string,
  source: "button" | "chat" = "button",
  fetcher?: typeof fetch,
): Promise<{ exited_at: string }> {
  return (await _request(
    `/api/scans/${encodeURIComponent(scanId)}/exit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source }),
    },
    fetcher,
  )) as { exited_at: string };
}

export async function applyTopAction(
  scanId: string,
  runVerify: boolean,
  fetcher?: typeof fetch,
): Promise<{ applied: boolean; verified: boolean; output: string }> {
  return (await _request(
    `/api/scans/${encodeURIComponent(scanId)}/topaction/apply`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ run_verify: runVerify }),
    },
    fetcher,
  )) as { applied: boolean; verified: boolean; output: string };
}
