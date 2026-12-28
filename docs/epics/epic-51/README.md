---
purpose: "Epic 51 plan: Today and daily session, the /session run, word sheet, focus store and persistence"
status: planned
last-verified: 2026-12-28
type: epic
---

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
- **Focus** — type `'everyday' | 'hsk'`, stored per user, with a guest value in local storage (decided, question 2) — owned by 51;
  consumed by 52 and 55.
- **Word sheet** — component (opens in the shared `Sheet` from epic 50; saves through the existing `useSaveWord`) — owned by 51; consumed by 54
  and 57.
- **Routes** — `/` renders Today; `/session` is the run, which hides the tabs (`TAB_HIDDEN_SCREENS` in
  `apps/frontend/src/shared/constants/tabs.ts`, `sessionOnly: true`) — owned by 50, used by 51.

## Stories

| #     | Story                                                                   | Status    | Commit |
| ----- | ----------------------------------------------------------------------- | --------- | ------ |
| 51-1  | [Focus store](story-51-1-focus-store.md)                                | completed | —      |
| 51-2  | [Daily step list and route](story-51-2-step-list.md)                    | completed | —      |
| 51-3  | [Word sheet](story-51-3-word-sheet.md)                                  | completed | —      |
| 51-4  | [Today everyday and HSK views](story-51-4-today-views.md)               | completed | —      |
| 51-5  | [Today states](story-51-5-today-states.md)                              | completed | —      |
| 51-6  | [Run core](story-51-6-run-core.md)                                      | completed | —      |
| 51-7  | [Write step](story-51-7-write-step.md)                                  | completed | —      |
| 51-8  | [Summary and new words](story-51-8-summary-new.md)                      | completed | —      |
| 51-9  | [Persistence: resume, save failure, expired](story-51-9-persistence.md) | completed | —      |
| 51-10 | [Screen check](story-51-10-screen-check.md)                             | completed | —      |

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
- [ ] Every owned screen matches its frame, controls (variant and text), states and value sources as recorded in the
      story docs' "Screens" tables. The owner's answers to open questions 2 to 11 are in Decisions; a change to one needs the owner's sign-off first.

## Data the wireframe shows

| Line                                                          | Source                                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| "96% words you know"                                          | the passage's stored `knownWordRatio`                                                        |
| "120 left at HSK 1"                                           | `Word.hskLevel` 1 rows with no review record for the learner                                 |
| "3 words moved up"                                            | ratings of this run that lengthened a card's interval                                        |
| "next review tomorrow, about 10 words"                        | the learner's `SrsCardState` rows due the next day                                           |
| "8 strokes written, 9 needed"                                 | strokes on the canvas against the character's stroke data, compared in the browser           |
| the miss tip ("Keep the first low...") and "Play slowly" text | fixed tips chosen by the word's tones (question 9, revised 2026-12-28)                       |
| "About N minutes", "Review N words"                           | the fixed per-step rule in 51-2, summed and not rounded (decided, question 3)                |
| "Speaking this week: 20 of 60 minutes"                        | epic 56 owns the value; no source yet, so it is a later-epic difference                      |
| focus (`everyday` / `hsk`)                                    | the focus store in 51-1: a user column; a guest value in local storage (decided, question 2) |
| rating that fails to send                                     | `apps/frontend/src/features/review/services/ratingOutbox.ts`, used by the run (51-9)         |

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

2026-12-28, before close: format, lint (no errors), build, `npm run check`, commit messages, type checks, `test:full`
and the screen check pass. One sign-in test file (`AuthContext.phaseGateEviction`, untouched by this epic) failed once
in each of two full runs and passed in the third. A run was walked on a throwaway database for a new account and an
HSK account. `test:integration` passes (the three new write routes are listed as study writes). A second pass then walked the guest run, recording and playback (fake microphone) and a denied microphone; its findings are fixed. Not checked: real speech sound, a real microphone.

## Decisions

### Owner questions (decided)

The owner answered each question. Each answer is the decision of record; the story docs follow it.

1. **Server-side persistence for resume.**
   Decided: yes, one session row per user, created in 51-9.
2. **Where focus is stored.**
   Decided: a user column for a signed-in learner; a guest value in local storage.
3. **The rule behind "About N minutes".**
   Decided: fixed minutes per step, summed. The total is not rounded to 5.
4. **Whether to split 51.** The work is 26 screens and a migration.
   Decided: no split; epic 51 stays one epic.
5. **When `today-back` shows.**
   Decided: with no activity for 3 days or more.
6. **What a learner with nothing due and no run sees.**
   Decided: the `today-done` card; no run counts are shown.
7. **The "Speaking this week" minutes** are epic 56.
   Decided: ship the "Practise speaking" button now; the minutes card waits for epic 56.
8. **The write step outside the writing subset.**
   Decided: skip the write step when no due character is in the writing subset.
9. **The miss tip.** No content source exists.
   Decided: keep the tip in 51-6 as a static string; a content source is named later.
   Revised 2026-12-28: one short fixed tip per tone, chosen by the word's tones (`missTip`); still no content source.
10. **HSK shortcuts before epic 55.** Writing, Mock exam and Words left link to the existing pages until 55 rebuilds them.
    Decided: show the shortcuts on `today-hsk`, linked to the existing pages; classed as a later-epic-55 difference.
11. **Close target on `session-new`.** The wireframe sends Close to `hsk-resume`, an epic 55 screen.
    Decided: until epic 55 ships, Close goes to `today-everyday`; classed as a later-epic-55 difference.

### Differences from the wireframe

What will still differ when the epic is done, classed per
[`docs/planning/epics-50-58.md`](../../planning/epics-50-58.md#differences-from-the-wireframe). Anything else in
these 26 screens is in scope and must match. The miss tip is not listed: it is kept in scope (51-6) as fixed wording per tone (question 9).

| Screen                                     | Difference                                                                                         | Class                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------- |
| `today-everyday`                           | no "Speaking this week" minutes                                                                    | Later epic 56                |
| `today-hsk`                                | "HSK shortcuts" link to the existing pages                                                         | Later epic 55                |
| `session-new`                              | Close goes to everyday Today, not `hsk-resume`                                                     | Later epic 55                |
| `session-answer`, `session-new-answer`     | "Report" is drawn disabled (no feedback page yet)                                                  | Later epic 57                |
| `session-summary`                          | "Save by creating an account" is drawn for guests only                                             | Later epic 52                |
| Menu                                       | no Feedback entry                                                                                  | Later epic 57                |
| `session-read`, `session-read-rated`       | the passage is the first library passage                                                           | Later epic 54                |
| `session-read`, `session-read-rated`       | "Show meaning" shows the sentence pinyin (no translation in the data)                              | Later epic 54                |
| `session-read`, `session-read-rated`       | the shared reader's word buttons are under 44px                                                    | Later epic 54                |
| `session-write`, `session-write-result`    | only the writing subset is written, so the frame's 茶 is skipped; Check waits for the stroke data  | Later epic 55                |
| `/` (Today)                                | "Study setup" links stay below Today                                                               | Later epic 52                |
| Today, run                                 | the card and the run take at most 20 due words; "Start small" takes 8; a guest run takes 5         | Owner-confirmed (2026-12-28) |
| `session-summary`, `today-done`            | "moved up" counts studied words rated Good or Easy; the done line is kept on this device only      | To confirm by the owner      |
| Run, everyday focus                        | no write step, so the frames read "of 3"; the wireframe draws four steps, which is the HSK run     | Owner-accepted (2026-12-28)  |
| `session-miss`                             | the tip changes with the word's tones; the frame's sentence is the one for a 3rd then neutral tone | Owner-accepted (2026-12-28)  |
| `session-miss`, `session-read`, word sheet | "Audio is unavailable right now." shows when a Play button can make no sound; no frame draws it    | To confirm by the owner      |
| `session-read`                             | "The passage could not load." replaces the passage on a failed load; no frame draws it             | To confirm by the owner      |
| `session-summary`                          | no "Next review" line for a guest, or when nothing is due tomorrow                                 | Owner-accepted (2026-12-28)  |
| `today-resume`                             | a run left from an earlier day is not offered again                                                | Owner-accepted (2026-12-28)  |

The per-step minutes (`review_due` 8, `new_words` 4, story 51-2) are confirmed by the owner and kept. They replace
nothing and are not a wireframe difference, so they have no row here.

One spine issue: the `Alert` action button is under 44px (coji831/spine#16); Today's error notice passes a full-size
`Button` as the alert's content until it is fixed.

### Run order (2026-12-28)

The run reviews every word (due, then new) once, then reads once, writes the due characters (HSK focus only), and
asks for one sentence. The saved run keeps its words (`SessionRun.state`), so a resume shows the same ones. A new
account is offered new words from its first day (the daily plan's own cold-start rule is unchanged).

### Writing save without a tone check (fixed 2026-12-28)

`POST /v1/study/handwriting/rate` required a passed tone check, so a learner without one lost each writing result while
the screen read "Saved". The requirement is removed: BM-3 (story 29-4) closes only the track study queues. Sign-in, the
admin refusal and the writing release flag stay. The outbox still reads "Saved" after any other permanent refusal.
The same screen reads "1 strokes".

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

The repo `Sheet` (`apps/frontend/src/shared/components/Sheet/Sheet.tsx`) is repo-owned, not spine; the owner confirms
this placement. Every component named above was checked to exist in `apps/frontend/src`.

**State list per control** (spine sets, as the UI/UX pass recorded them; each is re-checked against the spine contract
at build): Button: default, hover, focus, pressed, disabled, loading. Input: default, hover, focus, disabled, error.
Progress: default, hover, focus, pressed, disabled, loading, empty, error, success. Alert and Skeleton are not
interactive; the screen-level states carry their state. Each story's "Screens" table lists the rows that apply to a
screen; a row that does not apply carries its reason. The owner confirms the loading, empty and error rows.

**Screen-level states:** loading (`today-loading`), error (`today-error`, `session-savefail`), offline
(`today-offline`), resume (`today-resume`), expired (`session-expired`), empty (`today-done`). No guest state is here;
guest states are epic 52.
