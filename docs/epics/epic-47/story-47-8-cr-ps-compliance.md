---
purpose: "Story 47-8: CR-01..06 and PS-01..06 compliance rows computed from fixture events and state; a missing row fails the report export."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-8: CR-01..06 and PS-01..06 compliance rows

**Status:** completed

## Requirement

**As an** admin, **I want** the twelve CR and PS compliance rows computed and reported, **so that** curriculum and path-switcher rules are checked against data.

Rows: CR-01 shared Pinyin/tone lock-in; CR-02 recognition vs handwriting split; CR-03 speaking quota; CR-04 Fast Casual 80/20/0; CR-05 rolling lag / pivot trigger; CR-06 zero-reset bridge; PS-01 zero-duplicate credit transfer; PS-02 beginner audio suppression; PS-03 carryover summary visibility; PS-04 handwriting subset filter; PS-05 recognition-before-handwriting; PS-06 grammar-on-known-words.

### Acceptance criteria

- [x] All twelve rows computed from fixture events and state.
- [x] Explicit test: a missing row fails the report export (AC5).

### Rules

- The row names are the pack's; the definitions come from the research Curriculum and Path-Switcher specs.

## Verification

| Command                                                                        | Result                                                                              |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `npx vitest run apps/backend/src/modules/telemetry`                            | pass: 7 files, 89 tests (crPsCompliance: 35 new, incl. the missing-row throw, AC5)  |
| `npm run typecheck --workspace=@mandarin/backend`                              | pass (exit 0)                                                                       |
| `npm run build`                                                                | pass (exit 0)                                                                       |
| `npm run format:check` scope: `crPsCompliance.ts` and `crPsCompliance.test.ts` | pass (prettier --check, all files)                                                  |
| `npm run lint`                                                                 | pass: 0 errors (32 pre-existing warnings, none in touched files)                    |
| `npm test` (changed scope)                                                     | pass (exit 0)                                                                       |
| `npm run check:commit-message`                                                 | pass (exit 0) on the pre-commit range; re-run after the commit                      |
| Route or event-type change (`npm run test:full`)                               | not applicable: no route and no `ActivityEvent` member added (Tier 2 at epic close) |

## Status

- Landed: pure module `computeCrPsComplianceRows` and `buildCrPsComplianceReport` in
  `apps/backend/src/modules/telemetry/services/crPsCompliance.ts`. It computes the twelve rows CR-01..06
  and PS-01..06 from fixture events and state. Each row reports `value`, `ratio`, `compliant` and
  `insufficient`, with a `definitionId` and a pack label. Named constants: `CR_PS_DEFINITION_IDS`,
  `CR_PS_COMPLIANT_RATIO` (1, every rule in the research pack is absolute), `CR_PS_EMPTY_VALUE`,
  `CR_PS_EMPTY_RATIO`, `GAP_QUEUE_HANDWRITING_TIER` (2), `GAP_QUEUE_GRAMMAR_TIER` (3).
- Missing-row failure (AC5): `exportCrPsComplianceReport` throws the named `CrPsMissingRowError`
  ("Failed to export CR/PS compliance report: missing rows ...") when any of the twelve ids is absent.
- Empty input returns every row with value 0, ratio 0, `insufficient: true` and `compliant: false`;
  it never throws (the missing-row failure is the only error).
- Event reads: only `speaking_session_logged` (CR-03, via the 47-6 weekly-minutes function). The
  withdrawn names `track_preference_selected` and `track_switch_intent` are never read; a test asserts
  the read set is a subset of `ACTIVITY_EVENT_TYPES`. No route (47-9), no writes.
- Definitions are taken from the research Stage 2 Curriculum Specification (section 6, CR-01..06) and
  Stage 2 Technical Specification (section 6, PS-01..06), not invented. The pivot threshold for CR-05 is
  `GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN`, the same source 47-4 uses.
- Not done / limitations:
  - Rows with two clauses take the lower clause ratio. CR-02 is (HSK scope items with a recognition
    entry) and (handwriting entries that are subset items). CR-05 is (character previews on
    audio-mastered items) and (learners at or above the pivot threshold on clean hanzi). The research
    text states both clauses, so this combination is a mapping choice, recorded here rather than silent.
  - CR-04 reads served composed queues passed in as fixtures; the caller is responsible for supplying
    months 1-3 queues only. The row does not filter by month.
  - PS-06 checks the example items, not the Tier 4 ordering that follows Tier 3. The ordering clause is
    not in the row's definition as the research AC states it.
  - CR-05's "Month 4" clause is not modelled separately: the pivot check uses the spoken-word threshold
    only. The research text gives "Month 4 (or 200-300 spoken words)" as an alternative trigger.
  - The rows are not yet read by the KPI endpoint or the reports page (47-9, 47-10).

### Close record for the five rows (2026-12-22)

The research Stage 2 Curriculum Specification and Path-Switcher spec are not in this repository (no `_archive/`
folder; no matching file under `docs/`). Their text was therefore not re-read in this close, and no row is
recorded as "matches the implementation" on that basis. Each verdict below rests on the limitations recorded above.

| Row   | Verdict                                  | Basis                                                                                              |
| ----- | ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| CR-02 | named limitation, implementation differs | Two-clause row takes the lower ratio (recognition entry; handwriting subset), a mapping choice.    |
| CR-03 | named limitation, implementation differs | "Next tier unlocks" is not implemented. The nudge never locks a tier (epic 37 AC5 and F-10).       |
| CR-04 | named limitation, implementation differs | No month filter; the caller supplies months 1 to 3 queues.                                         |
| CR-05 | named limitation, implementation differs | Two-clause row; the "Month 4" alternative trigger is not modelled, only the spoken-word threshold. |
| PS-06 | named limitation, implementation differs | Checks the example items only; the Tier 4 ordering clause is not checked.                          |
