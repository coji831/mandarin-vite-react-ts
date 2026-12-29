---
purpose: "Epic 52 plan: first visit, guest sample, account, skippable goal and listening practice"
status: completed
last-verified: 2026-12-29
type: epic
---

# Epic 52: First visit

**Status:** completed

## Goal

Give a visitor something to learn before asking for an account, and take a new learner to Today without a lock.

## Scope

**In:** 21 screens (the epic 52 row of the [screen map](../../planning/epics-50-58.md#screen-map)).
**Out:** Progress counts -> 53; reader screens -> 54; HSK pages -> 55; Settings, Library, Profile -> 57.

## Seam contracts

- `User.startSkippedAt`, `User.toneCheckSkippedAt` — nullable dates — owned by 52; read by Today.
- `GET /v1/preferences/first-run` -> `{ startSkipped, toneCheckSkipped }`; `PUT` sets or clears one — owned by 52.
- Guest sample record — `localStorage`, `{ word, rating, doneAt, userId? }` — owned by 52; read by guest Today and the carry step.

## Requirements: build, stub or blocked

| Requirement                          | Mark           | Note                                                             |
| ------------------------------------ | -------------- | ---------------------------------------------------------------- |
| Spoken tone check                    | blocked        | no tone scorer is configured (Epic 31 M2)                        |
| Listening practice, the tone step    | build          | reads `GET /v1/tone-gate/drills`; audio from text to speech      |
| Goal choice                          | build on reuse | `POST /v1/goal-router/decisions` and `PUT /v1/preferences/focus` |
| Minutes a day                        | dropped        | nothing uses it (owner, 2026-12-28)                              |
| Guest sample                         | build          | one fixed word and sentence, no new API                          |
| Carry the sample rating              | build on reuse | `POST /v1/review/result`                                         |
| "Speaking this week", Feedback entry | blocked        | epics 56 and 57                                                  |

## Data and guards

| Value          | Endpoint and fields                                                                                    | Storage                                      | Guard                             | Limit, expiry                                   |
| -------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------- | --------------------------------- | ----------------------------------------------- |
| focus          | `PUT /v1/preferences/focus` `{ focus }`                                                                | `User.focusPreference`; guest `localStorage` | signed in                         | none                                            |
| track          | `POST /v1/goal-router/decisions` `{ objective, horizon, handwriting }`                                 | `PhaseGate`                                  | signed in, not admin              | none                                            |
| skipped steps  | `GET`/`PUT /v1/preferences/first-run`                                                                  | two new `User` columns (migration)           | signed in; write refused to admin | goal skip: saving a focus; tone skip: finishing |
| drills         | `GET /v1/tone-gate/drills`                                                                             | `ToneGateDrill`                              | none (public)                     | 20 rows                                         |
| drill audio    | `POST /v1/tts` per character                                                                           | cache                                        | optional sign-in                  | generated audio quota                           |
| sample         | none                                                                                                   | guest sample record                          | none                              | one per device                                  |
| carried rating | `POST /v1/review/result` `{ itemType: "word", itemId, rating, skillDimension: "digital_recognition" }` | `SrsCardState`                               | signed in, not admin              | sent once; record cleared on success            |

## How flows repeat

- Listening practice: 20 pairs one at a time; each shows right or wrong before the next; leaving part way starts again.
- Guest sample: one word (card, answer, sentence), once; a finished sample opens `today-guest-done`.

## States

| State            | Where                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Guest            | `today-guest`, `today-guest-done`, the sample; no path to the listening practice              |
| New account      | `start`; after Skip, `today-nofocus`; after Do this later, `today-tone-reminder`              |
| Error            | `start-savefail`, `tone-error`, `register-error`, `login-error`, `today-carry-failed`         |
| Loading          | `today-loading` for Today; buttons show their loading state on submit                         |
| Offline          | Sign in, create account and the practice load show their error state                          |
| Stale saved data | A guest sample from an earlier day stays done; a record marked for another account is ignored |

## Impact

- `/` for a guest: `DashboardGuest` is replaced by guest Today.
- `/session` for a guest: the 5-word run is replaced by the sample; `?type=` review is unchanged.
- `/start`, `/start/tone`: one question and the listening practice; guests are sent to `/`.
- Callers of those two routes: `DashboardPage` "Study setup" links (removed), `WordPopover`, `WordSheet`,
  `TransitionSteps`, the legacy redirects, `goal-router-capture.e2e.mjs`; unreachable after this epic:
  `GoalRouterWizard`, `GoalRouterCommitArea`, `useToneGate`; unrouted: `DailyPlanStrip`.
- Menu (epic 50's screen): two signed-in entries are added.
- Register: a new account goes to `/start`; sign in still returns to where it came from.
- Existing accounts see no new note: the notes need a recorded skip.

## Stories

| #    | Story                                                      | Status    | Commit |
| ---- | ---------------------------------------------------------- | --------- | ------ |
| 52-1 | [No locks between study paths](story-52-1-no-walls.md)     | completed | —      |
| 52-2 | [Start screen and skipped steps](story-52-2-start.md)      | completed | —      |
| 52-3 | [Listening practice](story-52-3-listening.md)              | completed | —      |
| 52-4 | [Create account and sign in](story-52-4-account.md)        | completed | —      |
| 52-5 | [Guest Today and sample](story-52-5-guest.md)              | completed | —      |
| 52-6 | [Carry the sample into the account](story-52-6-carry.md)   | completed | —      |
| 52-7 | [Today notes for skipped steps](story-52-7-today-notes.md) | completed | —      |
| 52-8 | [Screen check](story-52-8-screen-check.md)                 | completed | —      |

## Acceptance criteria

- [x] A guest finishes the sample and keeps it on the device; creating an account moves the rating over. Met: local walk on the audit database (2026-12-29). The guest record held 茶 `good` before sign-up and was cleared after; the new account's `SrsCardState` holds `w_00036` (茶) with `studyCount` 1 and `correctCount` 1, created at registration.
- [x] A new account can skip both steps and start a run; nothing is locked by the tone step or the chosen path. Met: the walk skipped listening with "Do this later", Today showed the skipped-listening note, and Start ran a session to "Session done".
- [x] After either goal choice, saving a word works. Met: after choosing Everyday talk, saving 学 from the passage popover showed "Saved" and "Added to your review queue"; the `SrsCardState` row was written for the account.
- [x] The 21 screens match their frames, controls, states and value sources; `screens.e2e.mjs` runs with `EPIC` = 52. Met: `e2e:screens` with `EPIC=52` gave 164 PASS, 0 FAIL, exit 0 after `6ba14637`.

## Deferrals

- Minutes a day -> no epic; returns when something sizes a run by it.
- Feedback entry, Settings fields -> epic 57.
- The spoken tone check -> when Epic 31 M2 configures a scorer.

## Launch preconditions

- **Migration (OPERATING):** the two `User` columns are applied before the deploy.

## Verification (at close)

Run 2026-12-29 on branch `epic-52-first-visit`, HEAD after commit `6ba14637`.

| Gate                       | Command                                                          | Result                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 2 row 13              | `npm run check` (13 gates)                                       | pass                                                                                                                                                                                                                                                                                                                                                                                                                               |
| registry stories           | `npm run check:registry-stories`                                 | pass (45 shared components)                                                                                                                                                                                                                                                                                                                                                                                                        |
| module boundaries          | `npm run check:module-boundaries`                                | pass                                                                                                                                                                                                                                                                                                                                                                                                                               |
| page inventory             | `npm run check:page-inventory`                                   | pass (30 entries)                                                                                                                                                                                                                                                                                                                                                                                                                  |
| gate 10 typecheck          | backend typecheck                                                | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                             |
| gate 6 unit                | `npm run test:full`, `NODE_OPTIONS=--no-experimental-webstorage` | exit 0; the flag is needed on Node 26 (KF-011)                                                                                                                                                                                                                                                                                                                                                                                     |
| integration                | `npm run test:integration` (apps/backend)                        | 65/65 files, 554/554 tests, exit 0; disposable container `pinyinpal-audit-db` on localhost:5433, not Neon                                                                                                                                                                                                                                                                                                                          |
| gate 7 storybook           | `npm run test-storybook`                                         | 69/69 files, 299/299 tests, exit 0                                                                                                                                                                                                                                                                                                                                                                                                 |
| gate 9 design (foundation) | `npm run design-audit:foundation`                                | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                             |
| design (repo-wide)         | `npm run design-audit`                                           | 278 errors, none in epic 52 files; baseline not compared to main (open item)                                                                                                                                                                                                                                                                                                                                                       |
| gate 24 screens            | `npm run e2e:screens` with `EPIC=52`                             | 164 PASS, 0 FAIL, exit 0 (re-run after `6ba14637`)                                                                                                                                                                                                                                                                                                                                                                                 |
| class catalog              | `npm run check:class-catalog`                                    | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 11                         | frontend audit (`.claude/skills/frontend-audit/SKILL.md`)        | pass with an owner-accepted exception: the first run FAILED on two design-audit errors in `FirstVisit.css`, fixed in `6ba14637`; `design-audit:foundation` exit 0; first-visit design-audit count 0; repo-wide lint 0 errors. Residual MEDIUM/LOW findings are in open items and owner-accepted                                                                                                                                    |
| 12                         | backend audit (`.claude/skills/backend-audit/SKILL.md`)          | PASS, no HIGH findings; 2 MEDIUM tracked in open items                                                                                                                                                                                                                                                                                                                                                                             |
| gate 21 commit message     | `npm run check:commit-message`                                   | 18 checked, 0 findings, 3 warnings (two docs commits touch `apps/frontend/e2e/screens.e2e.mjs`; commit count note)                                                                                                                                                                                                                                                                                                                 |
| device walk (manual)       | local backend on `pinyinpal-audit-db`, not Neon                  | walked: guest sample completes; new account, goal step, listening skipped, lands on Today with the skipped-listening note; sign out then sign in keeps state; mobile 375 px Today with bottom navigation; desktop checked. Not walked: a run started from Today after skipping; saving a word after a goal choice; the tone drill (20 items); a full keyboard pass over every screen; the guest-to-account rating carry-over check |
| epic close check           | `npm run epic:close -- --check`                                  | fails with 12 findings, none on epic 52: owner-ack lines missing for `epic-status` flips on epics 37-45, 47, 48, 50 and epic 40 gate 11 not recorded PASS; epic 52 has no findings after its close (its status is `completed`, all four ACs ticked)                                                                                                                                                                                |
| system map                 | `npm run generate:system-map`, then `npm run check:system-map`   | recorded in the surface table below                                                                                                                                                                                                                                                                                                                                                                                                |

### Surface table (at close)

| Surface                                                          | Outcome                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                           | verified current for the epic 52 lines: `GET /v1/study/queue` has no tone-gate lock since epic 52; the first-visit feature folder exists; the state pattern is Zustand with `AuthContext`. Other lines not re-measured in this run (open item). |
| `README.md`, `apps/backend/README.md`, `apps/frontend/README.md` | verified current: no epic 52 reference; not re-measured in this run                                                                                                                                                                             |
| `docs/knowledge-base/`, `docs/guides/`                           | no extraction this run; KF-011 in `docs/guides/testing/known-failures.md` is the existing record of the Node 26 flag. Branch changes to `.claude/rules/` and `docs/guides/design/` were not opened in this run (open item)                      |
| `docs/coverage.md`, `docs/README.md`                             | regenerated with `npm run generate:system-map`; `check:system-map` result in the verification table                                                                                                                                             |
| Epic and story docs                                              | epic `status: active` and `**Status:** planned` kept (owner decides closure); stories 52-1 and 52-8 `planned`, 52-2 to 52-7 `completed`; story Commit column still `—`, to be filled by the close sweep                                         |
| `.claude/rules/`, `.claude/skills/` changed on the branch        | not opened in this run; the rules and skills the close used were read as they stand                                                                                                                                                             |

Route check: `GET` and `PUT /v1/preferences/first-run` are declared in `apps/backend/src/modules/preferences/nest/first-run-preference-nest.controller.ts` and match `ROUTE_PATTERNS.preferencesFirstRun`.

## Decisions

Owner, 2026-12-28:

- The tone step is the listening practice (replaces the spoken 20-pair check, which has no scorer). It locks nothing
  and passes nothing.
- The start screen asks the goal only.
- The guest sample is one fixed word and sentence, and its rating moves to a new account.
- The skipped-step notes show only after a skip.
- Create account keeps Confirm password and Display name.

Approved by the owner with this plan, 2026-12-28:

- A goal choice sends `horizon: open`, `handwriting: some`, which gives the standard HSK track for both choices, so no
  writing is closed. Everyday talk maps to `everyday`, HSK exam to `certification`.
- Removing locks includes the writing refusal for the `fast_casual` track, recorded as a new business decision that
  replaces BM-3 and the one-way bridge of BM-4.
- "Do this later" is recorded and shows its note the same way Skip does.
- A rate-limited sign in or create account shows "Too many tries. Wait a minute." (no frame draws it).

Changed after the independent plan audit; approved by the owner, 2026-12-28:

- Finish practice opens Today and clears the reminder, which now reads "You skipped listening practice".
- Drill audio is text to speech of each character.
- Sign in and create account read the server's error code.

Settled from the audit's other findings, 2026-12-28. The first two are the owner's answers; the rest are in the
story rules, approved by the owner 2026-12-28:

- Skip sets the standard HSK track when the account has none, so saving a word works.
- Existing accounts open the goal choice and listening practice from two Menu entries.
- Guests are sent from `/start` to `/`; the sample has no load error and `guest-error` is dropped.
- Today's skip notes show only on the plan view, one at a time.

## Differences from the wireframe

| Screen     | Difference        | Class         |
| ---------- | ----------------- | ------------- |
| Guest menu | no Feedback entry | Later epic 57 |

## Audit findings, fixed 2026-12-29

An external audit at `d41d3e83` found these. The owner agreed the answers below on 2026-12-29.

- An ended sign-in during a run now stays on the run, not the guest sample.
- Start, listening practice, guest and account screens follow their frames: buttons stacked at the bottom, one
  Close, choices as two halves, no account card.
- Today's notes are one notice each, with no extra controls under them.
- A focus save clears the goal skip only; the listening reminder stays until the practice is finished.
- Play on the tones frame speaks 妈 麻 马 骂 吗.
- Six unused imports, the admin write-refusal list and this file's format are fixed.

Not run after the fixes: `test:integration`, `e2e:screens`, and a walk on a real backend.

## Open items

- **Closure (2026-12-29):** all four acceptance criteria are met. AC1 (guest rating carry-over), AC2 (run start after skip) and AC3 (save after a goal choice) were walked on the local audit database. Stories 52-1 and 52-8 are completed.
- **Owner-accepted at close, not verified:** the owner closed the epic with these items open and recorded them as accepted, not as passed. (a) The tone drill, 20 items, not walked. (b) A full keyboard pass over every screen, not done. (c) The 40 drill syllables still need a person to listen (seed audit, story 52-3). (d) Migration `20261228141959_add_user_first_run_skips` must be applied to Neon before any deploy.
- **Backend audit, MEDIUM:** `FirstRunPreferenceService` writes the track before the skip (non-atomic on failure); the preferences module imports goal-router and progression across modules.
- **Backend audit, LOW:** `FocusPreferenceRepository.save` clears `startSkippedAt` (a side effect in the repository); unused `_req` parameter in `quiz-nest.controller.ts:342`; `apps/backend/docs/api/README.md` not checked against the new route.
- **Frontend audit residuals, MEDIUM/LOW:** view components with no story (StartScreenView, GuestSampleView, GuestTodayView, ListeningPracticeView, RunFrame, RunSteps, SessionRunView, SessionSummary, WriteSteps, NewWordSteps, SentenceStep, TodayBackView, TodayResumeView, TodayStateViews, TodayView, RegisteredOnlyRoute, PersistenceStates); confirm whether stories are required. `WriteSteps.css` literals (`--canvas-size: 160px`, 1px dashed border); `FirstVisit.css` `outline-offset: 2px` literal; stale `#646cff` in `LoginForm.tsx` and `RegisterForm.tsx` header comments; `justify-content: center` kept on the spine RadioGroup option with a comment (spine RadioGroup takes no className).
- **Repo-wide design-audit:** 278 errors, none in epic 52 files; baseline not compared to main.
- **Node version:** tests need Node 24, or `NODE_OPTIONS=--no-experimental-webstorage` on Node 26 (KF-011).
- **System map warning:** `check:system-map` passes, but warns that `apps/backend/docs/design.md` declares 34/35 modules (missing `session-run`). Not in epic 52's scope; not changed in this run.
- **epic:close check:** 12 findings on epics 37 to 50 (owner-ack lines, epic 40 gate 11), none on epic 52; not changed in this run.
- **Seed audit (story 52-3):** a person listens to the 40 drill syllables.
- **Database migration:** `20261228141959_add_user_first_run_skips` is applied to Neon before the deploy.
- **e2e fixtures:** `screens.e2e.mjs` is untyped, so its fake data is not checked against the shared types.
- **Leftovers from story 52-1:** unused `TONE_GATE_REQUIRED` and `HANDWRITING_SUPPRESSED` messages; unrouted `DailyPlanStrip`.
- **Signed-in session summary:** no "Save by creating an account" button (`signedOff: 2026-12-28`).

## Design note

**Approved by the owner with the first plan, 2026-12-28; and the listening screens 2026-12-28.** Components: spine `Button` (primary, secondary), `Input`, `Alert`, `Progress`, `Skeleton`;
repo `LoginForm`, `RegisterForm`. Each is re-checked against its spine states at build.
