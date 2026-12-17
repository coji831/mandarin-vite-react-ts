---
purpose: "Story 32-7 — Epic 32 verification artifact & close evidence: migration assertion, 27-1 AC4 scratch-DB reversal, review_rating post-commit + server-time anchor, no-PII/no-guest fixtures, T18 acceptance, T20 capture tags, retention config, Tier 1 + Tier 2"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-7: Verification Artifact & Close

**Status:** completed

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording the migration, the 27-1
AC4 scratch-DB reversal, the `review_rating` server-time anchor and the no-PII/no-guest fixtures,
**so that** Epic 32 closes on facts.

### Acceptance criteria

- [x] `docs/epics/epic-32/verification-artifact-32-7.md` records real commands + results: migration
      assertion test; sole-writer guard; schema/no-PII tests (AC2, AC6); non-blocking test (AC1);
      retention/TTL config tests (AC2); wiring tests incl. post-commit `review_rating` and server-time
      anchor (AC4), guest-no-write (AC6); T18 acceptance (AC5); conversation capture tags (AC3).
- [x] 27-1 AC4 migration reversal proven on a **scratch DB** (separate `DATABASE_URL`, never the
      shared dev DB): apply migrations to scratch, run the commented reversals, re-apply; commands
      and output recorded.
- [x] README Verification table filled from measured runs; Tier 1 + Tier 2 (backend type-check,
      `test:full`, backend-audit skill) recorded; `npm run epic:close -- --check --epic 32` passes;
      `docs/planning/epics/epic-32.md` front-matter `epic-status: completed` in the close commit set.

### Rules

- Scratch DB only for reversal proofs; never reset, reverse or mutate the shared dev DB
  (`prisma migrate reset` prohibited).
- Evidence is measured, not narrative. Do not edit binding consumer epics in this pack; stale lines
  are recorded as truth-check notes in the README.
- Close follows the `epic-close` skill; no `TBD`, no unticked AC on completed stories.

## Verification

| Command                                                                                                                         | Result                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Tier 1: `npm run format:check`; `npm run lint`; `npm run lint:css`; `npm run build`; `npm test`; `npm run check:commit-message` | PASS (exit 0; commit-message `7 checked · 0 finding(s)`)                             |
| Tier 2: `npm run test:full`                                                                                                     | PASS (exit 0 — backend 110 files / 1162 tests; frontend 183 files / 1403 tests)      |
| Tier 2: `npm run test-storybook --workspace=@mandarin/frontend`                                                                 | PASS (41 files / 164 tests)                                                          |
| Tier 2: `npm run typecheck --workspace=@mandarin/backend`                                                                       | PASS (exit 0)                                                                        |
| Tier 2: `npm run check:module-boundaries`                                                                                       | PASS                                                                                 |
| Tier 2: `npm run generate:system-map` → `npm run check:system-map`                                                              | PASS after the fix (`docs/README.md` + `docs/coverage.md` match sources)             |
| Tier 2: `npm run check:doc-links`                                                                                               | PASS (`127 current · 127 baseline · 0 new · 0 stale · 744 scanned · ok`)             |
| Tier 2: `npm run epic:close -- --check --epic 32`                                                                               | PASS (0 findings)                                                                    |
| Tier 2: backend-audit skill (Gate 12)                                                                                           | PASS after the fix (8 rules PASS; rule 9 doc truth-check fixed in this close commit) |
| Tier 2: `cd apps/backend && npx vitest run src/modules/activity`                                                                | PASS — 11 files / 104 tests                                                          |

## Status

- Commits: `docs(story-32-7): add verification artifact and close epic 32` — verification artifact,
  README close record + verification table, planning epic `epic-status: completed`, `epics-25-49.md`
  row 32, and the backend docs system-map fix (`design.md` + `api/README.md` + regenerated
  `docs/README.md` / `docs/coverage.md`).
- Not done / limitations: deferred items listed in the README Deferrals, each with its receiver; the
  scratch DB `scratch_epic32_reversal` was dropped after the reversal proof; the shared dev DB still
  carries the two pending migrations (`20261217120000_add_tone_gate_attempt`,
  `20261217130000_add_activity_event`) — not applied in this close; OpenAPI unchanged (optional
  `responseMs` not documented there).
