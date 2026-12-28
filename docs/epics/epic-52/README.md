---
purpose: "Epic 52 plan: first visit, guest sample, account, skippable goal and tone check"
status: active
last-verified: 2026-12-28
type: epic
---

# Epic 52: First visit

**Status:** planned

## Goal

Give a visitor something to learn before asking for an account, and take a new learner to Today without a lock.

## Scope

**In:** 27 screens (the epic 52 row of the [screen map](../../planning/epics-50-58.md#screen-map)).
**Out:** Progress counts -> 53; reader screens -> 54; HSK pages -> 55; Settings, Library, Profile -> 57.

## Seam contracts

- `User.startSkippedAt`, `User.toneCheckSkippedAt` — nullable dates — owned by 52; read by Today.
- `GET /v1/preferences/first-run` -> `{ startSkipped, toneCheckSkipped }`; `PUT` sets one — owned by 52.
- Guest sample record — `localStorage`, `{ word, rating, doneAt }` — owned by 52; read by guest Today and the carry step.

## Requirements: build, stub or blocked

| Requirement                                    | Mark           | Note                                                             |
| ---------------------------------------------- | -------------- | ---------------------------------------------------------------- |
| Tone check with 20 pairs, scoring, guest limit | build on reuse | `features/tone-gate`, `POST /v1/tone-gate/attempts`              |
| Listening practice                             | build          | client only; reads `GET /v1/tone-gate/drills`                    |
| Goal choice                                    | build on reuse | `POST /v1/goal-router/decisions` and `PUT /v1/preferences/focus` |
| Minutes a day                                  | dropped        | nothing uses it (owner, 2026-12-28)                              |
| Guest sample                                   | build          | one fixed word and sentence, no new API                          |
| Carry the sample rating                        | build on reuse | `POST /v1/review/result`                                         |
| "Speaking this week", Feedback entry           | blocked        | epics 56 and 57                                                  |

## Data and guards

| Value          | Endpoint and fields                                                    | Storage                                      | Guard                             | Limit, expiry                        |
| -------------- | ---------------------------------------------------------------------- | -------------------------------------------- | --------------------------------- | ------------------------------------ |
| focus          | `PUT /v1/preferences/focus` `{ focus }`                                | `User.focusPreference`; guest `localStorage` | signed in                         | none                                 |
| track          | `POST /v1/goal-router/decisions` `{ objective, horizon, handwriting }` | `PhaseGate`                                  | signed in, not admin              | none                                 |
| skipped steps  | `GET`/`PUT /v1/preferences/first-run`                                  | two new `User` columns (migration)           | signed in; write refused to admin | cleared by saving a focus or passing |
| tone result    | `GET /v1/tone-gate/status`, `POST /v1/tone-gate/attempts`              | `PhaseGate.toneGatePassed`; guest cookie     | optional sign-in, not admin       | guest daily limit, as built          |
| sample         | none                                                                   | guest sample record                          | none                              | one per device                       |
| carried rating | `POST /v1/review/result` `{ itemType: "word", itemId, rating }`        | `SrsCardState`                               | signed in, not admin              | sent once; record cleared on success |

## How flows repeat

- Tone check: 20 pairs one at a time; progress is kept on the device and resumes; the result comes once, after pair 20.
- Listening practice: the same 20 pairs; each shows right or wrong before the next; nothing is saved.
- Guest sample: one word (card, answer, sentence), once; a finished sample opens `today-guest-done`.

## States

| State            | Where                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Guest            | `today-guest`, `today-guest-done`, the sample, tone check with a daily limit                         |
| New account      | `start`; after Skip, `today-nofocus`; after Do this later, `today-tone-reminder`                     |
| Error            | `start-savefail`, `tone-error`, `register-error`, `login-error`, `guest-error`, `today-carry-failed` |
| Loading          | `today-loading` for Today; buttons show their loading state on submit                                |
| Offline          | Sign in, create account and scoring show their error state                                           |
| Stale saved data | A tone check left part way resumes; a guest sample from an earlier day stays done                    |

## Impact

- `/` for a guest: `DashboardGuest` is replaced by guest Today.
- `/session` for a guest: the 5-word run is replaced by the sample; `?type=` review is unchanged.
- `/start`: the 4-question goal wizard is replaced by one question. Callers to check: `DailyPlanStrip`,
  `WordPopover`, `WordSheet`, `TransitionSteps`, `GoalRouterCommitArea`.
- Register: a new account goes to `/start` instead of Today; sign in still returns to where it came from.
- Existing accounts see no new note: the notes need a recorded skip.

## Stories

| #    | Story                                                              | Status  | Commit |
| ---- | ------------------------------------------------------------------ | ------- | ------ |
| 52-1 | [No locks between study paths](story-52-1-no-walls.md)             | planned | —      |
| 52-2 | [Start screen and skipped steps](story-52-2-start.md)              | planned | —      |
| 52-3 | [Tone check screens](story-52-3-tone-check.md)                     | planned | —      |
| 52-4 | [Listening practice without a microphone](story-52-4-listening.md) | planned | —      |
| 52-5 | [Create account and sign in](story-52-5-account.md)                | planned | —      |
| 52-6 | [Guest Today and sample](story-52-6-guest.md)                      | planned | —      |
| 52-7 | [Carry the sample into the account](story-52-7-carry.md)           | planned | —      |
| 52-8 | [Today notes for skipped steps](story-52-8-today-notes.md)         | planned | —      |
| 52-9 | [Screen check](story-52-9-screen-check.md)                         | planned | —      |

## Acceptance criteria

- [ ] A guest finishes the sample and keeps it on the device; creating an account moves the rating over.
- [ ] A new account can skip both steps and start a run; nothing is locked by the tone check or the chosen path.
- [ ] After either goal choice, saving a word works.
- [ ] The 27 screens match their frames, controls, states and value sources; `screens.e2e.mjs` runs with `EPIC` = 52.

## Deferrals

- Minutes a day -> no epic; returns when something sizes a run by it.
- Feedback entry, Settings fields -> epic 57.

## Launch preconditions

- **Migration (OPERATING):** the two `User` columns are applied before the deploy.

## Verification (at close)

| Gate   | Command                | Result  |
| ------ | ---------------------- | ------- |
| Tier 2 | `quality-gates` Tier 2 | pending |

## Decisions

Owner, 2026-12-28:

- The tone check is the built 20 pairs; it locks nothing.
- Without a microphone: a listening practice that saves and passes nothing, so the reminder stays.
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

## Differences from the wireframe

| Screen     | Difference        | Class         |
| ---------- | ----------------- | ------------- |
| Guest menu | no Feedback entry | Later epic 57 |

## Design note

**Approved by the owner with this plan, 2026-12-28.** Components: spine `Button` (primary, secondary), `Input`, `Alert`, `Progress`, `Skeleton`;
repo `PitchRecorderSlot`, `LoginForm`, `RegisterForm`. Each is re-checked against its spine states at build.
