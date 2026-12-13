---
purpose: "Implementation record for story 27.8 — the reader known-word re-point onto the recognition projection"
status: planned
last-verified: 2026-12-13
type: story
---

# Implementation 27-8: Reader Known-Word Re-Point

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-8-reader-known-word-repoint.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-8-reader-known-word-repoint.md)
> **Last Updated:** December 13, 2026
> **Status:** Planned

## Technical Scope

Two readers adopt one definition of "known": the recognition projection, with the derived HSK level kept as
an explicit cold-start fallback. Thresholds and copy are untouched.

**Files:**

- `apps/backend/src/modules/progression/services/ProgressionService.ts` — update: `computeKnownWordRatio` reads the projection
- `apps/backend/src/modules/readers/services/ReadersService.ts` — update: `computeKnownWordIds` reads the projection, fallback labelled
- `apps/backend/src/modules/progression/services/__tests__/ProgressionService.test.ts` — update: real-writer gate cases
- `apps/backend/tests/integration/reader-gate-parity.test.ts` — **NEW**: library and gate agree on one passage

## Implementation Details

Not yet implemented. The rule the fallback must state:

```text
learner has recognition rows  → answer from the projection
learner has none              → answer from getUserKnownLevel (derived), explicitly labelled
```

## Architecture Integration

`ProgressionService` (gate) and `ReadersService` (library) both resolve characters to `Character` rows; after
27.4 the projection is the only writable source, so both can read it without a second truth. `ReadersService`
currently marks a segment known by static HSK level (`segmenterService.getWordHskLevel`).

## Technical Challenges & Solutions

None of note — not yet implemented. This is the one story that can change a shipped gate's answer, so it runs
after the projection is proven and in the same commit as the Phase-3 regression suite.

### Doc Truth-Check

- [ ] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim)
- [ ] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [ ] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [ ] All relative markdown links resolve
- [ ] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

Planned: with-rows and without-rows tests naming which definition answered; gate tests with the real writer;
parity test across library and gate; full backend suite plus the Phase-3 slice.
