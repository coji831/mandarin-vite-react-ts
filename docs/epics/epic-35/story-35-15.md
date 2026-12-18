---
purpose: "Story 35-15 — WRITING_SUBSET_COPY constant on the Standard HSK review surfaces and assertion that no unbadged immersion control exists"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-15: AC9 Writing-Subset Copy + No Unbadged Immersion Control

**Status:** completed

## Requirement

**As a** learner on the Standard HSK track, **I want** the writing-subset copy on the review surfaces
and no dead immersion link, **so that** the 80/20 split is explained and v1 has no dead control.

The copy string is absent from the FE today and no "Switch to Immersion" control exists (P10; D11).

### Acceptance criteria

- [x] `WRITING_SUBSET_COPY = "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on
recognition)"` in `features/review/constants/` (single source; en dash U+2013 in `1–2`).
      _Verify: constant test._ — `constants/writingSubset.ts` (exported via
      `constants/index.ts` and the feature barrel); `constants/__tests__/writingSubset.test.ts`
      pins the exact string and asserts the en dash U+2013 (`1–2`) — no hyphen, no em dash.
- [x] Rendered on the review entry (inside `PageStack`, beneath the `PageHeader` description, before
      `ReviewPicker`) and in `ReviewComplete` (above the CTA cluster) only when
      `phaseGate.track === "standard_hsk"`. _Verify: RTL (present for `standard_hsk`, absent for
      `fast_casual`/`null`)._
      — `ReviewPage` and `ReviewComplete` read the existing `shared/hooks/usePhaseGate` (no new
      hook/service) and render a static `<p>` line (no new component); loading / null gate →
      absent. `pages/practices/__tests__/ReviewPage.test.tsx` and
      `features/review/components/__tests__/ReviewComplete.test.tsx` prove: present for
      `standard_hsk` (entry copy after the `PageHeader` description and before `ReviewPicker`;
      completion copy before the CTA cluster), absent for `fast_casual`, `null` track, loading
      gate, and guests (no track).
- [x] Assertion test: no control matching `/immersion/i` exists (or any present one is badged
      "Mid-Size Roadmap") (AC9). _Verify: RTL/grep assertion test._ —
      `src/__tests__/ac9-no-unbadged-immersion-control.test.ts` scans every production
      `.ts`/`.tsx`/`.css` file under `apps/frontend/src` and fails on any `/immersion/i` match not
      accompanied by the "Mid-Size Roadmap" badge (0 matches today; sanity guard proves the real
      tree is walked). Rendered-surface RTL assertions in the `ReviewPage` and `ReviewComplete`
      tests also assert no button/link/text matches `/immersion/i`.

### Rules

- The copy is a static text line — no new component; `PageHeader` keeps its existing
  title/description/no CTA.
- Existing `usePhaseGate` supplies `track` — no new hook/service.
- The pre-existing 🎉 emoji in `ReviewComplete.tsx` (`review-complete__emoji`) is debt: leave it
  unchanged or remove it as a pre-existing slop fix; never add emoji.
- The string is exact — en dash in `1–2`, colon after "Subset", parentheses around the 80 % clause;
  do not reword.

## Verification

| Command                                                                                                                                                     | Result                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:changed:frontend`                                                                                                                             | Pass — 11 changed files; 9 changed test files / 63 tests                                                                                   |
| `npm run build`                                                                                                                                             | Pass — shared-utils + backend + frontend (`tsc -b && vite build`) exit 0                                                                   |
| `npm run format:check:changed`                                                                                                                              | Pass — 13 changed files formatted                                                                                                          |
| `cd apps/frontend && npx vitest run --project='!storybook' src/features/review src/pages/practices src/__tests__/ac9-no-unbadged-immersion-control.test.ts` | Pass — 18 files / 114 tests                                                                                                                |
| `npm test`                                                                                                                                                  | Pass — frontend changed 9 files / 63 tests; shared-constants 9 / 73; shared-utils 3 / 82; backend no changed test files; shared-types none |
| `npm run lint`                                                                                                                                              | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                        |
| `npm run design-audit:foundation`                                                                                                                           | Pass — 0 page-anatomy findings; full audit pinned baseline unchanged (271 errors / 391 warnings / 662 findings)                            |
| `npm run check:registry-stories`                                                                                                                            | Pass — 42 shared components                                                                                                                |
| `npm run check:page-inventory`                                                                                                                              | Pass — 23 entries (21 conforms, 2 diverges)                                                                                                |
| `npm run check:design-parity`                                                                                                                               | Pass — 45 token/var pairs                                                                                                                  |
| `npm run check:module-boundaries`                                                                                                                           | Pass — shared never imports features/modules; naming guard clean                                                                           |
| `npm run check:doc-links`                                                                                                                                   | Pass — 127 current · 127 baseline · 0 new · 0 stale (788 scanned)                                                                          |

## Status

- Commits: `feat(story-35-15): add writing subset copy to standard review surfaces`.
- Landed: `features/review/constants/writingSubset.ts` (`WRITING_SUBSET_COPY`, single source) +
  `constants/index.ts` + feature barrel export; static copy line on the `/practices/review`
  overview entry (`ReviewPage`, inside `PageStack` beneath the `PageHeader` description, before
  `ReviewPicker`) and in `ReviewComplete` (above the CTA cluster), gated on
  `phaseGate.track === "standard_hsk"` via the existing `usePhaseGate`; exact-string constant test;
  AC9 source-tree + rendered `/immersion/i` assertion test; `ReviewAutoAdvance` MSW phase-gate
  handler; `features/review/docs/design.md` updated.
- Not done / limitations: copy + assertion only; the pre-existing 🎉 emoji in
  `ReviewComplete.tsx` (`review-complete__emoji`) was left unchanged (no emoji added — no new
  control matches `/immersion/i`).
