---
purpose: "Story 31-10 — M1 verification artifact & close evidence (moved 29-7 guest-quota/no-fallback half): seam contract + fixture-scorer tests, guest quota, no-fallback, gate-open/closed matrix (carried forward to 35/38), ephemeral audio, latency 504 + p95 fixture contract, UI-FIX-07, idempotency; AC4/Q11 is the M2 gate, not part of this M1 close"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 31-10: M1 Verification Artifact & Close Evidence (Moved 29-7 Half)

**Status:** completed — M1

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording every M1 Epic 31 gate and
the moved gate evidence, **so that** Epic 31's M1 milestone closes on facts rather than narrative.

Moved from Epic 29 Story 29-7 (guest-quota and no-fallback half, plus the gate-open/closed matrix
evidence per epic-31.md close criteria).

### Acceptance criteria

- [x] One M1 artifact (naming `<type>-<epic>-<story>.<ext>`, real commands + exit codes, no pre-filled
      passes) records: **seam contract + fixture-scorer tests**; **guest quota evidence** (worst-case
      pass on scored attempt 3 inside 3+3; 4th attempt self-check with zero scoring calls; guidance
      names failing pairs; resume after quota reset); **no-fallback evidence** (scorer unavailable →
      503/504 error, never pass); **gate-open/closed matrix evidence** (carried forward to 35/38);
      **ephemeral-audio no-object test (AC9)**; **latency 504 contract + p95 fixture contract
      (AC10)**; **UI-FIX-07 tests (AC11)**; **idempotency tests (AC12)**; **S-16 typing fix** and
      **link-clause tests**.
- [x] **AC4/Q11 is the M2 gated-milestone record — NOT part of this M1 close** (31-1).
- [x] Verification table in `README.md` filled from measured runs; Tier 1 + Tier 2 pass recorded;
      the shared-component story for `PitchRecorder` noted (no page/feature story).
- [x] Carry-forwards recorded in the receiving epics' own files (35/38 guard application; 36/37
      dense-data contract), not only here.

### Rules

- **Dependencies:** all M1 stories 31-2..31-9; close is on M1's own stories, and Q11 is not a close
  condition. The M2 vendor wiring + Q11 record are tracked in 31-1.
- Evidence is measured, not narrative.

## Verification

Measured 2026-12-17 on `epic-31-asr-pronunciation-tone-feedback`; the full table is
[`verification-artifact-31-10.md`](verification-artifact-31-10.md).

| Command                                                                                                                                                                                                                | Result                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Artifact committed with measured evidence (review)                                                                                                                                                                     | PASS — `docs/epics/epic-31/verification-artifact-31-10.md` committed with this story                                                                                                                                                    |
| Tier 1: `npm run format:check`; `npm run lint`; `npm run lint:css --workspace=@mandarin/frontend`; `npm run build`; typecheck; `npm run test:full`                                                                     | PASS — format Prettier-clean; lint 0 errors / 30 pre-existing warnings; css-lint 0 errors / 6 pre-existing warnings; build ok; typecheck ok; tests 1023 backend + 1403 frontend                                                         |
| Tier 2: `test-storybook`; registry-stories; module-boundaries; page-inventory; design:lint; doc-links; design/spine parity; class-catalog; load; solar-parity; closure; commit-message; system-map; content validators | PASS — 41 storybook files / 164 tests; 40 shared components; 0 boundaries; 23 page entries (21 conforms, 2 pre-existing diverges); 0/0/0 design:lint; 127/127/0/0 doc links; map regenerated and checked; see the artifact for each row |
| `npm run epic:close -- --check --epic 31`; `npm run epic:close -- --check`                                                                                                                                             | PASS — 0 findings                                                                                                                                                                                                                       |

## Status

- Commits: pending — governor commits
- Not done / limitations: M2 vendor scorer wiring and the AC4/Q11 validation-pass record
  (`docs/knowledge-base/data/q11-asr-validation.md`, absent) are tracked in Story 31-1 and are not
  part of this M1 close. `RequireToneGateGuard` application on track study-queue routes is carried
  forward to Epics 35/38; the #10 dense-data contract stays deferred to Epics 36/37.
