---
purpose: "Story 38-2 — Fast casual queue composer"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-2: Fast casual queue composer

**Status:** completed

## Requirement

**As a** fast_casual learner, **I want** a queue composed from spoken and recognition items, **so that** I practise listening and speaking first.

Replaces `emptyResponse` at `StudyQueueComposer.ts:191-192`; ranks `casualSpokenRank <= 200` first.

### Acceptance criteria

- [x] `fast_casual` returns blocks `listening_speaking` and `reading_recognition` only, `skillWeights.writing = {0,0}`, no grammar or handwriting items. _Verify: composer unit test._
- [x] Words with `casualSpokenRank <= 200` rank ahead of others. _Verify: ranking test._
- [x] Guest and null track stay empty, never defaulted; one `fast_casual` case added to the tone-gate matrix (`study-queue.http.test.ts:84`). _Verify: http test._

### Rules

- Reuse `RequireToneGateGuard`; do not write `track`.
- Short pool shrinks the band; never back-fill writing.

## Verification

| Command                                                                | Result                |
| ---------------------------------------------------------------------- | --------------------- |
| `npx vitest run src/modules/study` (backend)                           | 15 files, all passing |
| `npm run format:check` / `npm run lint` / `npm run build` / `npm test` | pass                  |
| `npm run check:commit-message`                                         | pass                  |

## Status

- Commits: this story's single commit
- Not done / limitations: `responseWindowMs` / `replayAllowed` item fields are Story 38-6; write-path suppression is Story 38-3.
