---
purpose: "Story 31-10 — M1 verification artifact & close evidence (moved 29-7 guest-quota/no-fallback half): seam contract + fixture-scorer tests, guest quota, no-fallback, gate-open/closed matrix (carried forward to 35/38), ephemeral audio, latency 504 + p95 fixture contract, UI-FIX-07, idempotency; AC4/Q11 is the M2 gate, not part of this M1 close"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 31-10: M1 Verification Artifact & Close Evidence (Moved 29-7 Half)

**Status:** planned — M1

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording every M1 Epic 31 gate and
the moved gate evidence, **so that** Epic 31's M1 milestone closes on facts rather than narrative.

Moved from Epic 29 Story 29-7 (guest-quota and no-fallback half, plus the gate-open/closed matrix
evidence per epic-31.md close criteria).

### Acceptance criteria

- [ ] One M1 artifact (naming `<type>-<epic>-<story>.<ext>`, real commands + exit codes, no pre-filled
      passes) records: **seam contract + fixture-scorer tests**; **guest quota evidence** (worst-case
      pass on scored attempt 3 inside 3+3; 4th attempt self-check with zero scoring calls; guidance
      names failing pairs; resume after quota reset); **no-fallback evidence** (scorer unavailable →
      503/504 error, never pass); **gate-open/closed matrix evidence** (carried forward to 35/38);
      **ephemeral-audio no-object test (AC9)**; **latency 504 contract + p95 fixture contract
      (AC10)**; **UI-FIX-07 tests (AC11)**; **idempotency tests (AC12)**; **S-16 typing fix** and
      **link-clause tests**.
- [ ] **AC4/Q11 is the M2 gated-milestone record — NOT part of this M1 close** (31-1).
- [ ] Verification table in `README.md` filled from measured runs; Tier 1 + Tier 2 pass recorded;
      the shared-component story for `PitchRecorder` noted (no page/feature story).
- [ ] Carry-forwards recorded in the receiving epics' own files (35/38 guard application; 36/37
      dense-data contract), not only here.

### Rules

- **Dependencies:** all M1 stories 31-2..31-9; close is on M1's own stories, and Q11 is not a close
  condition. The M2 vendor wiring + Q11 record are tracked in 31-1.
- Evidence is measured, not narrative.

## Verification

| Command                                                | Result  |
| ------------------------------------------------------ | ------- |
| Artifact committed with commands + exit codes (review) | not run |
| `npm run gates` / `quality-gates` Tier 1 + Tier 2      | not run |
| `npm run epic:close`                                   | not run |

## Status

- Commits: none yet — planned
- Not done / limitations: all (waits on the M1 stories 31-2..31-9; M2 vendor wiring + Q11 record
  tracked separately in 31-1)
