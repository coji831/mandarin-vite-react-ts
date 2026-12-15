---
purpose: "Implementation spec for story 30.8 — the Epic 30 verification artifact: full 36-row decision matrix, preview-does-not-commit, session/history, not-sure intent, guest semantics and a11y evidence"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 30-8: Epic 30 Verification Artifact

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md`](../../business-requirements/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — partially M1, fully M2 (Q8 approved 2026-12-15: M1 30-1…30-5 unblocked for
> implementation; M2 30-6…30-8 remains blocked on Epics 35/38 and Story 29-6, and 29-3/29-5 → 34 →
> 31 → Q11); M1 30-0…30-5 are now `completed` (30-5 after the 2026-12-15 AC9 re-slice — its former
> M2 additions are owned by 30.6/30.7)

## Technical Scope

One structured verification artifact in `verification-artifacts/` following the repo's naming
convention `<type>-<epic>-<story>.<ext>`, recording measured evidence for Epic 30 AC1–AC4: the full
36-row decision matrix, preview-does-not-commit, session-boundary + `LearnerTrackHistory`, "not sure"
intent, guest semantics, a11y/RTL state matrix, and the premise-correction doc check. Written only
after the evidence runs — never pre-filled with claimed passes.

Measured 2026-12-15: `verification-artifacts/` holds per-epic artifact files (e.g.
`epic-27-lexical-mastery-spine.md`, `epic-28-hsk-dataset.md`); no Epic 30 artifact exists yet.
Slice 0 (30.0 docs) landed 2026-12-15; M1 (30.1–30.5) landed 2026-12-15 (30-0…30-5 completed,
30-2…30-4 DB-verified on the Neon dev branch 2026-12-15; 30-5 `completed` after the 2026-12-15
AC9 re-slice — its former M2 additions are owned by 30.6/30.7); M2 (30.6, 30.7) is
blocked. The M1 evidence sources exist (36-row matrix test, backend unit suite, frontend RTL/a11y
suite, and the opt-in DB integration tests run on the Neon dev branch 2026-12-15: `goal-router.test.ts`
4/4, `learner-track.test.ts` 1/1, progression parity 41/41).

**Files:**

- `verification-artifacts/<type>-epic-30-<story>.<ext>` — **NEW**: the measured evidence record
- epic implementation README close section — update: dependency result + carry-forward

## Implementation Details

### Evidence checklist (planned)

| Epic AC      | Evidence                                                                                                                                            | Source story     | Gate                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------- |
| AC1          | Full 36-row matrix expansion (30 `standard_hsk`, 6 `fast_casual`) + table-test command/exit code                                                    | 30.1             | M1                           |
| AC2          | `goalObjective = "not_sure"` + `source = "goal_router"` + changeable-later copy                                                                     | 30.1, 30.3, 30.5 | M1                           |
| AC3          | Preview → `track` unchanged / no history row; RTL no POST/no storage write; commit → one POST and one `goal_router` row; preview endpoint read-only | 30.5, 30.6       | M2 (Epics 35/38)             |
| AC4          | Session-boundary + `LearnerTrackHistory` (`previousTrack = null`); guest session-local evidence                                                     | 30.2, 30.3, 30.4 | M1 (registered), guest local |
| A11y         | Surface state matrix evidence (RTL + a11y checks)                                                                                                   | 30.5             | M1                           |
| Premise docs | Epic wording matches corrected premises (no spine `Stepper`, no "Storybook-first", no Epic 28 preview)                                              | 30.0             | M1                           |

## Architecture Integration

```
Stories 30.1–30.7 test output ──► verification-artifacts/<type>-epic-30-<story>.<ext>
                                        │
                                        └──► Epic 30 close record (epic implementation README)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known constraint: AC3 evidence cannot be recorded until the
real Epic 35/38 preview providers exist; the artifact must not claim a pass before the command runs.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST)
      exists (M1, 30-3); the preview endpoint remains proposed (M2, 30-6)
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules,
      including `goal-router`) and `apps/frontend/src/features/` (**16** features, including
      `goal-router`)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      evidence is command output + DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (story is `planned`; no artifact written yet — M1 evidence sources exist):

| Check                                                | Result                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 36-row matrix evidence (AC1)                         | source test passed (shared constants 5 files / 42 tests); artifact not yet written (30.8 planned)                                                                                                                                                                             |
| Preview-does-not-commit evidence (AC3)               | M1 RTL no-POST/no-write path passes; real-preview evidence blocked on Epics 35/38 / 30.6                                                                                                                                                                                      |
| Session/history + not-sure intent evidence (AC2/AC4) | not-sure RTL/unit evidence passes; DB history evidence verified on the Neon dev branch 2026-12-15 (`goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1, progression parity 41/41; app-level read; cleanup audit 0 synthetic rows); artifact not yet written (30.8 planned) |
| Guest semantics + a11y/RTL evidence                  | sources pass in M1 after the fix pass (targeted 8 files / 53 tests; frontend full suite 169 files / 1274 tests, `pages.a11y`); artifact not yet written; design-gate browser capture pending                                                                                  |
| Premise-correction doc check                         | not run (planned; 30-0 completed 2026-12-15)                                                                                                                                                                                                                                  |

**Phase 5 close pass (2026-12-15, HEAD `5e98b7cd`):** no verification artifact was written —
Story 30.8 remains `planned` (partially M1, fully M2). The Epic 30 close-readiness is **NOT CLOSED**
and is recorded in the [implementation README](README.md#phase-5-close--blocked-2026-12-15); the
design-gate browser capture of `/learn/goal-router` is still pending for this story, and AC3
evidence must wait for the Epics 35/38 preview providers (Story 30.6).
