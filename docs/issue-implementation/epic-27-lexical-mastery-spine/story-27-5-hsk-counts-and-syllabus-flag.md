---
purpose: "Implementation record for story 27.5 — new/cumulative HSK counts and the HSK_SYLLABUS flag"
status: planned
last-verified: 2026-12-13
type: story
---

# Implementation 27-5: HSK Counts and the Syllabus Flag

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-5-hsk-counts-and-syllabus-flag.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-5-hsk-counts-and-syllabus-flag.md)
> **Last Updated:** December 13, 2026
> **Status:** Planned

## Technical Scope

Replaces one frozen array with two named sets of new/cumulative pairs, so a cumulative value can never be
summed again. Adds the syllabus selector resolved from configuration at module load.

**Files:**

- `packages/shared-constants/src/hsk-word-counts.js` — update: two standards, new/cumulative fields, writing characters
- `packages/shared-constants/src/index.js`, `packages/shared-constants/src/index.d.ts` — update: exports
- `packages/shared-constants/src/__tests__/hsk-word-counts.test.ts` — **NEW**: one assertion per band
- `apps/backend/src/config/hsk.ts` — **NEW**: `HSK_SYLLABUS` resolution with fail-fast validation (location to confirm at build)

## Implementation Details

Not yet implemented. The two numbers that define the fix:

```text
today:  getCumulativeWordCount(6) === 17,034   // sums 2021 cumulative values as per-level
target: getCumulativeWordCount(6) === 5,400    // reads the 2025 cumulative field
        getCumulativeCharCount(9) === 3,088
```

## Architecture Integration

Exported from the shared-constants barrel. **No consumer exists in `apps/` today** — the story must name the
consumer it serves (candidate: epic 46's exam-prep framing) or record "constant only" in this doc before it
closes.

## Technical Challenges & Solutions

None of note — not yet implemented. The primary-source check for the syllabus PDF is an outcome to record,
not an assumption: the figures used here come from a secondary table whose row sums were verified in Phase 0.

### Doc Truth-Check

- [ ] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim)
- [ ] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [ ] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [ ] All relative markdown links resolve
- [ ] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

Planned: per-band tests for words, recognition characters and writing characters; default-flag and
invalid-flag tests; an import test that consumes every new export in both `index.js` and `index.d.ts`.
