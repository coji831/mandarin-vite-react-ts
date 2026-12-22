---
purpose: "Story 47-7: composition sanity — served mix against intended bands over fixture composed queues from the StudyQueueComposer."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-7: Composition sanity

**Status:** completed

## Requirement

**As an** admin, **I want** the served mix compared with the intended bands, **so that** a weighting bug shows up as data.

Composer: `apps/backend/src/modules/study/services/StudyQueueComposer.ts` (class at line 234). Open question: the Fast Casual composer owner is unconfirmed (Epics 35 and 38).

### Acceptance criteria

- [ ] Served mix computed over fixture composed queues.
- [ ] Served mix compared against intended bands; out-of-band mixes are reported.

### Rules

- No new event (clause 7).

## Verification

| Command                                             | Result                                                       |
| --------------------------------------------------- | ------------------------------------------------------------ |
| `npx vitest run apps/backend/src/modules/telemetry` | pass: 6 files, 68 tests (composition sanity: 11 tests)       |
| `npm run format:check`                              | pass                                                         |
| `npx prettier --check` on the touched files         | pass                                                         |
| `npm run lint`                                      | pass: 0 errors, 32 pre-existing warnings                     |
| `npm run lint:css --workspace=@mandarin/frontend`   | pass: 0 errors, 6 pre-existing warnings                      |
| `npm run build`                                     | pass (exit 0)                                                |
| `npm run typecheck --workspace=@mandarin/backend`   | pass (exit 0)                                                |
| `npm test` (changed scope)                          | pass (exit 0)                                                |
| Route or event-type change (`npm run test:full`)    | not applicable: no route and no `ActivityEvent` member added |

## Status

- Landed: pure function `computeCompositionSanity` in `apps/backend/src/modules/telemetry/services/compositionSanity.ts`.
  It sums served items per skill mode across composed-queue fixtures, compares the served share with
  intended bounds using integer percent arithmetic (the band allocator's rule), and reports
  `outOfBand` modes. Named constants: `PERCENT_SCALE`, `COMPOSITION_SKILL_MODES`, `COMPOSITION_EMPTY_VALUE`.
  Unit tests in `services/__tests__/compositionSanity.test.ts` cover the Fast Casual 80/20/0 band
  (edges inclusive, writing pinned to 0), the standard_hsk bands, cross-queue aggregation and empty input.
- Empty input returns 0 with `insufficient: true` and an empty `outOfBand`, never an error.
- Inputs are explicit fixture shapes (`ComposedQueueFixture`) with the bounds passed in. The module
  imports nothing from the study module (no cross-module import). Bounds come from
  `FAST_CASUAL_BAND_BOUNDS` and `STUDY_BAND_BOUNDS` in `@mandarin/shared-constants`.
- No new `ActivityEvent` member, no event write, no route (47-9). Not exported from the telemetry barrel,
  matching 47-4 to 47-6.
- Composer owner (finding): found by name in the code, not by a search gap. The band allocator
  `apps/backend/src/modules/study/services/band-allocator.ts` is the Epic 35 / 35-5 owner of the integer
  allocation. The fast_casual branch of `StudyQueueComposer.ts` (Epic 38 / Story 38-2) is the owner of the
  80/20/0 composition; its header names the 80/20/0 profile and `FAST_CASUAL_BAND_BOUNDS` as the Epic 38
  / 38-1 contract. The composition check reads fixtures and does not call the composer, so the owner
  question affects only which epic the fixtures stand for.
- Not done / limitations:
  - The check reads fixture counts only. It does not compose live queues; a live composer run is not part
    of this story.
  - The check reports the aggregate mix, not a per-queue mix. A per-queue report is not in the AC.
  - The post-pivot Fast Casual bounds (`FAST_CASUAL_POST_PIVOT_BAND_BOUNDS`) are not wired to a pivoted
    fixture here; the caller passes the bounds, so a post-pivot check needs only that argument.
