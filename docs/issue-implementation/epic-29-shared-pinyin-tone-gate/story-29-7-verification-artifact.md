---
purpose: "Implementation spec for story 29.7 — the Epic 29 verification artifact: gate-open/closed matrix, guest quota evidence, BM-3 doc assertion and no-fallback test evidence"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 29-7: Epic 29 Verification Artifact

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-7-verification-artifact.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-7-verification-artifact.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M2; written only after the evidence runs

## Technical Scope

Produce the structured verification artifact that closes AC1–AC5 against measured commands and exit
codes: the gate-open/closed matrix (both halves), guest quota evidence, the BM-3 doc assertion, and
the no-fallback test evidence. The artifact follows the repo naming convention
`<type>-<epic>-<story>.<ext>` in `verification-artifacts/`. It is not written or pre-filled before the
evidence exists.

**Files:**

- `verification-artifacts/<type>-epic-29-<story>.<ext>` — **NEW** (type/extension fixed at
  implementation per the repo convention)
- no production code; the artifact records the commands and results from 29.0–29.6

## Implementation Details

### Required evidence blocks (planned)

| Block                   | AC       | Content                                                                                                                                                           |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gate-open/closed matrix | AC1      | Study-queue routes closed without `toneGatePassed`; browse, read, freeform practice, gate retry open. Queue half recorded when a queue route exists (Epics 35/38) |
| Guest quota evidence    | AC3, AC4 | Worst-case pass on scored attempt 3 inside 3+3; 4th attempt → self-check fallback with 0 scoring calls; below-threshold guidance names failing pairs              |
| BM-3 doc assertion      | AC5      | Vitest doc test comparing gate wording with locked BM-3 at `docs/business/business-model.md:147`                                                                  |
| No-fallback evidence    | AC2      | With Epic 31's scorer unavailable: error, never pass                                                                                                              |

Every row carries the command run and its exit code. Nothing is claimed before it is run.

## Architecture Integration

```
29.0 BM-3 doc test ─┐
29.1 dataset test ──┤
29.2 schema/const ──┼──►  29.7 verification artifact  ──►  Epic 29 close record
29.3 no-fallback ───┤           │
29.4 guard matrix ──┤           └──► carry-forward into Epics 35/38 for the queue-route half
29.5 guest quota ───┘
```

## Technical Challenges & Solutions

**Problem:** AC1's queue half depends on a route built by Epics 35/38, so the matrix cannot be fully
green inside Epic 29. **Solution:** the artifact records the open half and the guard contract now; the
queue half is recorded when a queue route exists, and the carry-forward is recorded in `epic-35.md`
and `epic-38.md` under `Incoming from Epic 29` (2026-12-14; not only this artifact).

**Problem:** evidence artifacts are only as good as the commands recorded. **Solution:** every claim
carries the command and its real exit code; the artifact is never pre-filled.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-14: `toneGateDrills` (`:36`) and `toneGateStatus` (`:37`) exist;
      `toneGateAttempts` is not yet declared (29-3); no study endpoint exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (17 modules;
      16 modules / 15 features at the 2026-12-14 check) and `apps/frontend/src/features/` (16 features;
      15 at the 2026-12-14 check) — no module/feature named
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — the
      artifact records measured commands; no data source is claimed
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

The artifact is itself the verification record. Planned checks it must capture (not yet run):

| Check                                                      | Result                                                                                                          |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Gate-open/closed matrix (both halves)                      | not run — queue half awaits Epics 35/38                                                                         |
| Guest quota evidence (attempt 3 worst case; 4th = 0 calls) | not run (blocked)                                                                                               |
| BM-3 doc assertion (Vitest)                                | delivered by 29-0 — `apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts`, 6 tests passed (2026-12-14) |
| No-fallback test with scorer unavailable                   | not run (blocked)                                                                                               |
| Guidance payload names failing tone pairs                  | not run (blocked)                                                                                               |
