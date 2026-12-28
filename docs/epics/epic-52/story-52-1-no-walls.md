---
purpose: "Story 52-1: no locks between study paths"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-1: No locks between study paths

**Status:** planned

## Requirement

**As a** learner, **I want** every area open, **so that** a skipped check never blocks me.

### Acceptance criteria

- [ ] `GET /v1/study/queue` answers without a tone pass; the `TONE_GATE_REQUIRED` screens are gone.
- [ ] A `fast_casual` learner can save a writing result.
- [ ] The business model records the new decision replacing BM-3 and the one-way bridge.

### Rules

- Sign-in, admin refusal and release flags stay.
- Removed tests are replaced by tests of the open behaviour.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
