---
purpose: "Story 41-5 — Bridge item complete route and BRIDGE_TIER_LOCKED lock (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-5: Complete route and tier lock

**Status:** completed

## Requirement

**As a** learner, **I want** a locked writing item to refuse completion until its recognition passes, **so that** the lock is enforced, not only displayed.

### Acceptance criteria

- [x] `POST /v1/bridge/items/{bridge_item_id}/complete` is added to `ROUTE_PATTERNS` as `bridgeItemComplete`.
- [x] AC8: a request for a Tier 2 item whose `unlock_status` is `locked_pending_recognition` returns 409 with error `BRIDGE_TIER_LOCKED` (API contract test).
- [x] An unlocked item completes and its `unlock_status` becomes `completed`.

### Rules

- The lock clears when the item's `digital_recognition` row has `studyCount > 0` (README decision).
- The error code is exactly `BRIDGE_TIER_LOCKED` (F-08).

## Verification

| Command                                                            | Result                                                                                                                                                                            |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/bridge src/nest/guards` (apps/backend) | pass: 9 files, 84 tests. AC8 contract: 409 `BRIDGE_TIER_LOCKED`; guest `{ item: null }`; 400 bad id; 404; 500; service lock branches (`getStudiedSet` over `digital_recognition`) |
| `npm run format:check`                                             | pass                                                                                                                                                                              |
| `npm run lint`                                                     | pass (0 errors, 30 pre-existing warnings)                                                                                                                                         |
| `npm run typecheck --workspace=@mandarin/backend`                  | pass (exit 0)                                                                                                                                                                     |
| `npm run build`                                                    | pass (exit 0)                                                                                                                                                                     |
| `npm test` (changed scope)                                         | pass: 3 files, 82 tests                                                                                                                                                           |
| `npm run test:full` (route change, so the full suite runs)         | pass (exit 0; 244 files, 1914 tests)                                                                                                                                              |

## Status

- Commits: the story commit `feat(epic-41): add complete route with tier lock` (SHA derived by `epic:close`).
- Landed: `POST /v1/bridge/items/:bridge_item_id/complete` (`bridgeItemComplete` in `ROUTE_PATTERNS`,
  `OptionalAuthGuard`). `BridgeItemCompleteService` scopes the item to the caller, refuses a locked Tier 2
  item with 409 `BRIDGE_TIER_LOCKED` unless `digital_recognition` `studyCount > 0` for that character
  (read through the shared `getStudiedSet`), and otherwise sets `unlock_status` to `completed`. Guest
  gets `{ item: null }` with no write. New optional-auth allowlist row in
  `apps/backend/src/nest/guards/__tests__/optional-auth-coverage.test.ts`, recorded for review.
- Not done / limitations: no `openapi.yaml` row (41-4 precedent). The schema and migrations are unchanged.
  The BOM issue in `20260626000000_add_radical_progress/migration.sql` is untouched.
- Deviations from the story's expectations: (1) the path parameter uses Nest/Express `:bridge_item_id`
  syntax, matching the `ROUTE_PATTERNS` convention, rather than the `{bridge_item_id}` OpenAPI spelling in
  the README; (2) a stored `locked_pending_recognition` is re-checked against live `digital_recognition`
  rows, so a passing recognition clears the lock at complete time and no unlock job is needed. This applies
  the recorded decision and adds no local rule; (3) the epic README story table still reads `planned` for
  41-4 and 41-5, which `epic:close` updates.
