# Story 55-7: Handwriting self-grade with subset guard (backend)

**Status:** completed

## Requirement

**As a** learner writing a character with no stroke data, **I want** to grade my own writing, **so that** practice is
not blocked by missing data.

### Acceptance criteria

- [x] The handwriting rating accepts a self-grade for a subset character that has no stroke data (verify: rating test).
- [x] A character outside the writing list is rejected with the existing `INVALID_SYLLABUS_OR_SUBSET` error (verify:
      `HandwritingRatingService` test).
- [x] A character inside the list with stroke data keeps the stroke check path (verify: existing handwriting tests).

### Rules

- The subset guard reads `Character.isHskHandwritingSubset` (`apps/backend/src/modules/review/services/HandwritingRatingService.ts`);
  it is the same flag S1 expands.
- Stroke coverage for the 102-character list is an open item (owner/content); the self-grade covers the gap.

## Verification

| Command                                                                 | Result                                                                      |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `npx vitest run src/modules/review` (in `apps/backend`)                 | 17 files, 227 tests pass (includes the new self-grade cases for both modes) |
| `npm run test` (in `apps/backend`, changed scope)                       | 2 files, 16 tests pass                                                      |
| `npm run typecheck` (in `apps/backend`)                                 | pass (`tsc --noEmit`)                                                       |
| `npm run format:check`, `npm run build`, `npm run check:commit-message` | pass                                                                        |
| `npm run lint`                                                          | 0 errors, 33 warnings (pre-existing)                                        |
| `npm run check`                                                         | 14 of 14 gates pass                                                         |

## Status

- Commits: the S7 commit adds self-grade tests for both modes (service and HTTP) for a subset character with no stroke
  data; the rating contract (self_grade for both modes, subset guard on `isHskHandwritingSubset`, 422
  `INVALID_SYLLABUS_OR_SUBSET`) already matched the code and is unchanged.
- Not done / limitations: the stroke check itself runs in the frontend, not in this backend rating route, so AC3 is
  verified by the existing handwriting tests rather than a new backend stroke test. Stroke coverage for the 102-character
  list is the owner/content open item; the self-grade fallback covers the gap.
