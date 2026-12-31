# Story 55-14: Quick test screens (frontend)

**Status:** planned

## Requirement

**As a** learner who knows some HSK 1 words, **I want** a 10-question quick test that marks the words I know, and an
undo in Progress, **so that** I skip the words I already know.

### Acceptance criteria

- [ ] `quick-intro` shows "10 questions, about 3 minutes. It only marks words you already know." and "Begin" (verify: screen check).
- [ ] `quick-question` shows "Step 1 of 10" and advances to `quick-result` after the last question (verify: component test).
- [ ] `quick-result` shows "7 of 10 words marked as known" with "You can undo this in Progress" linking to Progress (verify: screen check).
- [ ] A guest's marks are stored on the device; a signed-in learner's are stored on the server (verify: component test for each).

### Screens

| Screen         | Frame            | Controls (variant · text → target)                                   | States                                                                 | Value sources                                        |
| -------------- | ---------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------- |
| quick-intro    | `quick-intro`    | button · "Begin" → `quick-question`; button · "Close" → `hsk`        | default, loading, error                                                | quiz set from S6                                     |
| quick-question | `quick-question` | radio options · meaning; button · "Next"; button · "Close" → `hsk`   | question, last question                                                | the 10 authored questions (S6)                       |
| quick-result   | `quick-result`   | link · "Undo in Progress" → Progress; button · "Back to HSK" → `hsk` | result, guest (device save), save failed ("Focus not saved" copy open) | marks from the submit (S6) or device storage (guest) |

### Rules

- Owner decision: the 10-question set is new and authored; the content owner publishes it before this story merges.
- Owner decision: guest marks are device storage.
- Stale-data copy and expiry for `quick-result` is an open item (owner/product).

## Verification

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | <pass, or the key line of the failure> |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
