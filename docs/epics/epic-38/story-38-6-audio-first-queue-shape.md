---
purpose: "Story 38-6 — Audio-first queue shape and Top-200 audio check"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-6: Audio-first queue shape and Top-200 audio check

**Status:** planned

## Requirement

**As a** fast_casual learner, **I want** each item carrying a response window and replay flag, **so that** call-and-response needs no screen attention.

Promotes the 28-6 AC4 report-only verdict on Top-200 audio.

### Acceptance criteria

- [ ] Queue items carry `responseWindowMs = 5000` and `replayAllowed = true`. _Verify: composer test._
- [ ] Top-200 audio check resolves `POST /v1/tts` for each word; the 28-6 AC4 report-only verdict is promoted to an assertion. _Verify: check test._

### Rules

- Runtime synthesis only; pre-generated two-speed audio is not v1.
- The live-synthesis probe is an owner-run opt-in check, not CI.

## Verification

| Command        | Result |
| -------------- | ------ |
| `npm run test` | —      |

## Status

- Commits: —
- Not done / limitations: —
