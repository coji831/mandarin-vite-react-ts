---
purpose: "Story 40-4 — Pinyin reveal event through the activity writer (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 40-4: Reveal event through the activity writer

**Status:** completed

## Requirement

**As the** product team, **I want** each Pinyin reveal tap logged as `pinyin_reveal_logged`, **so that** Epic 47 can read the churn-leading indicator.

Epic 32's single writer does the write; this story adds no second path.

### Acceptance criteria

- [x] `pinyin_reveal_logged` is written through `ActivityService` (`apps/backend/src/modules/activity/services/ActivityService.ts`), the single writer from Epic 32.
- [x] No new Zod payload is added: the union and the schema already carry it (`packages/shared-types/src/index.ts`, `PinyinRevealLoggedPayload` lines 505-511; `apps/backend/src/modules/activity/schemas/activity-event.schema.ts:234`).
- [x] One event per reveal tap, with a server-time anchor.

### Rules

- Use the smallest existing write path that accepts the event. Add a route only if none does, and then add it to `ROUTE_PATTERNS` in the same commit.

### Path chosen

No existing endpoint carries a reveal tap. `GET /v1/readers/words/:glyph` is the tap-to-reveal lookup, but it is a read and must not write. The smallest path is one new route, `POST /v1/readers/words/:wordId/reveal`, modelled on the Story 39-3 save route:

- `requireAuth` (a reveal is keyed to a learner; a guest has no `userId`, so `ActivityService.record` would drop it).
- Body `{ surface }` only; `itemId` is the tapped word id from the path.
- The controller calls `ActivityService.record` (injected through `ActivityModule`), so `ReadersService` and its constructor are unchanged.
- Returns 204 and is best-effort: a failed write is logged and the reveal still succeeds.
- Added to `ROUTE_PATTERNS.readersWordReveal` and the OpenAPI document in the same commit.

The taxonomy-only emitter scan gets one narrow allowlist entry (Epic 40 emitter file, `pinyin_reveal_logged` only).

## Verification

| Command                                                                            | Result                                                                                                                                                                    |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run` (apps/backend, readers + activity + guards + goal-router + study) | pass: 53 files, 563 tests (includes the new reveal unit, HTTP and OpenAPI tests and the schema required-field test)                                                       |
| `npm run format:check`                                                             | pass                                                                                                                                                                      |
| `npm run lint`                                                                     | pass: 0 errors (30 pre-existing warnings in untouched files)                                                                                                              |
| `npm run lint:css --workspace=@mandarin/frontend`                                  | pass: 0 errors (6 pre-existing warnings, frontend untouched)                                                                                                              |
| `npm run build`                                                                    | pass                                                                                                                                                                      |
| `npm run typecheck --workspace=@mandarin/backend`                                  | pass                                                                                                                                                                      |
| `npm test`                                                                         | pass (shared-utils 82 tests; changed-scope)                                                                                                                               |
| `npm run test:full` (apps/backend)                                                 | pass: 218 files, 2335 tests                                                                                                                                               |
| `npm run test:full` (apps/frontend)                                                | 1 failure in `AuthContext.phaseGateEviction` under the parallel run; passes in isolation (2/2). Frontend untouched by this story; the test is timing-sensitive under load |

## Status

- Commits: one commit for this story (SHA derived at epic close).
- Not done / limitations: none for the word-id check (fixed in `fix(epic-40): reject reveal for unknown word id`: an unknown id answers 404 NOT_FOUND and logs nothing). The frontend call from the reader is Story 40-6, not this story.
