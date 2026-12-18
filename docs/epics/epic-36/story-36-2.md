---
purpose: "Story 36-2 — rating route: subset 422, fast_casual 403, handwriting dimension write"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 36-2: Handwriting Rating Route

**Status:** planned

## Requirement

**As a** learner, **I want** my self-grade stored as a handwriting rating, **so that** writing practice moves
the handwriting dimension and nothing else.

Non-subset characters and the `fast_casual` track are rejected by the API, not only by the UI.

### Acceptance criteria

- [ ] `POST /v1/study/handwriting/rate` with a non-subset character returns 422 `INVALID_SYLLABUS_OR_SUBSET` (API test).
- [ ] With `track = fast_casual` returns 403 `HANDWRITING_SUPPRESSED` (API test).
- [ ] A subset character or a word whose characters are all in the subset writes `skillDimension: "handwriting"` and no other dimension (service test).
- [ ] The route is wrapped with `RequireToneGateGuard` (BM-3, recommended default) (guard test).

### Rules

- The route is a Nest controller in the review module; `ROUTE_PATTERNS` key from 36-1.
- `POST /v1/review/result` is not modified.

## Verification

| Command                | Result |
| ---------------------- | ------ |
| `npm run test:backend` | pending |

## Status

- Commits: pending
- Not done / limitations: none
