# Agent guide

Conventions for AI coding agents working in this repository.

## Canonical commands

- Install:        `npm install`
- Typecheck:      `npm run typecheck`
- Lint:           `npm run lint`
- Test:           `npm test`
- Dev server:     `npm run dev`
- Build:          `npm run build`
- Self-scan:      `agent-readiness scan . --fail-below 95`

## CI and the feedback loop

**CI is part of the feedback loop.** After you push or update a PR, **monitor GitHub Actions / workflow runs and check results**. When **CI fails**, read the logs, **fix the root cause**, and push follow-up commits. Do not stop while checks are red or ignore failing workflows.

## Source of truth

- `src/types/scan.ts` — TypeScript mirror of the
  `agent-readiness` Python scan envelope
  (`agent_readiness/live_scan/envelope.py`). Adding/renaming a field
  is a coordinated change with that module.
- `src/api/scanFetcher.ts` — the only place fetch is performed. Pages
  and providers go through it; do not call `fetch` directly from
  components.
- `src/api/ScanIndexProvider.tsx` / `src/api/WorkspaceScanProvider.tsx`
  — polling providers that hold all live state. New page-level state
  lives here, not in components.

## Do-not-touch

- The polling intervals (`pollMs` defaults). They are tuned to keep
  the dashboard responsive without thrashing the disk.
- The `INLINED` sentinel + `window.__SCAN_ENVELOPE__` mechanism in
  `scanFetcher.ts` — required for `file://` static reports to work.
- The `HashRouter` choice in `main.tsx` — `agent-readiness`'s static
  report rendering and GitHub Pages deploy both rely on it.

## Scope

This repo is the **visual layer** over `agent-readiness`'s on-disk
scan output. All scanning, aggregation, and persistence happen in the
scanner (Python). If you find yourself fetching from a network API or
computing scores on the client, you are likely in the wrong repo.
