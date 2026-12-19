---
purpose: "Story 39-2 — Passage payload: mode, pill eligibility, ordering"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-2: Passage payload: mode, pill eligibility, ordering

**Status:** completed

## Requirement

**As a** reader, **I want** the passage response to carry the render mode and per-token pill eligibility, **so that** the client never decides what to show from its own state.

The payload is built in the existing readers module; no second surface is added.

### Acceptance criteria

- [x] `PassageResponseData` carries `mode` from `resolveReaderMode` (39-1). Verify: payload test for each mode.
- [x] Each token carries `pillEligible`, true only when `isMastered` holds on `audio_spoken` evidence AND `mode` is `rolling_preview`. Verify: payload test that flips mastery between two reads.
- [x] Sentence `pinyin` is omitted from the payload when `mode` is `clean_hanzi`, not only hidden in CSS. Verify: payload test asserts the key is absent.
- [x] Pill ordering puts `Word.isFoundationalAnchor` tokens first; ordering only, no cap. Verify: ordering test.

### Rules

- Mastery is read through the shared `isMastered`; no local rule.
- The `mode` value is the server's decision; the client cannot override it.
- `Word.isFoundationalAnchor` is at `apps/backend/prisma/schema.prisma:534`.
- Repository query is unchanged; the identity gap (`readers-nest.controller.ts:120-127`) is recorded in the README, not fixed here.

## Verification

| Command                                                                   | Result                                                                                                                                                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run format:check` (row 1)                                            | pass                                                                                                                                                                                 |
| `npm run lint` (row 2)                                                    | pass, 0 errors; 30 warnings, none in the files this story touches                                                                                                                    |
| `npm run lint:css --workspace=@mandarin/frontend` (row 3)                 | pass, 0 errors (backend-only change)                                                                                                                                                 |
| `npm run build` (row 4)                                                   | pass                                                                                                                                                                                 |
| `npm run typecheck --workspace=@mandarin/backend`                         | pass                                                                                                                                                                                 |
| `npm test` (row 5)                                                        | pass                                                                                                                                                                                 |
| `npx vitest run` in `apps/backend` (full backend suite)                   | pass, 202 files, 2137 tests                                                                                                                                                          |
| `npx vitest run src/modules/readers tests/modules/readers`                | pass, 8 files, 116 tests: mode matrix (guest, null track, standard_hsk, fast_casual with and without mastery, pivot fixture), mastery flip, ordering, no ruby/rt keys, generate path |
| `npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts` | pass, 11 tests (readers SRS read gated by the guest guard; new optional-userId rows)                                                                                                 |
| `npm run check:commit-message` (row 21)                                   | run against the commit that lands this story; reported in the handoff                                                                                                                |

## Status

- Commits: none yet (the SHA is derived at close).
- Landed: `resolveReaderMode` drives `mode` on the passage response for `getPassage` and `generatePassage`; the mode is derived on every read with no cache key. `pillEligible` and `pillRank` on each served word; sentence `pinyin` removed in `clean_hanzi`. Query parameters on `GET /v1/readers/passages/:id` are rejected with 400 (no client-supplied mode). OpenAPI entry updated to match.
- Not done / limitations: word-level `pinyin` on `EnrichedWord` is still present in the `clean_hanzi` payload (the story scopes the omission to sentence-level pinyin; 39-4 decides whether a word-level omission is needed). `pillRank` is the ordering field: pills are ordered anchors first, then reading order, with no cap. The frontend `api.ts` type does not yet carry `mode` (consumed in 39-4). The known gap at `readers-nest.controller.ts:120-127` (`findPassages` identity predicate) is carried, not fixed.
