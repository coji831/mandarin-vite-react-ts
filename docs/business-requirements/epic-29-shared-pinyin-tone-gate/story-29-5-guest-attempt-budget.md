---
purpose: "Story 29.5 — guest attempt budget: at most 3 scored attempts inside the 3+3 daily quota, 4th attempt converts to the self-check fallback"
status: planned
last-verified: 2026-12-16
type: story
---

# Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback

**Last Updated:** December 14, 2026

> **Premise correction (recorded 2026-12-16, S-08).** The **self-check path is guidance, never a pass**:
> a 4th attempt within the same quota window reviews the tone pairs, makes **no scoring call**, **never
> sets `toneGatePassed`, issues no token and opens no track queue**. The gate's only pass still derives
> from scored audio (BM-3: a gate that measures nothing is worse than no gate). A guest's scored
> attempts resume after the daily demo quota resets, and **the guest may retake the scored gate
> after the reset — the self-check never closes the route permanently** (F-14, recorded 2026-12-16).
> Where the text below calls the 4th attempt a "self-check fallback ... still passable", read it as
> this guidance path only. **Re-sliced 2026-12-16:** story 29-5 is owned by Epic 31 (see
> [epic-31.md](../../planning/epics/epic-31.md)).

## Description

**As a** guest,
**I want** the gate to succeed inside the daily demo quota or convert to a self-check path instead of
trapping me,
**So that** I can still open the track queues without unbounded scoring cost.

## Business Value

The epic boundary: "Guests can pass it and are never blocked by quota. 31's 3+3 daily quota applies to
scoring calls, so the gate must succeed within three attempts or convert to a self-check fallback
rather than trapping a guest." AC3 requires a guest to complete the gate inside the 3+3 quota on the
third scored attempt at worst, with a fourth attempt offering the self-check path rather than a hard
stop.

The quota is defined by Epic 31 ([epic-31.md](../../planning/epics/epic-31.md): guest demo quota
**3+3 tries/day**) and enforced by Epic 34's server-side per-guest counters and `AICallLog`
([epic-34.md](../../planning/epics/epic-34.md)). Neither exists in code: there is no quota service,
counter, `AICallLog` model or `3+3` constant in `apps/` or `packages/` today. Epic 29 consumes the
quota contract; it owns no counters. **Owner-approved 2026-12-14:** the gate's 3 scored attempts are
its own cap within the daily 3+3 quota; the 4th attempt = 0 scorer calls → self-check fallback.

## Acceptance Criteria

- [ ] A guest gets at most **3 scored gate attempts** inside the 3+3 daily quota; the third attempt is
      the worst-case scored attempt. _Verify: integration test against 34's quota contract once 34 and
      31 are green._
- [ ] A **4th attempt** within the same budget window does **not** call the scorer and offers the
      self-check fallback (review the tone pairs; no dead end), rather than a hard stop. _Verify:
      response + vendor-call-count assertion (zero scoring calls on the 4th attempt)._
- [ ] Registered learners below threshold keep `retry with guidance` naming the failing tone pairs
      (not the guest fallback path). _Verify: orchestrator test on the registered branch._
- [ ] Epic 29 owns no quota counter, `AICallLog` model or circuit breaker; quota accounting stays with
      Epic 34. _Verify: schema/code review — no quota model is added by this story._
- [ ] The sub-budget semantics and the exact constant names from 34's quota API are recorded before
      implementation. **Owner-approved 2026-12-14:** the gate's 3 scored attempts are its own cap
      within the daily 3+3 quota; 4th attempt = 0 scorer calls → self-check. _Verify: BR/owner note in
      the implementation doc._
- [ ] Any endpoint used is declared in `ROUTE_PATTERNS`; no endpoint is invented. _Verify: grep
      `packages/shared-constants/src/index.js`._

## Business Rules

1. **Guests can pass and are never trapped by quota.** The fallback is a path forward, not a block.
2. **4th attempt = self-check fallback:** no scoring call, no vendor cost.
3. **Quota substrate is Epic 34's; quota numbers are Epic 31's 3+3.** Epic 29 consumes, never owns.
4. **Registered failure path stays `retry with guidance`** naming failing pairs.
5. **Blocked until 34 → 31 → Q11 are green**; the `3+3` sub-budget semantics are owner-confirmed
   (2026-12-14).

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Predecessor — scored attempts)
- **Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token** _(link to [`story-29-4-require-tone-gate-guard.md`](story-29-4-require-tone-gate-guard.md))_ (Sibling — guest identity and token)
- **Story 29.6: Gate Wizard Surface** _(link to [`story-29-6-wizard-surface.md`](story-29-6-wizard-surface.md))_ (Consumer — renders the self-check state)
- **Epic 31: ASR Pronunciation & Tone Feedback** _(link to [`../../planning/epics/epic-31.md`](../../planning/epics/epic-31.md))_ (Dependency — defines the 3+3 quota)
- **Epic 34: AI Gateway, Cost Governance** _(link to [`../../planning/epics/epic-34.md`](../../planning/epics/epic-34.md))_ (Dependency — enforces the quota counters)

## Implementation Status

- **Status**: planned
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: no commit on this branch
