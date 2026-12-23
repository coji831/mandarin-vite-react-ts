---
purpose: "Story 48-7 - end-to-end suite across router, tone gate, both loops, writing, reader, pivot and bridge (AC1), the guest path (AC2), and the flag-off no-orphaned-rows proof (48-4 AC3)"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 48-7: End-to-end suite

**Status:** completed

## Requirement

**As a** platform owner, **I want** one suite that walks the whole learner chain on a seeded learner, **so that** a broken step fails the release gate instead of reaching a learner.

The chain: router, tone gate, both loops, writing, reader, pivot, bridge (binding AC1). The frontend already runs three end-to-end scripts through `apps/frontend/package.json` (`"e2e": "node e2e/writing-practice-320.e2e.mjs && node e2e/assistant-panel.e2e.mjs && node e2e/exam-prep.e2e.mjs"`), and `@vitest/browser-playwright` is a dev dependency (`apps/frontend/package.json:54`). The tool choice is made in this story and must come from those.

Architect decision (binding, 2026-12-23): the chain test is a backend integration test on the test branch; the browser leg runs the existing `e2e/` scripts; no new tool.

### Acceptance criteria

- [x] One suite traverses every step of the chain on a seeded learner and fails if any step is unreachable (AC1). `apps/backend/tests/integration/learner-chain-e2e.test.ts`: 8 step tests, 0 skipped.
- [x] The suite walks the guest path of the router, review and reader (AC2). Same file, last test: the router preview and the reader are 200 for a guest, the account-only routes are 401, and no personal row is written by the guest walk.
- [x] Turning each flag off returns the prior behaviour with no orphaned rows (48-4 AC3). `apps/backend/tests/integration/flag-off-orphan.test.ts`: four surfaces, each walked OFF (404, row counts unchanged), then ON as a positive control. Proving it required gating `POST /v1/progression/pivot-preview/acknowledge` with `month4_pivot_enabled` (architect decision, 2026-12-23; see the epic README Decisions).

### Rules

- A tool that is not in `package.json` is not added without the `add-a-gate` procedure.

## Chain steps covered

| Step               | Route(s) walked                                                                                                                                                        | Status and persisted effect asserted                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 router           | `GET /v1/goal-router/preview`, `POST /v1/goal-router/decisions`                                                                                                        | 200; `LearnerTrackHistory` row for `standard_hsk`                                                                                                    |
| 2 tone gate        | `GET /v1/tone-gate/drills`, `GET /v1/study/queue` (403 before), `POST /v1/tone-gate/attempts` per drill, `GET /v1/tone-gate/status`, `GET /v1/study/queue` (200 after) | 403 `TONE_GATE_REQUIRED` before, final attempt `passed`; `PhaseGate.toneGatePassed = true`                                                           |
| 3 standard loop    | `GET /v1/study/queue`, `GET /v1/review/items`, `POST /v1/review/result`                                                                                                | 200; `SrsCardState` rows > 0                                                                                                                         |
| 4 writing          | `POST /v1/study/handwriting/rate` (standard track)                                                                                                                     | 200; `SrsCardState` with `skillDimension = handwriting`                                                                                              |
| 5 fast casual loop | `POST /v1/goal-router/decisions` (switch), `GET /v1/study/queue`, `POST /v1/review/result`, `POST /v1/study/handwriting/rate`                                          | switch 200 with `previousTrack = standard_hsk`; queue 200; review 200; writing 403 `HANDWRITING_SUPPRESSED`; `LearnerTrackHistory` for `fast_casual` |
| 6 reader           | `GET /v1/readers/passages`, `GET /v1/readers/passages/:id`, `PUT /v1/readers/sessions/:id`, `POST /v1/readers/sessions/:id/complete`                                   | 200 each; `ReadingSession` at sentence 1, completed                                                                                                  |
| 7 pivot            | `GET /v1/progression/pivot-status`, `POST /v1/progression/pivot-preview/acknowledge`                                                                                   | 200; 204; `PhaseGate.pivotPreviewAcknowledgedAt` set                                                                                                 |
| 8 bridge           | `POST /v1/bridge/confirm` (from fast casual), `GET /v1/bridge/carryover`, `GET /v1/bridge/queue`, `POST /v1/bridge/items/:id/complete`                                 | 200 each; `PathTransitionEvent` fast_casual to standard_hsk; `BridgeQueueItem` `completed`                                                           |
| guest (AC2)        | router preview, router decision (401), review items and result (401), passages and detail (200), session PUT (401)                                                     | `srsCardState`, `readingSession`, `learnerTrackHistory`, `pathTransitionEvent` counts unchanged                                                      |

Gated surfaces (`writing_surface_enabled`, `guardrail_nudges_enabled`, `bridge_enabled`, `month4_pivot_enabled`) are ON for the learner walk. The flag-off proof is in `flag-off-orphan.test.ts`.

## Verification

| Command                                                                                                                                                                                                                                                                          | Result                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/learner-chain-e2e.test.ts` (apps/backend, test branch)                                                                                                                              | `Test Files 1 passed (1)`, `Tests 9 passed (9)`, 0 skipped (2026-12-23, before the pivot gate change; the final combined run is below) |
| `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/flag-off-orphan.test.ts tests/integration/learner-chain-e2e.test.ts tests/integration/release-flag-gated-surfaces.test.ts` (apps/backend, test branch, after the pivot gate change) | `Test Files 3 passed (3)`, `Tests 20 passed (20)`, 0 skipped                                                                           |
| `npx vitest run src/modules/progression` (apps/backend)                                                                                                                                                                                                                          | `Test Files 11 passed (11)`, `Tests 97 passed (97)` (includes the new acknowledge guard case)                                          |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, full suite)                                                                                                                                                                                                       | `Test Files 59 passed (59)`, `Tests 525 passed (525)`, 0 failed, 0 skipped (no skipped count printed)                                  |
| `npm run typecheck` (apps/backend)                                                                                                                                                                                                                                               | no errors printed (`tsc --noEmit`)                                                                                                     |
| `npm run lint` (apps/backend)                                                                                                                                                                                                                                                    | no errors printed (`eslint .`)                                                                                                         |
| `npm run db:test:run -- ../frontend/e2e/writing-practice-320.e2e.mjs` (apps/backend; the wrapper starts the dev server, the workspace `npm run e2e` does not)                                                                                                                    | `e2e writing-practice 320px: PASS`, exit 0                                                                                             |
| `npm run db:test:run -- ../frontend/e2e/assistant-panel.e2e.mjs` (apps/backend)                                                                                                                                                                                                  | `(a) happy path: PASS`, `(b) quota exhausted: PASS`, `(c) reconnect with Last-Event-ID: PASS`, `e2e assistant-panel: PASS`, exit 0     |
| `npm run db:test:run -- ../frontend/e2e/exam-prep.e2e.mjs` (apps/backend)                                                                                                                                                                                                        | `(a) picker, timed mock, keyboard answer, results: PASS`, `(b) autosubmit at zero: PASS`, exit 0                                       |
| `npm run test-storybook --workspace=@mandarin/frontend`                                                                                                                                                                                                                          | not run in this story: no frontend file changed, and it is not one of the three ACs                                                    |
| `npm run format:check` (root, 2026-12-23)                                                                                                                                                                                                                                        | `All matched files use Prettier code style!`                                                                                           |

The browser leg is UI smoke coverage. It does not walk the chain or the guest path; those are proven by the integration suite above.

## Status

- Commits: the 48-7 test commit and the docs commit on `epic-48-release-readiness`, and a gate commit for the pivot acknowledge route (SHA derived by `epic:close`).
- Close record, 2026-12-23 (epic 48 close, HEAD `fdb51e48`):
  - 48-7 walks the tone gate with `TONE_SCORER` stubbed; a real tone-gate pass is not claimed. Launch precondition (OPERATING): wire a production ToneScorer under epic 31-1 before any learner passes the gate.
  - NON-REQUIRED: no in-app link to `/learn/bridge/transition`; the owner names the link outside the epic. 48-7 covers the API.
- Not done / limitations:
  - **The production tone scorer is not configured.** `apps/backend/src/modules/speech-scoring/nest/speech-scoring.module.ts` binds `TONE_SCORER` to `NotConfiguredToneScorer` (M1; vendor wiring is Story 31-1, M2). A real learner cannot pass the tone gate on any environment until that is wired. The chain test overrides `TONE_SCORER` with a stub that returns a passing verdict; that is the only reason step 2 passes here. This is a launch gap for the owner, not closed by 48-7.
  - The orphan suite sets the tone-gate pass through a fixture `PhaseGate` row. The real pass route is walked in the chain suite.
  - The guest walk counts personal tables only. `ActivityEvent` writes are fire-and-forget, so counting them right after a learner step could race; they are excluded.
  - `POST /v1/readers/generate` (Gemini) is not walked; the reader step uses a seeded fixture passage. Gemini is mocked in both suites, no live quota spent.
  - Acknowledged pivot rows written before the 2026-12-23 gate are not orphans and are not backfilled.
  - The browser leg (three e2e scripts) passes but does not cover the router, review and reader guest path; that path is covered by the integration suite.
