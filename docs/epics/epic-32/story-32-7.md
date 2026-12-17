---
purpose: "Story 32-7 — Epic 32 verification artifact & close evidence: migration assertion, 27-1 AC4 scratch-DB reversal, review_rating post-commit + server-time anchor, no-PII/no-guest fixtures, T18 acceptance, T20 capture tags, retention config, Tier 1 + Tier 2"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 32-7: Verification Artifact & Close

**Status:** planned

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording the migration, the 27-1
AC4 scratch-DB reversal, the `review_rating` server-time anchor and the no-PII/no-guest fixtures,
**so that** Epic 32 closes on facts.

### Acceptance criteria

- [ ] `docs/epics/epic-32/verification-artifact-32-7.md` records real commands + results: migration
      assertion test; sole-writer guard; schema/no-PII tests (AC2, AC6); non-blocking test (AC1);
      retention/TTL config tests (AC2); wiring tests incl. post-commit `review_rating` and server-time
      anchor (AC4), guest-no-write (AC6); T18 acceptance (AC5); conversation capture tags (AC3).
- [ ] 27-1 AC4 migration reversal proven on a **scratch DB** (separate `DATABASE_URL`, never the
      shared dev DB): apply migrations to scratch, run the commented reversals, re-apply; commands
      and output recorded.
- [ ] README Verification table filled from measured runs; Tier 1 + Tier 2 (backend type-check,
      `test:full`, backend-audit skill) recorded; `npm run epic:close -- --check --epic 32` passes;
      `docs/planning/epics/epic-32.md` front-matter `epic-status: completed` in the close commit set.

### Rules

- Scratch DB only for reversal proofs; never reset, reverse or mutate the shared dev DB
  (`prisma migrate reset` prohibited).
- Evidence is measured, not narrative. Do not edit binding consumer epics in this pack; stale lines
  are recorded as truth-check notes in the README.
- Close follows the `epic-close` skill; no `TBD`, no unticked AC on completed stories.

## Verification

| Command                                                         | Result  |
| --------------------------------------------------------------- | ------- |
| Tier 1: format/lint/build/typecheck/`npm run test:full`         | pending |
| Tier 2: module-boundaries, commit-message, `epic:close --check` | pending |

## Status

- Commits: pending — governor commits (`docs(story-32-7): …` for the artifact; close set)
- Not done / limitations: deferred items listed in the README Deferrals, each with its receiver.
