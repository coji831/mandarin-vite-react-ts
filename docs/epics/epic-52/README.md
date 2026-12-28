---
purpose: "Epic 52 plan: first visit, guest sample, account, skippable goal and listening practice"
status: active
last-verified: 2026-12-28
type: epic
---

# Epic 52: First visit

**Status:** planned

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
| skipped steps  | `GET`/`PUT /v1/preferences/first-run`                                                                  | two new `User` columns (migration)           | signed in; write refused to admin | cleared by saving a focus or finishing practice |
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
| 52-1 | [No locks between study paths](story-52-1-no-walls.md)     | planned   | —      |
| 52-2 | [Start screen and skipped steps](story-52-2-start.md)      | completed | —      |
| 52-3 | [Listening practice](story-52-3-listening.md)              | completed | —      |
| 52-4 | [Create account and sign in](story-52-4-account.md)        | completed | —      |
| 52-5 | [Guest Today and sample](story-52-5-guest.md)              | completed | —      |
| 52-6 | [Carry the sample into the account](story-52-6-carry.md)   | completed | —      |
| 52-7 | [Today notes for skipped steps](story-52-7-today-notes.md) | completed | —      |
| 52-8 | [Screen check](story-52-8-screen-check.md)                 | planned   | —      |

## Acceptance criteria

- [ ] A guest finishes the sample and keeps it on the device; creating an account moves the rating over.
- [ ] A new account can skip both steps and start a run; nothing is locked by the tone step or the chosen path.
- [ ] After either goal choice, saving a word works.
- [ ] The 21 screens match their frames, controls, states and value sources; `screens.e2e.mjs` runs with `EPIC` = 52.

## Deferrals

- Minutes a day -> no epic; returns when something sizes a run by it.
- Feedback entry, Settings fields -> epic 57.
- The spoken tone check -> when Epic 31 M2 configures a scorer.

## Launch preconditions

- **Migration (OPERATING):** the two `User` columns are applied before the deploy.

## Verification (at close)

| Gate   | Command                | Result  |
| ------ | ---------------------- | ------- |
| Tier 2 | `quality-gates` Tier 2 | pending |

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
| Login      | "Don't have an account?" line above the link; the frame shows only the button | Open, owner to class or remove |
| Auth design doc | `features/auth/docs/design.md` still describes the old "Register" and "Login" links | Doc drift, to fix |

## Open items for external audit

Recorded 2026-12-28 for an external audit. Status as of the last build; none is closed.

- **Epic status:** README `Status` is `planned`. Acceptance criteria 1 (21 screens match frames) and 2 (e2e fake data uses shared types) are not met. The epic is not closed.
- **Screen check (story 52-8):** `npm run e2e:screens` with `EPIC=52` has never been run. No screen has been checked visually against its frame. The e2e entries for the 21 ids were added from code reading.
- **e2e fixtures:** `apps/frontend/e2e/screens.e2e.mjs` is untyped `.mjs`; its fake data is not checked against the shared types. No shared drill type exists.
- **Copy and labels:** the built copy was aligned to the wireframe for the error notices, the register and login headings, buttons, links and field labels. The login page still has the "Don't have an account?" line (see Differences).
- **Signed-in session summary:** the "Save by creating an account" button is kept off the signed-in summary under a dated note (`signedOff: 2026-12-28`). The wireframe draws it there.
- **Database migration:** `apps/backend/prisma/migrations/20261228141959_add_user_first_run_skips` (the two nullable `User` columns) is not applied to the Neon database. The launch precondition needs an owner-run migrate deploy before the first-run endpoints work there.
- **Unplanned database changes:** a `prisma migrate dev` run during story 52-2 applied three pre-existing migrations to the Neon database (`20261227120000_add_user_focus_preference`, `20261228120000_add_session_run`, `20261228130000_add_session_run_state`). The owner accepted them; they are not from this epic.
- **Node version:** tests were run on Node v26 with `NODE_OPTIONS=--no-experimental-webstorage`; the repo pins Node 24. The owner accepted v26.
- **Seed audit (story 52-3):** the rule "all 40 syllables listened to, misread character replaced in seed data" is not done. It needs a person to listen to the audio.
- **Listening practice Play:** the tones frame's Play speaks five tone syllables (妈 麻 马 骂 吗). The wireframe does not say what Play speaks; this is an engineer's choice awaiting review.
- **Backend lint:** six pre-existing ESLint errors (unused variables) in `quiz` and `review` nest files were reported during 52-1 and 52-2; they did not reproduce in a later run. Unverified.
- **Integration tests:** `learner-chain-e2e.test.ts` (52-1) and the `npm run test:integration` run were not executed; they need a disposable `TEST_DATABASE_URL`.
- **Commit permission:** commits were made under "keep commits local" until the owner said "commit allowed" for the register and login label change (`46644530`), and for the earlier local commits in the same reply.
- **Leftovers from story 52-1:** `ERROR_MESSAGES.TONE_GATE_REQUIRED` and `HANDWRITING_SUPPRESSED` remain in `packages/shared-constants` unused; `DailyPlanStrip` is still unrouted and not deleted.

## Design note

**Approved by the owner with the first plan, 2026-12-28; and the listening screens 2026-12-28.** Components: spine `Button` (primary, secondary), `Input`, `Alert`, `Progress`, `Skeleton`;
repo `LoginForm`, `RegisterForm`. Each is re-checked against its spine states at build.
