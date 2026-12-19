---
purpose: "Story 40-6 — Reader pivot wiring (backend acknowledgment slice and the reader preview)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 40-6: Reader pivot wiring

**Status:** completed (backend acknowledgment slice and the frontend reader wiring both landed)

## Requirement

**As a** learner who has pivoted, **I want** the reader to default to clean hànzi with a preview first, **so that** my streak is not broken without warning.

### Acceptance criteria

- [x] The reader consumes `GET /v1/progression/pivot-status` (`usePivotStatus`, via `pivotStatusService`) to gate the preview. The client does not call `resolveReaderMode` or pass `pivotReached` itself: the server resolves the mode from the same pivot state on the passage request (the Rules section forbids a client-side mode decision). Reworded from the original "passes `pivotReached` to `resolveReaderMode`" for that reason.
- [x] After the pivot, the default mode is `clean_hanzi`. The server resolves it; after the learner confirms, the page reloads the passage so the mode is the server's answer.
- [x] Before the default changes, the learner sees a preview of clean-hànzi mode (peek tier, `PivotPreviewPanel`). The preview alone does not change the default: "Not yet" dismisses for this view and writes nothing.
- [x] Per-token tap-to-reveal works in `clean_hanzi`. The tap handler is unchanged; the reveal log is added beside it (`useRecordReveal`).
- [x] While the status loads, and on error or offline, the reader renders pre-pivot. A guest is never asked for status.

### Rules

- The client never switches mode on its own. The server status is the only source.
- Design: peek tier with `RadioGroup` or `Switch`, `Card` and `Button` (see the README design note).

## Verification

| Command                                            | Result                                                                                                                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full` (apps/backend)                 | pass: 224 files, 2383 tests (includes the acknowledgment, set-once repository, eligible-but-unacknowledged reader signal, 120-day and OpenAPI tests)                                |
| `npx vitest run` (packages/shared-constants)       | pass: 10 files, 99 tests (includes the `progressionPivotPreviewAcknowledge` JS and `.d.ts` parity checks)                                                                           |
| `npm run typecheck --workspace=@mandarin/backend`  | pass (0 errors)                                                                                                                                                                     |
| `npm run build`                                    | pass                                                                                                                                                                                |
| `npm run lint`                                     | pass: 0 errors (30 pre-existing warnings in files this story did not touch)                                                                                                         |
| `npm run lint:css --workspace=@mandarin/frontend`  | pass: 0 errors (6 pre-existing warnings, frontend untouched)                                                                                                                        |
| `npm run format:check`                             | fail on `docs/epics/epic-40/story-40-5-pivot-status-readiness.md` only: the file fails prettier at HEAD (pre-existing, not touched here); every file this story changed passes      |
| `npm run check:commit-message` (gate 21)           | run after the story commit lands                                                                                                                                                    |
| `npm run test:full --workspace=@mandarin/frontend` | pass: 240 files, 1868 tests (includes the new pivot service, hook, panel, reveal and ReadersPage pivot tests; the AuthContext phaseGateEviction timing test did not flake this run) |
| `npm run build`                                    | pass (frontend `tsc -b` and `vite build` included)                                                                                                                                  |
| `npm run lint`                                     | pass: 0 errors (30 warnings; `ReadersPage.tsx` carries an unused `Box` import that predates this story)                                                                             |
| `npm run lint:css --workspace=@mandarin/frontend`  | pass: 0 errors (6 pre-existing warnings)                                                                                                                                            |
| `npm run design-audit`                             | no finding in any file this story touched; the repo-wide error count is pre-existing                                                                                                |
| `npx vitest run` on readers + ReadersPage pivot    | pass: 27 readers files, plus the pivot page test (6 tests)                                                                                                                          |

Migration: `apps/backend/prisma/migrations/20261220120000_add_pivot_preview_acknowledged_at/migration.sql`
(additive, one nullable column). **Not applied to any remote or shared database.** Only `prisma generate` was run
locally; the migration is hand-written, as the Epic 29 migrations are, because `prisma migrate dev` refuses this repo.

## Status

- **Status:** completed. Backend acknowledgment slice (earlier commit) and the frontend reader wiring (this commit) both landed.
- Frontend landed:
  - `services/pivotStatusService.ts`: `fetchPivotStatus` (GET) and `acknowledgePivotPreview` (POST, no body).
  - `services/wordLookupService.ts`: `recordWordReveal` (POST `/reveal` with `surface: "reader"`), best-effort: it never rejects.
  - `hooks/usePivotStatus.ts`: `idle | loading | ready | error`; `pivoted` and `needsPreview` are true only when ready. Confirm
    acknowledges, then refreshes the status; a failed confirm stays pre-pivot.
  - `hooks/useRecordReveal.ts`: logs one reveal per known `wordId`, called from `WordPopover`. The tap handler is unchanged.
  - `components/PivotPreviewPanel.tsx`: spine `Card`, `Button` primary "Switch to clean hànzi", `Button` ghost "Not yet", and the
    status error with a `Button` secondary retry. Imported from `@coji831/spine-react` at the call site.
  - `pages/learn/readers/ReadersPage.tsx`: the reading route gates the panel; confirm reloads the passage; dismiss is page-local state.
- Known flake: `AuthContext.phaseGateEviction` (timing-sensitive under parallel runs) did not fail in this run. Not changed.
- Commits: the story commit on branch `epic-40-rolling-lag-pivot`, subject `feat(epic-40): add pivot preview acknowledgment`
  (SHA derived at epic close).
- Decision: the acknowledgment step was added under the recommended option 1 (owner delegated, 2026-12-20). Reason: the
  server resolves the reader mode on the passage request, so once the pivot fires the server returns `clean_hanzi`
  immediately and a client preview could not show the change first. Making the pivot effective only after the learner
  acknowledges the preview lets the preview happen while the server still resolves pre-pivot.
- What landed:
  - `PhaseGate.pivotPreviewAcknowledgedAt` (nullable timestamp) and its migration (not applied remotely).
  - `POST /v1/progression/pivot-preview/acknowledge` (`requireAuth`, guest 401, 204 no body). The timestamp is set once
    (`updateMany` with `pivotPreviewAcknowledgedAt: null`); a repeat call writes nothing. `ROUTE_PATTERNS.progressionPivotPreviewAcknowledge`
    in JS, `.d.ts` and the parity test; OpenAPI path with 204, 401 and 500.
  - `GET /v1/progression/pivot-status` adds `eligible` (track and mastered count) and `acknowledged` (timestamp present).
    `pivoted` is now `eligible && acknowledged`. OpenAPI schema and the route count (75 to 76) updated in the header and the two sibling contract tests.
  - The reader signal (`PIVOT_SIGNAL`) and the study queue band flag both read `pivoted` through `isPivotReached`, so they
    switch only after acknowledgment. `ReadersService` is unchanged.
  - Tests: acknowledge idempotency (repository and service), guest 401 (the handler carries `RequireAuthGuard`, and a token-less request is rejected in `pivot-preview-acknowledge.guard.test.ts`), eligible
    but unacknowledged keeps the reader pre-pivot, acknowledgment switches the reader signal, a 120-day run keeps an
    unacknowledged learner not pivoted.
- Not done / limitations:
  - Frontend AC (reader consumes `pivot-status`, preview tier, default `clean_hanzi` after pivot, pre-pivot while loading or on error) is not in this backend commit.
  - The migration is not applied to any database by this story. The remote and shared databases still need it applied through the normal release path.
  - Prettier fails on the story 40-5 doc at HEAD; left for that story's owner.
