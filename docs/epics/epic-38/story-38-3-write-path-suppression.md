---
purpose: "Story 38-3 — Write-path suppression and quiz pool"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-3: Write-path suppression and quiz pool

**Status:** completed

## Requirement

**As a** product owner, **I want** writing closed on every write and read path for fast_casual, **so that** the server, not the client, enforces 0% writing.

Starts by measuring `ReviewService.ts:402-460`; the controller already forwards `skillDimension`.

### Acceptance criteria

- [x] `POST /v1/review/result` with `skillDimension=handwriting` returns `HANDWRITING_SUPPRESSED` for `fast_casual`. _Verify: http test._
- [x] `POST /v1/study/handwriting/rate` for `fast_casual` returns the same code (reused, Epic 36). _Verify: existing test plus a case._
- [x] The quiz pool holds no writing format for `fast_casual`. _Verify: pool test._

### Rules

- Reuse `HANDWRITING_SUPPRESSED`; do not redefine it.
- `standard_hsk` behaviour unchanged.

## Verification

| Command                                                                | Result                |
| ---------------------------------------------------------------------- | --------------------- |
| `npx vitest run src/modules/review src/modules/quiz` (backend)         | 27 files, all passing |
| `npm run format:check` / `npm run lint` / `npm run build` / `npm test` | pass                  |
| `npm run check:commit-message`                                         | pass                  |

## Status

- Commits: this story's single commit
- Not done / limitations: no registered quiz format writes the handwriting dimension today, so the pool guard keys on a format's declared `skillDimension` and is exercised with a test format; band tolerance and the audio-first session shape are Stories 38-4 onward.
