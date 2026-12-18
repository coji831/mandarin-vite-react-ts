---
purpose: "Story 35-15 — WRITING_SUBSET_COPY constant on the Standard HSK review surfaces and assertion that no unbadged immersion control exists"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-15: AC9 Writing-Subset Copy + No Unbadged Immersion Control

**Status:** planned

## Requirement

**As a** learner on the Standard HSK track, **I want** the writing-subset copy on the review surfaces
and no dead immersion link, **so that** the 80/20 split is explained and v1 has no dead control.

The copy string is absent from the FE today and no "Switch to Immersion" control exists (P10; D11).

### Acceptance criteria

- [ ] `WRITING_SUBSET_COPY = "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on
recognition)"` in `features/review/constants/` (single source; en dash U+2013 in `1–2`).
      _Verify: constant test._
- [ ] Rendered on the review entry (inside `PageStack`, beneath the `PageHeader` description, before
      `ReviewPicker`) and in `ReviewComplete` (above the CTA cluster) only when
      `phaseGate.track === "standard_hsk"`. _Verify: RTL (present for `standard_hsk`, absent for
      `fast_casual`/`null`)._
- [ ] Assertion test: no control matching `/immersion/i` exists (or any present one is badged
      "Mid-Size Roadmap") (AC9). _Verify: RTL/grep assertion test._

### Rules

- The copy is a static text line — no new component; `PageHeader` keeps its existing
  title/description/no CTA.
- Existing `usePhaseGate` supplies `track` — no new hook/service.
- The pre-existing 🎉 emoji in `ReviewComplete.tsx` (`review-complete__emoji`) is debt: leave it
  unchanged or remove it as a pre-existing slop fix; never add emoji.
- The string is exact — en dash in `1–2`, colon after "Subset", parentheses around the 80 % clause;
  do not reword.

## Verification

| Command                         | Result                    |
| ------------------------------- | ------------------------- |
| `npm run test:changed:frontend` | pending — filled at close |
| `npm run build:frontend`        | pending — filled at close |
| `npm run format:check:changed`  | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: copy + assertion only.
