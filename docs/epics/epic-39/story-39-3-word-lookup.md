---
purpose: "Story 39-3 — Word lookup and save dimension"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-3: Word lookup and save dimension

**As a** reader, **I want** a tapped word to return its pinyin, tone numbers and gloss with the right save dimension, **so that** one tap saves it to the review queue for the skill I am training.

The save dimension is decided on the server from the learner's track, so the client cannot pick it.

## Acceptance criteria

- [ ] `GET /v1/readers/words/:glyph` returns `{ glyph, pinyin, toneNumbers, gloss, saveDimension }`. Verify: contract test.
- [ ] `saveDimension` is `digital_recognition` on `standard_hsk`, `audio_spoken` on `fast_casual`, `null` for a guest; a client-supplied value is ignored. Verify: three-track test.
- [ ] `ROUTE_PATTERNS` gains the words route in the same commit. Verify: grep.
- [ ] `POST /v1/review/result` accepts `itemType: "word"` with `skillDimension` from the lookup, confirmed by test; otherwise a thin readers route delegates to the review write service with no second store. Verify: save-path test.

## Rules

- Route constant: `packages/shared-constants/src/index.js` (readers block, `:60-67`).
- Save write: `apps/backend/src/modules/review/nest/review-nest.controller.ts:169`; skill dimensions from `packages/shared-constants/src/srs.js:14-22`.
- Reader saves use only `audio_spoken` and `digital_recognition`.

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending.
