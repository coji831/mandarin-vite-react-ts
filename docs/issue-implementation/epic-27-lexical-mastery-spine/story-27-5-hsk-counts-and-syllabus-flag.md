---
purpose: "Implementation record for story 27.5 — new/cumulative HSK counts for two named syllabuses and the HSK_SYLLABUS flag"
status: completed
last-verified: 2026-12-16
type: story
---

# Implementation 27-5: HSK Counts and the Syllabus Flag

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-5-hsk-counts-and-syllabus-flag.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-5-hsk-counts-and-syllabus-flag.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, awaiting the commit gate".

> **Premise correction (recorded 2026-12-16, S-13).** The environment-only `HSK_SYLLABUS` flag has
> **no runtime consumer**; the runtime syllabus source of truth is the per-learner
> `PhaseGate.syllabusPreference` (`"2025"` only, Q3), which Epic 46 reads. The flag stays a
> module-load constant/default.

## Technical Scope

One module rewritten so a cumulative value cannot be summed again, both standards recorded side by side, and
one server-side flag resolved at module load.

**Files:**

- `packages/shared-constants/src/hsk-word-counts.js` — rewritten: `HSK_SYLLABUSES`, `DEFAULT_HSK_SYLLABUS`, `HSK_COUNTS`, six getters
- `packages/shared-constants/src/index.js` — update: the nine new exports
- `packages/shared-constants/src/index.d.ts` — update: declarations (the file previously omitted the HSK exports entirely)
- `packages/shared-constants/src/__tests__/hsk-word-counts.test.js` — **NEW**: 13 tests, every band
- `apps/backend/src/config/hsk.ts` — **NEW**: `HSK_SYLLABUS`, resolved once, fail-fast

## Implementation Details

`HSK_COUNTS` is level-indexed 0..9, and indices 7, 8 and 9 alias the 7–9 band, so `getCumulativeWordCount(9)`
works without a special case. The 2021 draft keeps its recorded cumulative series; its writing series is `null`
because the recorded 2021 table does not separate writing from recognition characters.

```js
HSK_COUNTS["2025"].words = [0, 300, 500, 1000, 2000, 3600, 5400, 11000, 11000, 11000];
HSK_COUNTS["2025"].recognitionChars = [0, 246, 371, 655, 1096, 1527, 1940, 3088, 3088, 3088];
HSK_COUNTS["2025"].writingChars = [0, 0, 100, 250, 400, 550, 700, 1200, 1200, 1200];
```

Every getter reads a recorded value; `getNew*` subtracts two recorded values. There is no code path that sums
a series, which is the defect this story removes.

## Architecture Integration

`@mandarin/shared-constants` exports the counts; `apps/backend/src/config/hsk.ts` resolves `HSK_SYLLABUS` from
the environment once, defaulting to `2025` and throwing on an unknown value. **No consumer exists in this epic**
— the module's comment records "constant-only until epic 46", which owns HSK exam-prep framing. The old
`HSK_WORD_COUNTS`/`HSK_CHAR_COUNTS` exports are gone; a repo-wide grep found no consumer, so nothing broke.

## Technical Challenges & Solutions

```
Problem: the 7-9 band has one syllabus value but the API accepts levels 7, 8 and 9.
Solution: alias indices 7, 8 and 9 to the band's cumulative value and keep one MAX_LEVEL guard, so no
caller needs a special case and no getter can walk past the array.
```

The subagent's first run returned `-11000` for `getNewWordCount(10)`; the guard now returns 0 for any level
outside 0..9, and the test suite pins it.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — static constants
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                    | Result                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `npm test` (`packages/shared-constants`) | 4 files / 25 tests pass (13 new)                                                                                          |
| Independent values                       | L6 words 5400, L9 11000; L6 chars 1940, L9 3088; writing 0/100/250/400/550/700/1200; L2 new words 200; 2021-draft L6 5456 |
| `npm run build`                          | exit 0                                                                                                                    |
| `npm run lint`                           | 0 errors                                                                                                                  |
| `npm run check:doc-links`                | 0 new breaks                                                                                                              |

**Primary-source outcome:** the syllabus PDF was not opened (image-only; not loadable in this environment). The
figures come from the secondary table recorded in the epic BR, whose row sums check out arithmetically. No claim
of primary verification is made here.
