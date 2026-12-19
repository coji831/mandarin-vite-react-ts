---
purpose: "Story 38-2 — Fast casual queue composer"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-2: Fast casual queue composer

**Status:** planned

## Requirement

**As a** fast_casual learner, **I want** a queue composed from spoken and recognition items, **so that** I practise listening and speaking first.

Replaces `emptyResponse` at `StudyQueueComposer.ts:191-192`; ranks `casualSpokenRank <= 200` first.

### Acceptance criteria

- [ ] `fast_casual` returns blocks `listening_speaking` and `reading_recognition` only, `skillWeights.writing = {0,0}`, no grammar or handwriting items. _Verify: composer unit test._
- [ ] Words with `casualSpokenRank <= 200` rank ahead of others. _Verify: ranking test._
- [ ] Guest and null track stay empty, never defaulted; one `fast_casual` case added to the tone-gate matrix (`study-queue.http.test.ts:84`). _Verify: http test._

### Rules

- Reuse `RequireToneGateGuard`; do not write `track`.
- Short pool shrinks the band; never back-fill writing.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
