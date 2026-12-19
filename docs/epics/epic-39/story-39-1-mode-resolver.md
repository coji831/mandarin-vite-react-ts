---
purpose: "Story 39-1 — Pure mode resolver and pivot signal"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-1: Pure mode resolver and pivot signal

**Status:** planned

## Requirement

**As a** backend engineer, **I want** one pure resolver for the reader render mode, **so that** every passage response derives its mode from track and state in one place.

The pivot is an input here, not a computation: the signal is a fixture of `false` until Epic 40.

### Acceptance criteria

- [ ] `resolveReaderMode({ track, pivotReached, hasMasteredAudioSpoken })` returns `pinyin_assisted`, `rolling_preview` or `clean_hanzi` per the precedence in Rules. Verify: unit test over every branch.
- [ ] A `PivotSignal` injection token is provided with a fixture value `false`; a fixture-`true` test proves `clean_hanzi` wins. Verify: unit test.
- [ ] `hasMasteredAudioSpoken` is computed with the shared `isMastered` over `audio_spoken` evidence. Verify: test with one mastered and one unmastered row.
- [ ] No local mastered rule and no import of `PIVOT_MASTERED_SPOKEN_MIN`. Verify: grep.

### Rules

- Precedence: `pivotReached` -> `clean_hanzi`; `standard_hsk` -> `clean_hanzi`; `fast_casual` AND `hasMasteredAudioSpoken` -> `rolling_preview`; otherwise `pinyin_assisted`, including `null` track and guest.
- Pure function: no Prisma, no request object. Callers pass the values in.
- Wire values are the epic names; research aliases are not used on the wire.
- Imports `isMastered` from `packages/shared-constants` only (Epic 35 owns the seam).

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending.
