---
purpose: "Story 36-1 — seam contracts: handwriting rate route key, error codes, request types"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 36-1: Seam Contracts — Handwriting Rate Route & Error Codes

**Status:** completed

## Requirement

**As a** backend and frontend engineer, **I want** the rating route key, its request type and the two error
codes to exist as shared contracts, **so that** the route, the canvas and epic 38 import one source.

Contract-first: no route logic lands here.

### Acceptance criteria

- [ ] `packages/shared-constants` exports `ROUTE_PATTERNS.studyHandwritingRate = "/v1/study/handwriting/rate"` in `index.js` and `index.d.ts`. _Verify: route-patterns test._
- [ ] Error codes `HANDWRITING_SUPPRESSED` (403) and `INVALID_SYLLABUS_OR_SUBSET` (422) present in the error contract. _Verify: error-contract test._
- [ ] `packages/shared-types` exports `HandwritingRateRequest` with `mode` and `self_grade` unions. _Verify: shared-types typecheck._

### Rules

- `shared-types` stays dependency-free.
- No backend code in this story.

## Verification

| Command                          | Result                   |
| -------------------------------- | ------------------------ |
| `npm run typecheck` (workspaces) | pass                     |
| shared-constants `npm test`      | pass (9 files, 76 tests) |

## Status

- Commits: `feat(epic-36): handwriting rate seam contracts` (single commit; find it with `git log --grep="handwriting rate seam"`)
- Not done / limitations: none
