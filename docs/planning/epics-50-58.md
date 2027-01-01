---
purpose: Roadmap for epics 50–58, the UI redesign around two open feature sets, with its build and audit process
status: ratified
last-verified: 2026-12-27
type: planning
---

# Epics 50–58 — UI redesign

**Last Updated:** December 27, 2026

Continues the [epic plan 25–49](epics-25-49.md).

A redesign of routes, pages and layouts around two feature sets, everyday and HSK, open to every learner under
five tabs: Today, Read, Speak, HSK, Progress. These rows are the outline. Each epic has its file under
`epics/`, gets its pack under `docs/epics/` when it is planned, and follows the same
[closure contract](README.md#closure-contract-epics-2749). One PR per epic.

| Gate (dependencies) | Epic                         | What the learner gets                                                 |
| ------------------- | ---------------------------- | --------------------------------------------------------------------- |
| none                | 50 — Shell                   | Five tabs, new addresses, old links redirect                          |
| needs 50            | 51 — Today and daily session | One Start that runs what is due                                       |
| needs 50, 51        | 52 — First visit             | Goal choice, skippable tone practice, guest sample                    |
| needs 50, 51        | 53 — Progress                | Progress counts everything the learner did                            |
| needs 50            | 54 — Reading                 | Linked words, previews, real-life texts                               |
| needs 50, 51        | 55 — HSK and writing         | HSK goal, mock exams, writing from memory, grammar practice           |
| needs 50            | 56 — Speaking                | Timer, log, weekly target, audio drills                               |
| needs 50–56         | 57 — Library, settings, tidy | Kept screens move across, replaced screens are removed                |
| needs 57            | 58 — Launch readiness        | Account export and deletion, security scan, alerts, load and sign-off |

## How each epic runs

Each epic runs its full cycle in this repo. Two stops wait for the owner's review from outside the build:

1. **Plan**, then wait: the plan is reviewed against the screens before building starts.
2. **Build.**
3. **Before the PR merges**, wait: the epic is checked against its screens on the running app, then audited as a
   learner by a reviewer who did not build it.

After each merge, later rows and screen lists are checked and adjusted before the next plan.
Epic 50 is the foundation for the others, so its plan is written ahead, together with this map.

### What each plan, build and close does with the wireframe

- **Plan:** for each owned screen, the story records its frame, each control with its variant, its text, its
  states and the source of each value. A default never removes or contradicts them without the owner's sign-off.
- **Build:** add each screen to `apps/frontend/e2e/screens.e2e.mjs`, run `npm run e2e:screens`, and class each
  difference in the epic README, "Differences from the wireframe". That table lists only what will still differ
  when the epic is done.
- **Close:** `EPIC` in that file is this epic, and no Must or Should is open.

### Differences from the wireframe

The owner's rule, 2026-12-27. Each plan lists the screens it owns and the screens it affects.

| The difference is                                  | Action                                                          |
| -------------------------------------------------- | --------------------------------------------------------------- |
| In the epic's scope                                | **Must** fix                                                    |
| Related to the epic: the epic caused or exposed it | **Should** fix                                                  |
| A later epic's                                     | Won't fix; name the epic                                        |
| A spine bug or gap                                 | Log an issue in coji831/spine, work around it until spine ships |

`apps/frontend/e2e/screens.e2e.mjs` enforces the record: a difference it lists names a later epic, a spine issue
or the owner's sign-off, and its frame checks cover the Menu, the tabs, the sheet's Close and the main button. It
does not see spacing or style, so stop 3 includes laying each wireframe screen over the build
(`verification-artifacts/screens/`) and classing every difference with the table above. Each epic raises `EPIC` in
that file and adds its screens.

## Screen map

The screens are in [`docs/design/ui-redesign/wireframes.html`](../design/ui-redesign/wireframes.html); open it in a
browser. Each id below is a screen there (`wireframes.html#<id>`). The wireframe decides layout, flow and wording;
spine decides the look. All 123 screens have one owner.

| Epic | Screens | Ids                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 50   | 3       | `menu` `menu-guest` `notfound`, plus the tabs and top bar on every screen                                                                                                                                                                                                                                                                                                                                                                                  |
| 51   | 26      | `today-everyday` `today-hsk` `today-back` `today-done` `today-loading` `today-error` `today-offline` `today-resume` `session-front` `session-answer` `session-miss` `session-read` `session-read-rated` `session-write` `session-write-result` `session-sentence` `session-summary` `session-savefail` `session-expired` `session-new` `session-new-answer` `session-word-ni` `session-word-xihuan` `session-word-he` `session-word-cha` `session-word-ma` |
| 52   | 21      | `today-guest` `today-guest-done` `today-nofocus` `today-tone-reminder` `today-carry-failed` `start` `start-savefail` `tone-intro` `tone-intro-2` `tone` `tone-checked` `tone-2` `tone-error` `guest-front` `guest-answer` `guest-read` `guest-summary` `register` `register-error` `login` `login-error`                                                                                                                                                   |
| 53   | 11      | `progress` `progress-empty` `progress-guest` `progress-loading` `progress-error` `progress-expired` `exams` `exams-empty` `exams-loading` `exams-error` `exams-expired`                                                                                                                                                                                                                                                                                    |
| 54   | 20      | `read` `read-guest` `read-empty` `read-loading` `read-error` `reader` `reader-loading` `reader-error` `char-nosave` `typing` `word-ni` `word-xihuan` `word-he` `word-cha` `word-ma` `char-ni` `char-xihuan` `char-he` `char-cha` `char-ma`                                                                                                                                                                                                                 |
| 55   | 14      | `hsk` `hsk-new` `hsk-resume` `hsk-guest` `hsk-grammar` `write` `write-result` `test-intro` `test-question` `test-leave` `test-results` `quick-intro` `quick-question` `quick-result`                                                                                                                                                                                                                                                                       |
| 56   | 7       | `speak` `speak-guest` `speak-prompt` `speak-nomic` `speak-later` `speak-log` `speak-saved`                                                                                                                                                                                                                                                                                                                                                                 |
| 57   | 20      | `library` `library-words` `item-words` `library-radicals` `item-radicals` `library-grammar` `item-grammar` `library-idioms` `item-idioms` `foundations` `assistant` `assistant-limit` `settings` `settings-saved` `settings-guest` `settings-guest-saved` `feedback` `feedback-app` `problem` `feedback-sent`                                                                                                                                              |
| 58   | 1       | `delete`                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### What epics hand to each other

| Contract                                                               | Owner | Used by        |
| ---------------------------------------------------------------------- | ----- | -------------- |
| Route table and redirects, tabs, top menu, which screens hide the tabs | 50    | all            |
| Sheet (bottom sheet on a phone, side panel on desktop)                 | 50    | 51, 54, 56, 57 |
| Daily session: the list of steps and how a step joins it               | 51    | 54, 55         |
| Focus (everyday or HSK): where it is stored and read                   | 51    | 52, 55         |
| Word sheet                                                             | 51    | 54, 57         |
| What counts as activity for Progress                                   | 53    | 51, 54, 55, 56 |

## Notes

- **Before 52:** the business model records that no wall stands between the two feature sets. That replaces
  BM-3 and the one-way bridge in BM-4, and changes only by a BM decision.
- **Phone width, contrast and keyboard use** are met in each epic; 58 takes only what is left.
- **51 may split** in two when planned.

## Carried from epic 53

- **55:** "See results" on a past exam; count "Write" on the HSK page over the same writing list as Progress.
- **56:** record listening and speaking per word, so Progress can count "Hear" and "Say".
- **57:** the due-word review that "See everything waiting" opens moves with the review screens.

## Carried from epic 50

Each moves into the receiving epic's own file when that file is written.

- **51:** raise `EPIC` to 51 in `apps/frontend/e2e/screens.e2e.mjs`.
- **54:** give the reader its Back control (the Menu sits on its own row).
- **55:** the "Back to quizzes" button in four quiz empty states does nothing.
- **56:** the Speak error state has no `h1`; decide whether the `/speak` desktop rail stays icon-only.
- **57:** remove the lexical hub sheet (moved from 54: other screens still use it; its `animation` declaration, `HubSheet.css:15`, is invalid). Give Settings, Profile and the library pages their Back control; add the Feedback menu entry; remove the unused `TopNav`.
