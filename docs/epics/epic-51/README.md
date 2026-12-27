# Epic 51: Today and daily session

**Status:** planned

## Goal

Give the learner one Start on Today that runs what is due, from the first prompt to the summary, for the everyday
and HSK focus, so the daily session is the main path of the redesign.

## Scope

**In:** the `/` Today screens for everyday and HSK (`today-everyday`, `today-hsk`, `today-back`, `today-done`,
`today-loading`, `today-error`, `today-offline`, `today-resume`); the `/session` run from front to summary
(`session-front` through `session-summary`, including the write step); the new-word and word-sheet screens
(`session-new`, `session-new-answer`, `session-word-ni`, `session-word-xihuan`, `session-word-he`, `session-word-cha`,
`session-word-ma`); the focus store; the daily step list; resume, save-failure and expired states
(`session-savefail`, `session-expired`).

**Out:** guest Today and guest sample -> epic 52; Progress counts -> epic 53; reader and character screens -> epic 54;
HSK new, resume, write and quiz pages -> epic 55; menu and Sheet close -> epic 50 (done).

### Screens owned and affected

- **Owned (26):** the screen map row for epic 51 in [`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#screen-map),
  the same 26 ids listed in story 51-1 to 51-10 below.
- **Affected:** `today-everyday` (the `/` route, currently the dashboard, which epic 50 left in place as
  `rebuiltIn: 51` in `apps/frontend/e2e/screens.e2e.mjs`); the top bar and tabs on `/` and `/session` (`tabs.ts`
  already hides the tabs on `/session` while the session runs); `/session` callers `DailyPlanStrip` and
  `ReviewPage` in `apps/frontend/src/pages/practices/ReviewPage.tsx`.

## Seam contracts

- **Daily step list** — type in `packages/shared-types`, shape `{ steps: [{ kind, count, estimateMinutes }],
  totalEstimateMinutes }`, with a GET route whose path is set in story 51-2 — owned by 51; consumed by 54 and 55.
- **Focus** — type `'everyday' | 'hsk'`, stored per user with a guest fallback (open question 2) — owned by 51;
  consumed by 52 and 55.
- **Word sheet** — component (opens in the shared `Sheet` from epic 50) and save route — owned by 51; consumed by 54
  and 57.
- **Routes** — `/` renders Today; `/session` is the run, which hides the tabs (`TAB_HIDDEN_SCREENS` in
  `apps/frontend/src/shared/constants/tabs.ts`, `sessionOnly: true`) — owned by 50, used by 51.

## Stories

| #     | Story                                | Status  | Commit |
| ----- | ------------------------------------ | ------- | ------ |
| 51-1  | [Focus store](story-51-1-focus-store.md)                     | planned | —      |
| 51-2  | [Daily step list and route](story-51-2-step-list.md)         | planned | —      |
| 51-3  | [Word sheet and save route](story-51-3-word-sheet.md)        | planned | —      |
| 51-4  | [Today everyday and HSK views](story-51-4-today-views.md)    | planned | —      |
| 51-5  | [Today states](story-51-5-today-states.md)                   | planned | —      |
| 51-6  | [Run core](story-51-6-run-core.md)                           | planned | —      |
| 51-7  | [Write step](story-51-7-write-step.md)                       | planned | —      |
| 51-8  | [Summary and new words](story-51-8-summary-new.md)           | planned | —      |
| 51-9  | [Persistence: resume, save failure, expired](story-51-9-persistence.md) | planned | — |
| 51-10 | [Screen check](story-51-10-screen-check.md)                  | planned | —      |

## Acceptance criteria

- [ ] `/` shows Today for the everyday and HSK focus, with the focus toggle as a two-option control row above the plan
  card (spine `Button` `control` / `control-active`, `aria-pressed`) and the Start button as a primary `Button` below
  the plan card, full width on a phone (verified by the screen check, 51-10).
- [ ] `/session` runs the steps in order (front, answer or miss, read, write where due, sentence, summary) and hides
  the tabs while it runs (test over `TAB_HIDDEN_SCREENS`).
- [ ] The session step line reads as text, "Step n of 4", above the prompt.
- [ ] A word is opened from the session in the shared `Sheet` (epic 50), not a new overlay; "Answer saved" appears as a
  Toast.
- [ ] The daily step list returns `{ steps, totalEstimateMinutes }` with each step's `estimateMinutes` from the fixed
  per-step rule (open question 4); a test covers the sum and the rounding.
- [ ] A failed save shows `session-savefail` and keeps the answer; an expired run shows `session-expired`.
- [ ] Offline shows `today-offline` as a read-only notice with no answer queue.
- [ ] No hardcoded colour, spacing, size, duration or `z-index` in the new CSS; every value reads `var(--token)`.
- [ ] The screen check (`screens.e2e.mjs`, `EPIC` = 51) covers all 26 ids; every wireframe difference is classed per
  the table below.

## Deferrals

- Guest Today and guest sample -> epic 52 (needs the focus store from 51).
- Progress counts -> epic 53.
- Reader and character screens -> epic 54 (consumes the step list and word sheet).
- HSK focus and HSK run -> epic 55.
- Offline answer queue -> not v1 (open question 3).
- Exact time estimate beyond the fixed per-step rule -> not v1.
- "Speaking this week" card on `today-everyday` -> epic 56 (owns the value source).

## Launch preconditions

None. This epic adds no deploy step that an owner runs outside the epic.

## Verification (at close)

Pending: filled at close by `epic-close`.

## Decisions

### Open owner questions

Not defaulted by the plan. The business-requirement pre-answers do not resolve them.

1. **Server-side session persistence for resume and save failure.** Architect default: one session row per user,
   created in 51-9.
2. **Where focus is stored.** Architect default: a user column; a guest value in local storage.
3. **Whether offline queued answers are in scope.** Architect default: no, not v1.
4. **The rule behind "About N minutes".** Architect default: a fixed minutes-per-step constant, summed and rounded
   to 5.
5. **Whether to split 51 into 51 and 51b.** Architect recommends no split.
6. **Whether `session-write` and `session-sentence` ship without the canvas and recorder.**
7. **The count source for "120 left at HSK 1".**
8. **The "Speaking this week" value source** is epic 56.

Recorded recommendation, pending the owner: the architect defaults above for 1 to 4; no split for 5.

### Differences from the wireframe

Classed per [`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#differences-from-the-wireframe).

| Screen                                | Difference                                                    | Class      | Action                  |
| ------------------------------------- | ------------------------------------------------------------- | ---------- | ----------------------- |
| `today-everyday`, `today-hsk`         | Focus toggle placed above the plan card as a control row      | Must       | Fix in 51-4             |
| `today-everyday`, `today-hsk`         | Start placed below the plan card, full width on a phone       | Must       | Fix in 51-4             |
| `session-*`                           | Step line as text "Step n of 4" above the prompt              | Must       | Fix in 51-6             |
| `today-offline`                       | Offline notice copy as the wireframe, no queue                | Must       | Fix in 51-5             |
| `today-done`, `today-resume`          | State copy and layout as the wireframe                        | Must       | Fix in 51-5, 51-9       |
| `session-new-answer`                  | "Answer saved" as a Toast                                     | Should     | Fix in 51-8             |
| `session-write`, `session-read`, `session-sentence` | Canvas, recorder, audio and tokenised text not in spine | Spine gap | Log coji831/spine issue; work around |
| `today-everyday`                      | "Speaking this week" card                                     | Later epic | Epic 56                 |
| Progress counts                       | Counts shown on Today                                         | Later epic | Epic 53                 |

**Spine gaps** (checked with `spine://components` on 2026-12-27): `Button` covers the control rows and the Start
button; spine has no entry for audio playback, canvas or ink, or a segmented control. Workarounds until spine ships:
audio -> `Button` secondary "Play" with the Record control hidden; handwriting -> `Textarea` (owner scope question 6);
tokenised text and ruby -> `Chip` glyph with subtitle; segmented control -> `Button` `control`. The bottom sheet is
covered by epic 50's `Sheet`.

## Design note (UI epics only)

**DRAFT, awaiting the owner's User Preview Gate.** Placement follows the wireframe, which overrides the architect's
first pass.

**Tier per surface:** Today plan card = preview; session = detail; word sheet = peek.

**Component set per surface** (spine export or repo component; a spine gap is marked):

| Surface                       | Components                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------ |
| Today (`/`)                   | focus toggle: `Button` `control` / `control-active`, `aria-pressed`; plan card; Start: `Button` `primary` |
| Session step line             | text "Step n of 4", above the prompt                                                       |
| Session answer                | `Button` for each option; `Toast` for "Answer saved"                                        |
| Session read / sentence       | audio: spine gap, `Button` secondary "Play" as workaround; Record hidden                    |
| Session write                 | ink canvas: spine gap, `Textarea` as workaround (owner question 6)                         |
| Word sheet                    | repo `Sheet` (epic 50); tokenised text: spine gap, `Chip` glyph with subtitle              |

**State list per control:** every control shows default, hover, focus-visible, active, disabled, loading, empty,
error. A control with no state in a given row (for example `empty` on the Start button) is marked not applicable in the
screen check.
