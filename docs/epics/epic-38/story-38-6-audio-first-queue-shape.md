---
purpose: "Story 38-6 — Audio-first queue shape and Top-200 audio check"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-6: Audio-first queue shape and Top-200 audio check

**Status:** completed

## Requirement

**As a** fast_casual learner, **I want** each item carrying a response window and replay flag, **so that** call-and-response needs no screen attention.

Promotes the 28-6 AC4 report-only verdict on Top-200 audio.

### Acceptance criteria

- [x] Queue items carry `responseWindowMs = 5000` and `replayAllowed = true`. _Verify: composer test._
- [x] Top-200 audio check resolves `POST /v1/tts` for each word; the 28-6 AC4 report-only verdict is promoted to an assertion. _Verify: check test._

### Rules

- Runtime synthesis only; pre-generated two-speed audio is not v1.
- The live-synthesis probe is an owner-run opt-in check, not CI.

## Verification

| Command                                                                                                       | Result                                                         |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `npx vitest run` (backend: `StudyQueueComposer.test.ts`, `top200-audio-check.test.ts`, fast-casual week test) | 3 files, 34 tests pass                                         |
| `npm run format:check`                                                                                        | pass                                                           |
| `npm run lint`                                                                                                | pass (0 errors, 30 pre-existing warnings)                      |
| `npm run lint:css --workspace=@mandarin/frontend`                                                             | pass (0 errors, 6 warnings)                                    |
| `npm run build`                                                                                               | pass                                                           |
| `npm run typecheck --workspace=@mandarin/backend`                                                             | pass                                                           |
| `npm test`                                                                                                    | pass (changed scope)                                           |
| `TTS_PROBE_LIVE=1 npx tsx scripts/verify/probe-top200-tts.ts` (owner-run, opt-in)                             | not run: billable live synthesis; CI stays on the mocked check |

## Status

- Commits: 0f9af11b
- Landed: fast_casual listening-band items carry `responseWindowMs = 5000` and `replayAllowed = true` (reading and standard_hsk items leave both absent); the Top-200 check asserts 200/200 words resolve through `AudioService.getTtsUrl` (the `POST /v1/tts` path) with stubbed GCS, TTS and Redis; the live-synthesis probe is the opt-in `apps/backend/scripts/verify/probe-top200-tts.ts`.
- Not done / limitations: the live probe is owner-run and was not executed; no pre-generated two-speed audio (not v1).
