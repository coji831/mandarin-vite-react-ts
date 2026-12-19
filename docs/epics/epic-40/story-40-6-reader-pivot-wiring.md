---
purpose: "Story 40-6 — Reader pivot wiring (frontend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-6: Reader pivot wiring

**Status:** planned

## Requirement

**As a** learner who has pivoted, **I want** the reader to default to clean hànzi with a preview first, **so that** my streak is not broken without warning.

### Acceptance criteria

- [ ] The reader consumes `GET /v1/progression/pivot-status` and passes `pivotReached` to `resolveReaderMode` (`apps/backend/src/modules/readers/services/readerMode.ts`).
- [ ] After the pivot, the default mode is `clean_hanzi`.
- [ ] Before the default changes, the learner sees a preview of clean-hànzi mode (peek tier). The preview alone does not change the default.
- [ ] Per-token tap-to-reveal works in `clean_hanzi`.
- [ ] While the status loads, and on error or offline, the reader renders pre-pivot.

### Rules

- The client never switches mode on its own. The server status is the only source.
- Design: peek tier with `RadioGroup` or `Switch`, `Card` and `Button` (see the README design note).

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test` (apps/frontend) | not run (planned) |
| `npm run lint` (apps/frontend) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none recorded.
