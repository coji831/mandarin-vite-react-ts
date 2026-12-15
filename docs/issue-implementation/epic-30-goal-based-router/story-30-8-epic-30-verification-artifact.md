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
> 31 → Q11)

## Technical Scope

One structured verification artifact in `verification-artifacts/` following the repo's naming
convention `<type>-<epic>-<story>.<ext>`, recording measured evidence for Epic 30 AC1–AC4: the full
36-row decision matrix, preview-does-not-commit, session-boundary + `LearnerTrackHistory`, "not sure"
intent, guest semantics, a11y/RTL state matrix, and the premise-correction doc check. Written only
after the evidence runs — never pre-filled with claimed passes.

Measured 2026-12-15: `verification-artifacts/` holds per-epic artifact files (e.g.
`epic-29`-era artifacts such as `epic-27-lexical-mastery-spine.md`, `epic-28-hsk-dataset.md`); no
Epic 30 artifact exists yet. Slice 0 (30.0 docs) landed 2026-12-15; M1 (30.1–30.5) is `planned`;
M2 (30.6, 30.7) is blocked.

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
      verbatim) — verified 2026-12-15: no goal-router route exists; the artifact will record proposed
      endpoints as proposed, existing ones verbatim
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules) and
      `apps/frontend/src/features/` (15 features)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      evidence is command output + DB integration test (opt-in `RUN_DB_WRITE_TESTS=1`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — story is `planned`):

| Check                                                | Result                                  |
| ---------------------------------------------------- | --------------------------------------- |
| 36-row matrix evidence (AC1)                         | not run (blocked on 30.1)               |
| Preview-does-not-commit evidence (AC3)               | not run (blocked on Epics 35/38 / 30.6) |
| Session/history + not-sure intent evidence (AC2/AC4) | not run (blocked on 30.2/30.3)          |
| Guest semantics + a11y/RTL evidence                  | not run (blocked on 30.4/30.5)          |
| Premise-correction doc check                         | not run (planned; 30-0 completed)       |
