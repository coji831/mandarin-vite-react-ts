---
purpose: "Implementation record for story 27.2 — word as an SRS subject and the closed four-dimension set"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-2: Word as a Subject and the Four-Dimension Set

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-2-word-subject-four-dimensions.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-2-word-subject-four-dimensions.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, awaiting the commit gate".

## Technical Scope

The closed dimension set is declared once in shared constants and enforced at the service boundary; the
rating path carries a dimension from the caller to the widened key. No new table, no eager rows.

**Files:**

- `packages/shared-constants/src/srs.js` — **NEW**: `SKILL_DIMENSIONS`, `SKILL_DIMENSION_VALUES`, `SRS_ITEM_TYPES`, `isSkillDimension`
- `packages/shared-constants/src/index.js`, `src/index.d.ts` — update: exports
- `packages/shared-constants/src/__tests__/srs.test.js` — **NEW**: closed set, frozen-ness, `word` membership
- `apps/backend/src/modules/review/types/review.ts` — update: `RatingInput.skillDimension`, `SrsRecord.skillDimension`
- `apps/backend/src/modules/review/services/ReviewService.ts` — update: boundary validation, dimension through to read + write
- `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts` — update: 4 rating cases
- `apps/backend/tests/integration/srs-word-dimensions.test.ts` — **NEW**: opt-in DB proof (independence, four rows, duplicate `null`)
- `apps/backend/prisma/schema.prisma` — update: `"word"` in the `itemType`/`itemId` comments

## Implementation Details

```js
export const SKILL_DIMENSIONS = Object.freeze({
  AUDIO_SPOKEN: "audio_spoken",
  DIGITAL_RECOGNITION: "digital_recognition",
  HANDWRITING: "handwriting",
  GRAMMAR_USAGE: "grammar_usage",
});
```

`ReviewService.recordRating` rejects a value outside the set **before** any repository call, then threads
`skillDimension ?? null` into `findByUserAndItem` and `upsert`. An omitted dimension is `null` — the legacy row —
so the four existing item types behave exactly as before.

## Architecture Integration

`RatingInput` → `ReviewService.recordRating` → `ReviewRepository` (four-column key). The set lives in
`@mandarin/shared-constants` so epics 35/36/38 read the same strings as the API, and `SRS_ITEM_TYPES` names
`word` beside the four Phase-1 types.

**Deliberate AC amendment:** `"word"` is _not_ added to the `getReviewItems` SRS-prefetch list yet. That list
keys rows as `${itemType}:${itemId}`, which would collapse four dimension rows into one — a latent bug. The
list gains `"word"` in the story that builds word review items (27.8 / epic 35), together with a
dimension-aware key. Recorded here rather than shipped as a defect.

## Technical Challenges & Solutions

None of note. The boundary check mirrors the existing `rating`/`source` validation in the same method, so a
bad dimension fails with the same error shape and never reaches Prisma.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `SrsCardState`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                                | Result                                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npx vitest run src/modules/review`                  | 3 files / 32 tests pass (4 new rating cases)                                                                             |
| `npm test` (`packages/shared-constants`)             | 2 files / 9 tests pass                                                                                                   |
| `RUN_DB_WRITE_TESTS=1 … srs-word-dimensions.test.ts` | 3/3 pass — recognition untouched by an audio rating, four rows coexist, duplicate `null` → P2002; synthetic rows deleted |
| `npm run build`                                      | exit 0                                                                                                                   |
| `npm run lint`                                       | 0 errors                                                                                                                 |

The DB proof is opt-in (`RUN_DB_WRITE_TESTS=1`) because the integration helper forbids pointing write tests at
the dev database; it ran once against the dev database under a synthetic userId and cleaned up.
