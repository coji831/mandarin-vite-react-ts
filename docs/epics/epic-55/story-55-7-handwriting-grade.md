# Story 55-7: Handwriting self-grade with subset guard (backend)

**Status:** planned

## Requirement

**As a** learner writing a character with no stroke data, **I want** to grade my own writing, **so that** practice is
not blocked by missing data.

### Acceptance criteria

- [ ] The handwriting rating accepts a self-grade for a subset character that has no stroke data (verify: rating test).
- [ ] A character outside the writing list is rejected with the existing `INVALID_SYLLABUS_OR_SUBSET` error (verify:
      `HandwritingRatingService` test).
- [ ] A character inside the list with stroke data keeps the stroke check path (verify: existing handwriting tests).

### Rules

- The subset guard reads `Character.isHskHandwritingSubset` (`apps/backend/src/modules/review/services/HandwritingRatingService.ts`);
  it is the same flag S1 expands.
- Stroke coverage for the 102-character list is an open item (owner/content); the self-grade covers the gap.

## Verification

| Command                            | Result                                 |
| ---------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/backend`) | <pass, or the key line of the failure> |
| `npm run check`                    | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
