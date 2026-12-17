---
purpose: "Story 31-3 — scoring POST idempotency (M1): ToneGateAttempt result-only store keyed by Idempotency-Key — same key returns stored result with no second scoring call and no second quota charge (own counter) (F-08)"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 31-3: Scoring POST Idempotency

**Status:** completed — M1

## Requirement

**As a** learner, **I want** a retried scoring request to return the first result, **so that** a
network retry never triggers a second vendor call or a second quota charge (F-08).

### Acceptance criteria

- [x] The scoring POST requires an idempotency key; a replay with the same key returns the stored
      result with **no second scoring call** and **no second quota charge** (call-count and
      quota-charge assertions).
- [x] Concurrent duplicate requests with the same key do not produce two scoring calls (single-flight
      or equivalent); verified by test.
- [x] A missing idempotency key is rejected before any scoring call (400, no vendor call, no quota
      charge).
- [x] Only the score result is stored against the key — never audio (F-02); storage is bounded and
      non-audio.
- [x] Quota charge-once is 31's own — the guest attempt counter counts scored `ToneGateAttempt` rows
      only, so a replay never adds a scored attempt or a second quota charge; the `ToneGateAttempt`
      store is result-only (never audio), keyed by a unique idempotency key, and bounded.

### Rules

- **No Epic 34 dependency:** charge-once is 31's own `ToneGateAttempt` store — no `IAIQuota`,
  `AICallLog` or breaker.
- **M1 fixture scorer:** idempotency is built and tested against the scoring seam contract (31-2)
  with the fixture scorer; vendor wiring is M2 (31-1).
- Endpoint already declared by 31-2 (`toneGateAttempts`); no new route.

## Verification

| Command                                                                                                                                                               | Result                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Replay test: same key → stored result, 1 scoring call, 1 stored row (charge-once)                                                                                     | passed — `speaking-attempts-nest.controller.test.ts` (HTTP replay), `ScoringIdempotencyService.test.ts`, `SpeakingAttemptsService.test.ts` |
| Concurrent-duplicate (single-flight) test; missing/blank-key rejection test; owner-mismatch conflict test (including the P2002 re-read path and the initiator result) | passed — `ScoringIdempotencyService.test.ts`, `speaking-attempts-nest.controller.test.ts`                                                  |
| Result-only store: no audio/f0 columns or values; migration additive-only                                                                                             | passed — `ScoringAttemptRepository.test.ts`, `SpeakingAttemptsService.test.ts`, `tone-gate-attempt-migration.test.ts`                      |
| `cd apps/backend && npx prisma generate`                                                                                                                              | passed — Prisma Client v7.8.0 generated (`ToneGateAttempt` in `@prisma/client` types)                                                      |
| `cd apps/backend && npx vitest run src/modules/speech-scoring src/modules/tone-gate`                                                                                  | passed — 13 files, 114 tests                                                                                                               |
| Node 24: `node.exe ..\..\node_modules\vitest\vitest.mjs run src/modules/speech-scoring src/modules/tone-gate` (from `apps/backend`)                                   | passed — 13 files, 114 tests                                                                                                               |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                     | passed                                                                                                                                     |
| `npm run lint --workspace=@mandarin/backend`                                                                                                                          | passed                                                                                                                                     |
| `npm run check:doc-links`                                                                                                                                             | passed                                                                                                                                     |
| `npm run format:check:changed`                                                                                                                                        | passed after Prettier on the changed files                                                                                                 |

## Status

- Commits: pending — governor commits
- Not done / limitations: guest identity (signed guest-identity cookie) and the guest attempt budget
  counter (31-5 — the controller's guest `ownerKey` is a `"guest"` placeholder until then; the counter
  will derive from stored `ToneGateAttempt` rows); gate scoring orchestrator
  `POST /v1/tone-gate/attempts` (31-4); vendor scorer wiring (31-1 / M2). **Multi-instance
  idempotency (M1 limitation):** the in-process single-flight map covers concurrent duplicates in one
  backend process; across multiple backend instances the unique `idempotencyKey` index is the guard —
  the losing instance hits `P2002` and re-reads the winner's row (owner-checked, no second store). A
  duplicate scoring call that races across separate instances is a documented M1 multi-instance
  limitation, not a stored-data bug. The same applies to the Story 31-5 one-score-per-drill guard:
  its per-`(ownerKey, drillId)` mutex is in-process, so a cross-instance concurrent repeat of the
  same drill with distinct idempotency keys is likewise an M1 multi-instance limitation.
