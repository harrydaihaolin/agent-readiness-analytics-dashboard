# agent-readiness-analytics-dashboard

Visual layer for the **local progressive workspace scan** shipped in
[`agent-readiness`](../agent-readiness). React + TypeScript + Vite.

> **Note** — the SaaS tenant dashboard (pre-2026-05-25) has been replaced by
> this workspace-first rewrite. Tenant URLs (`/repos`, `/recommendations`)
> no longer exist.

## What it shows

- **Workspaces** — every workspace the local scanner knows about,
  ranked by overall score with mini-sparklines for the last few runs.
- **Workspace detail** — one workspace's progress and findings live,
  with a pillar radar (5 pillars including **Ontology**) and a repo
  table that updates as each child scan finishes.
- **Repo detail** — per-repo pillar scores + a score trend over the
  recorded scan history.
- **History** — past scans for a workspace.
- **Settings** — environment-variable knobs.

The dashboard is **read-only** and **local-first**. Scans are started
from the CLI:

```bash
agent-readiness scan-and-view ~/some/workspace
```

That command boots a local HTTP server, atomically writes the live
scan envelope under `~/.agent-readiness/scans/`, and opens this UI.

## Run it locally

```bash
npm install
npm run dev
# in another terminal:
agent-readiness scan-and-view ~/some/workspace --port 5173
```

Or build a static fixture set and open in any browser:

```bash
make dashboard-fixtures   # in the agent-readiness repo
npm run dev
```

## Build

```bash
npm run build      # → dist/
npm run preview    # serve dist/ locally
```

`agent-readiness` ships `dist/` inside its wheel so the CLI can serve
the dashboard without a separate install. See
`agent-readiness/scripts/check_dashboard_dist.py`.

## Data contract

The dashboard polls two JSON shapes:

- `/data/index.json` — `ScanIndex` (see `src/types/scan.ts`).
  Aggregated by the scanner from per-workspace `meta.json` files.
- `/data/scans/<scanId>/scan.json` — the `ScanEnvelope` for that
  workspace's live or latest scan.

Static reports (`agent-readiness render-report`) inline the envelope
into `index.html` via `window.__SCAN_ENVELOPE__` so the report works
under `file://`.

## Conventions

See `AGENTS.md` and `CLAUDE.md` for agent-facing conventions.
