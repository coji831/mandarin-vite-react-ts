---
purpose: "Story 47-7: composition sanity — served mix against intended bands over fixture composed queues from the StudyQueueComposer."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-7: Composition sanity

**Status:** planned

## Requirement

**As an** admin, **I want** the served mix compared with the intended bands, **so that** a weighting bug shows up as data.

Composer: `apps/backend/src/modules/study/services/StudyQueueComposer.ts` (class at line 234). Open question: the Fast Casual composer owner is unconfirmed (Epics 35 and 38).

### Acceptance criteria

- [ ] Served mix computed over fixture composed queues.
- [ ] Served mix compared against intended bands; out-of-band mixes are reported.

### Rules

- No new event (clause 7).

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: Fast Casual composer owner unconfirmed (open question, Epics 35 and 38).
