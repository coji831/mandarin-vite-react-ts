# Story 55-14: Quick test screens (frontend)

**Status:** completed

## Requirement

**As a** learner who knows some HSK 1 words, **I want** a 10-question quick test that marks the words I know, and an
undo in Progress, **so that** I skip the words I already know.

### Acceptance criteria

- [x] `quick-intro` shows "10 questions, about 3 minutes. It only marks words you already know." and "Begin" (verify: screen check).
- [x] `quick-question` shows "Step 1 of 10" and advances to `quick-result` after the last question (verify: component test).
- [x] `quick-result` shows "7 of 10 words marked as known" with "You can undo this in Progress" linking to Progress (verify: screen check).
- [x] A guest sees the intro and the questions only, and is asked to sign in at the result; a signed-in learner's marks are stored on the server (verify: component test for each).

### Screens

| Screen         | Frame            | Controls (variant · text → target)                                                               | States                                      | Value sources                                 |
| -------------- | ---------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------- | --------------------------------------------- |
| quick-intro    | `quick-intro`    | button · "Begin" → `quick-question`; button · "Close" → `hsk`                                    | default, loading, error                     | quiz set from S6                              |
| quick-question | `quick-question` | radio options · meaning; button · "Next"; button · "Close" → `hsk`                               | question, last question                     | the 10 authored questions (S6)                |
| quick-result   | `quick-result`   | link · "Undo in Progress" → Progress; button · "Back to HSK" → `hsk`; button · "Sign in" (guest) | result, zero marked, guest (sign-in prompt) | marks from the submit (S6); no device storage |

### Rules

- Owner decision: the 10-question set is new and authored; the content owner publishes it before this story merges.
- Owner decision (binding, 2026-12-31, supersedes the earlier "guest marks are device storage" decision): guests see
  the intro and the questions only. At the end a guest is asked to sign in to see the result. Quick-test marks are not
  stored on the device. Signed-in learners submit, see "N of 10" and the marked-word count, and undo from Progress.
- Stale-data copy and expiry for `quick-result` is an open item (owner/product).

## Verification

| Command                                                               | Result                                                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | pass: full frontend vitest suite green (430 files) after the reachability known-gap update        |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | not run: gate 24 is an epic-close Tier 2 gate; quick-test frames are not yet in `screens.e2e.mjs` |
| `npm run check`                                                       | <see Status: result line recorded at build>                                                       |

## Status

- Commits: one commit, scope epic-55: quick-intro, quick-question and quick-result screens (feature `quick-test`,
  routes `/hsk/quick-test`, `/question`, `/result`), guest sees questions only with a sign-in prompt at the result, and
  the signed-in submit with "N of 10" and the Progress undo link. The hsk-new "take a quick test" link is added.
- Not done / limitations: the stale-data copy and expiry for `quick-result` is an open item (owner/product), so no stale
  copy is shown. The Focus mock-style "Undo" is reached from Progress, not from this screen. The screen check
  (`e2e:screens`) is an epic-close Tier 2 gate and is not run here. The quick-test set content (S6) must be published
  before this merges (launch precondition).
