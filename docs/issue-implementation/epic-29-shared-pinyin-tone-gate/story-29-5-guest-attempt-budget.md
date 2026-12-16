---
purpose: "Implementation spec for story 29.5 — guest attempt budget: at most 3 scored attempts inside the 3+3 quota, 4th attempt converts to the self-check fallback"
status: planned
last-verified: 2026-12-16
type: story
---

# Implementation 29-5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-5-guest-attempt-budget.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-5-guest-attempt-budget.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — blocked on 34 → 31 → Q11

> **Premise correction (recorded 2026-12-16, S-08).** The **self-check path is guidance, never a
> pass**: the 4th attempt makes **no scoring call**, **never sets `toneGatePassed`, issues no token
> and opens no queue** — the gate's only pass derives from scored audio (BM-3). A guest's scored
> attempts resume after the daily demo quota resets, and the guest may retake the scored gate after
> the reset — the self-check never closes the route permanently (F-14). Where this spec says the
> fallback is "still passable", read it as guidance only. **Re-sliced 2026-12-16:** story 29-5 is owned by Epic 31
> ([epic-31.md](../../planning/epics/epic-31.md)).

## Technical Scope

Implement the guest attempt budget around the gate: a guest gets at most **3 scored attempts** inside
Epic 31's **3+3** daily quota; a **4th** attempt within the same budget window makes **no scoring
call** and offers the **self-check fallback** (review the tone pairs, no dead end, no hard stop).
Registered learners keep `retry with guidance`. Epic 29 consumes Epic 34's quota contract; it owns no
counter, no `AICallLog` model and no circuit breaker.

Measured 2026-12-14: no quota service, counter, `AICallLog` model, circuit breaker or `3+3` constant
exists in `apps/` or `packages/`; the only limit machinery is generic HTTP rate limiting plus the
readers' daily generation cap. Epic 31 defines the 3+3 quota; Epic 34 enforces the counters.

**Files:**

- gate orchestrator / guest attempt path (from 29.3) — update: consume the guest attempt budget and
  emit the self-check outcome on the 4th attempt
- quota contract consumer (from 34's API once it exists) — **NEW** (path fixed at implementation)
- tests for attempt 3 pass, 4th-attempt self-check and zero scoring calls — **NEW**
- no quota model, no `AICallLog`, no counter is added by this story

## Implementation Details

### Budget behaviour (planned)

| Guest attempt | Scorer calls | Outcome                                                                        |
| ------------- | ------------ | ------------------------------------------------------------------------------ |
| 1             | 1            | scored; pass or `retry with guidance` (if budget allows)                       |
| 2             | 1            | scored; pass or `retry with guidance`                                          |
| 3             | 1            | scored; **worst-case pass attempt** — pass or self-check fallback              |
| 4             | **0**        | **self-check fallback**: review the tone pairs, still passable; no vendor cost |

- Registered learner below threshold: `retry with guidance` naming the failing tone pairs (never the
  guest fallback).
- **Owner-approved 2026-12-14:** the gate's 3 scored attempts are its own cap within the daily 3+3
  quota; the 4th attempt = 0 scorer calls → self-check fallback. The implementation consumes the
  semantics 34/31 expose, and this doc invents no numbers beyond the epic's own 3 and 3+3.
- Constant names come from Epic 34's quota API at implementation.

## Architecture Integration

```
Guest attempt → 29.3 orchestrator
        │ budget check consumes ──► Epic 34 quota counters (unbuilt; 3+3 defined by Epic 31)
        ├── attempts 1–3 ──► Epic 31 tone-pair scorer (1 call each)
        └── attempt 4 ────► self-check fallback (0 scorer calls) → gate surface self-check state (29.6)
```

## Technical Challenges & Solutions

**Problem:** the epic says the gate must succeed "within three attempts or convert to a self-check
fallback", while 31 defines "3+3" and 34 owns enforcement; the exact mapping is unspecified.
**Solution:** Epic 29 implements the 3-attempt consumption contract and the 4th-attempt fallback, and
delegates counters to 34; the sub-budget semantics are owner-approved (2026-12-14): the gate's 3 scored
attempts are its own cap within the daily 3+3 quota; the 4th attempt = 0 scorer calls → self-check.
Constant names come from Epic 34's quota API at implementation.

**Problem:** the self-check fallback must not trap a guest or produce unbounded cost. **Solution:** the
4th attempt performs zero scoring calls; the fallback is a review path that remains passable.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-14: `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET, public) and
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`) exist from 29-1/29-4;
      `toneGateAttempts` is **not** in `ROUTE_PATTERNS` (29-3 decision only); no study endpoint exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (17 modules
      including `tone-gate` and `goal-router`; 16 modules / 15 features at the 2026-12-14 check) and
      `apps/frontend/src/features/` (16 features; 15 at the 2026-12-14 check) — no quota module exists; quota is
      Epic 34's
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — no quota
      store exists in the tree today; quota counters are planned in Epic 34
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14; re-verified 2026-12-15 (Epic 27–30 reconciliation pass — date still current)

## Testing Implementation

Planned verification (not yet run — blocked on 34 → 31 → Q11):

| Check                                                             | Result            |
| ----------------------------------------------------------------- | ----------------- |
| Worst-case scored attempt = 3 inside 3+3                          | not run (blocked) |
| 4th attempt → self-check fallback with 0 scoring calls            | not run (blocked) |
| Registered below threshold → `retry with guidance` (not fallback) | not run (blocked) |
| Epic 29 adds no quota counter / `AICallLog` model                 | not run (blocked) |
