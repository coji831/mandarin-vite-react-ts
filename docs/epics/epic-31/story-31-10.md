---
purpose: "Story 31-10 — verification artifact & close evidence (moved 29-7 guest-quota/no-fallback half): Q11 record attached, guest quota, no-fallback, gate-open/closed matrix, ephemeral audio, latency 504, UI-FIX-07, idempotency"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 31-10: Verification Artifact & Close Evidence (Moved 29-7 Half)

**Status:** planned

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording every Epic 31 gate and
the moved gate evidence, **so that** Epic 31 closes on facts rather than narrative.

Moved from Epic 29 Story 29-7 (guest-quota and no-fallback half, plus the gate-open/closed matrix
evidence per epic-31.md close criteria).

### Acceptance criteria

- [ ] One artifact (naming `<type>-<epic>-<story>.<ext>`, real commands + exit codes, no pre-filled
      passes) records: **Q11 record attached + owner acceptance (AC4, blocking)**; **guest quota
      evidence** (worst-case pass on scored attempt 3 inside 3+3; 4th attempt self-check with zero
      scoring calls; guidance names failing pairs; resume after quota reset); **no-fallback evidence**
      (scorer unavailable → error, never pass); **gate-open/closed matrix evidence** (guard-contract
      application carried forward to 35/38); **ephemeral-audio no-object test (AC9)**; **latency p95
      < 1.5 s in Q11 + 504 `SPEECH_API_LATENCY_EXCEEDED` contract test (AC10)**; **UI-FIX-07 tests
      (AC11)**; **idempotency tests (AC12)**; **S-16 typing fix** and **link-clause tests**.
- [ ] Verification table in `README.md` filled from measured runs; Tier 1 + Tier 2 pass recorded;
      the shared-component story for `PitchRecorder` noted (no page/feature story).
- [ ] Carry-forwards recorded in the receiving epics' own files (35/38 guard application; 36/37
      dense-data contract), not only here.

### Rules

- **Dependencies:** all Epic 31 stories, Epic 34 (quota), and the Q11 record (31-1); write the
  artifact only after the evidence runs.
- Close is blocked without AC4; evidence is measured, not narrative.

## Verification

| Command                                                | Result  |
| ------------------------------------------------------ | ------- |
| Artifact committed with commands + exit codes (review) | not run |
| `npm run gates` / `quality-gates` Tier 1 + Tier 2      | not run |
| `npm run epic:close`                                   | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: all (waits on the epic's stories, Epic 34, and the Q11 record)
