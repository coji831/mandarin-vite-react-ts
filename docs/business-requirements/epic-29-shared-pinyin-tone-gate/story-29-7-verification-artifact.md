---
purpose: "Story 29.7 — the Epic 29 verification artifact: gate-open/closed matrix, guest quota evidence, BM-3 doc assertion and no-fallback test evidence"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 29.7: Epic 29 Verification Artifact

**Last Updated:** December 14, 2026

## Description

**As a** maintainer,
**I want** one verification artifact recording the gate-open/closed matrix, guest quota evidence, the
BM-3 doc assertion and no-fallback test evidence,
**So that** Epic 29 can close on measured facts rather than narrative.

## Business Value

The epic's close criteria name the verification artifact explicitly: "verification artifact with the
gate-open/closed matrix, the guest quota evidence, and the BM-3 doc assertion." This story produces the
structured record that closes AC1–AC5 against measured commands and results, following the repo's
artifact naming convention `<type>-<epic>-<story>.<ext>`.

Not all evidence exists yet: 29-0/29-1/29-2/29-4 landed 2026-12-14 (BM-3 doc test, dataset, schema +
threshold, guard + token), but 29-3/29-5 remain blocked on 34 → 31 → Q11, 29-6 (the surface) is M2, and
the track-specific study-queue routes AC1's closed half needs arrive in Epics 35/38. The artifact is
written only after the evidence runs — never pre-filled with claimed passes.

## Acceptance Criteria

- [ ] The artifact records the **gate-open/closed matrix (AC1, both halves)**: unpassed learners are
      blocked on track-specific study-queue routes; browsing, reading, freeform practice and gate retry
      stay open. The queue half is recorded when a study-queue route exists (Epics 35/38); if it cannot
      close here, the carry-forward is recorded in Epics 35/38's own files. _Verify: matrix rows with
      the integration-test command and exit code._
- [ ] The artifact records **guest quota evidence (AC3/AC4)**: worst-case pass on scored attempt 3
      inside the 3+3 quota; the 4th attempt enters the self-check fallback with zero scoring calls;
      below-threshold guidance names the failing tone pairs. _Verify: commands, responses and call
      counts._
- [ ] The artifact records the **BM-3 doc assertion (AC5)**: the Vitest doc test comparing the gate
      wording against locked BM-3 at `docs/business/business-model.md:147` (not the change-log rows at
      `:20`/`:258`). _Verify: test command + exit code._
- [ ] The artifact records the **no-fallback test evidence (AC2)**: with Epic 31's scorer unavailable,
      the gate errors and never passes. _Verify: test command + exit code + assertion named._
- [ ] The artifact follows the naming convention `<type>-<epic>-<story>.<ext>` and captures real exit
      codes and commands. _Verify: artifact path and command blocks._
- [ ] The close record states the dependency chain result (34 → 31 → Q11 green) and any remaining
      carry-forward. _Verify: the implementation README close section._

## Business Rules

1. **Evidence is measured, not narrative.** Every claim carries a command and an exit code.
2. **No artifact claims a pass before it is run.** The artifact is written after implementation.
3. **Carry-forwards go into the receiving epic's own file** (Epics 35/38 for guard application), not
   only into this artifact.
4. **Blocked with the epic:** this story cannot start until M1 and the M2 surface exist.

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.0: Slice 0 — BR Pack, Design Spec and BM-3 Doc Test** _(link to [`story-29-0-br-pack-and-bm3-doc-test.md`](story-29-0-br-pack-and-bm3-doc-test.md))_ (Predecessor — the BM-3 doc test)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Evidence source — no-fallback, guidance)
- **Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token** _(link to [`story-29-4-require-tone-gate-guard.md`](story-29-4-require-tone-gate-guard.md))_ (Evidence source — gate-open/closed matrix)
- **Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback** _(link to [`story-29-5-guest-attempt-budget.md`](story-29-5-guest-attempt-budget.md))_ (Evidence source — guest quota)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Carry-forward receiver — queue route)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Carry-forward receiver — queue route)

## Implementation Status

- **Status**: planned
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: no commit on this branch
