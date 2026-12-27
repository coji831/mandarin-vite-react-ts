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
(`session-savefail`, `session-expired`); keeping and resending unsaved ratings (`ratingOutbox`).

**Out:** guest Today and guest sample -> epic 52; Progress counts -> epic 53; reader and character screens -> epic 54;
HSK new, resume, write and quiz pages -> epic 55; menu and Sheet close -> epic 50 (done).

### Screens owned and affected

- **Owned (26):** the screen map row for epic 51 in [`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#screen-map),
  the same 26 ids listed in story 51-1 to 51-10 below.
- **Guests:** `/` keeps the current guest dashboard until epic 52; Today is for a signed-in learner.
- **`/session` callers:** bare `/session` becomes the daily run; `/session?type=&filter=` keeps today's review
  (linked from `QuizResults`) until epic 57. `ProgressPage`, `ReviewComplete` and the legacy redirects are checked.
- **Affected:** `today-everyday` (the `/` route, currently the dashboard, which epic 50 left in place as
  `rebuiltIn: 51` in `apps/frontend/e2e/screens.e2e.mjs`); the top bar and tabs on `/` and `/session` (`tabs.ts`
  already hides the tabs on `/session` while the session runs); `/session` callers `DailyPlanStrip` and
  `ReviewPage` in `apps/frontend/src/pages/practices/ReviewPage.tsx`.

## Seam contracts

- **Daily step list** — type in `packages/shared-types`, shape `{ steps: [{ kind, count, estimateMinutes }],
totalEstimateMinutes }`, with a GET route whose path is set in story 51-2 — owned by 51; consumed by 54 and 55.
- **Focus** — type `'everyday' | 'hsk'`, stored per user with a guest fallback (open question 2) — owned by 51;
  consumed by 52 and 55.
- **Word sheet** — component (opens in the shared `Sheet` from epic 50; saves through the existing `useSaveWord`) — owned by 51; consumed by 54
  and 57.
- **Routes** — `/` renders Today; `/session` is the run, which hides the tabs (`TAB_HIDDEN_SCREENS` in
  `apps/frontend/src/shared/constants/tabs.ts`, `sessionOnly: true`) — owned by 50, used by 51.

## Stories

| #     | Story                                                                   | Status  | Commit |
| ----- | ----------------------------------------------------------------------- | ------- | ------ |
| 51-1  | [Focus store](story-51-1-focus-store.md)                                | planned | —      |
| 51-2  | [Daily step list and route](story-51-2-step-list.md)                    | planned | —      |
| 51-3  | [Word sheet](story-51-3-word-sheet.md)                                  | planned | —      |
| 51-4  | [Today everyday and HSK views](story-51-4-today-views.md)               | planned | —      |
| 51-5  | [Today states](story-51-5-today-states.md)                              | planned | —      |
| 51-6  | [Run core](story-51-6-run-core.md)                                      | planned | —      |
| 51-7  | [Write step](story-51-7-write-step.md)                                  | planned | —      |
| 51-8  | [Summary and new words](story-51-8-summary-new.md)                      | planned | —      |
| 51-9  | [Persistence: resume, save failure, expired](story-51-9-persistence.md) | planned | —      |
| 51-10 | [Screen check](story-51-10-screen-check.md)                             | planned | —      |

## Acceptance criteria

Frames are read from the wireframe at 360px.

- [ ] **Today:** title with Menu on the title row, then the focus toggle (spine `Button` `control` /
      `control-active`, `aria-pressed`), the plan card, a full-width primary Start and the secondary card or buttons;
      tabs at the bottom.
- [ ] **Run:** Close top left, "Step n of 4" top right, a progress bar (spine `Progress`) under them; the main button
      full width at the bottom with "Skip this" above it; no tabs.
- [ ] `/session` runs the steps in order: front, answer or miss, read, write where due, sentence, summary.
- [ ] A word opens in the shared `Sheet` (epic 50), not a new overlay. "Answer saved" is inline text on
      `session-read-rated`, not a Toast.
- [ ] The daily step list returns `{ steps, totalEstimateMinutes }` from a fixed per-step rule; the total is not
      rounded to 5.
- [ ] A rating that fails to send is kept by `ratingOutbox` and sent later: offline, `session-savefail` and
      `session-expired`.
- [ ] No hardcoded colour, spacing, size, duration or `z-index` in the new CSS; every value reads `var(--token)`.
- [ ] The screen check (`screens.e2e.mjs`, `EPIC` = 51) covers all 26 ids; each is also laid over the wireframe.

## Data the wireframe shows

| Line                                                          | Source                                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| "96% words you know"                                          | the passage's stored `knownWordRatio`                                              |
| "120 left at HSK 1"                                           | `Word.hskLevel` 1 rows with no review record for the learner                       |
| "3 words moved up"                                            | ratings of this run that lengthened a card's interval                              |
| "next review tomorrow, about 10 words"                        | the learner's `SrsCardState` rows due the next day                                 |
| "8 strokes written, 9 needed"                                 | strokes on the canvas against the character's stroke data, compared in the browser |
| the miss tip ("Keep the first low...") and "Play slowly" text | no source yet: open question 9                                                     |

## Deferrals

- Guest Today and guest sample -> epic 52 (needs the focus store from 51).
- Progress counts -> epic 53.
- Reader and character screens -> epic 54 (consumes the step list and word sheet).
- HSK new, resume, write and quiz pages -> epic 55.
- Starting a session with no connection -> not v1.
- Exact time estimate beyond the fixed per-step rule -> not v1.
- "Report" on an answer (opens `#feedback`) -> epic 57.
- "Save by creating an account" on the summary (guests) -> epic 52.
- "Speaking this week" card on `today-everyday` -> epic 56 (owns the value source).

## Launch preconditions

None. This epic adds no deploy step that an owner runs outside the epic.

## Verification (at close)

Pending: filled at close by `epic-close`.

## Decisions

### Open owner questions

Each has a recommended default; none is decided until the owner says so.

1. **Server-side persistence for resume.** Default: one session row per user, created in 51-9.
2. **Where focus is stored.** Default: a user column; a guest value in local storage.
3. **The rule behind "About N minutes".** Default: fixed minutes per step, summed.
4. **Whether to split 51.** The work is 26 screens and a migration. Today (51-1, 2, 4, 5) could merge first.
5. **When `today-back` shows.** Default: no activity for 3 days or more.
6. **What a learner with nothing due and no run sees.** Default: the `today-done` card without the run counts.
7. **The "Speaking this week" minutes** are epic 56. Default: ship the "Practise speaking" button now.
8. **The write step outside the writing subset.** Default: skip the step when no due character is in the subset.
9. **The miss tip.** No content source exists. Default: show the tone line and "Play slowly", and ship the tip only
   with the owner's sign-off to drop it or a named source.

### Differences from the wireframe

What will still differ when the epic is done, classed per
[`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#differences-from-the-wireframe). Anything else in
these 26 screens is in scope and must match.

| Screen                                 | Difference                       | Class         |
| -------------------------------------- | -------------------------------- | ------------- |
| `today-everyday`                       | no "Speaking this week" minutes  | Later epic 56 |
| `session-answer`, `session-new-answer` | no "Report"                      | Later epic 57 |
| `session-summary`                      | no "Save by creating an account" | Later epic 52 |
| Menu                                   | no Feedback entry                | Later epic 57 |

No spine issue is needed: audio, recording, handwriting and tappable words are covered by components the app has.

## Design note (UI epics only)

**DRAFT, awaiting the owner's User Preview Gate.** Placement follows the wireframe, which overrides the architect's
first pass.

**Tier per surface:** Today plan card = preview; session = detail; word sheet = peek.

**Component set per surface** (spine export or repo component):

| Surface       | Components                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| Today (`/`)   | focus toggle: `Button` `control` / `control-active`; plan card; Start: `Button` `primary`; Try again: `primary` |
| Session frame | `Button` `secondary` Close; "Step n of 4"; `Progress`                                                           |
| Answer        | Again, Good, Easy: `Button` `secondary`; Show answer: `primary`                                                 |
| Read          | reader `SentenceDisplay` tokens; `useAudioItemPlayback` for Play; "Show meaning" disclosure                     |
| Write         | `CharacterStrokePlayer` with `TraceOverlay`; "Show strokes" reveals the guide; Clear, Check                     |
| Sentence      | `Input`; `usePitchCapture` for Record and Play mine, no scoring                                                 |
| Word sheet    | repo `Sheet`; `useWordLookup`, `useSaveWord`; Play and Save both `secondary`                                    |

**State list per control:** every control shows default, hover, focus-visible, active, disabled, loading, empty,
error. A control with no state in a given row (for example `empty` on the Start button) is marked not applicable in the
screen check.
