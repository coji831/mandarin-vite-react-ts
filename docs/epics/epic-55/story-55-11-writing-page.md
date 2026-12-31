# Story 55-11: Writing practice and result (frontend)

**Status:** planned

## Requirement

**As a** learner, **I want** to write a character from memory and see how I did, **so that** I can practise HSK writing.

Writing practice lives in `apps/frontend/src/features/writing-practice`; the feature exports `SUBSET_CHARACTERS` from
`constants/subset.ts`, which this story expands to 102 characters with 茶 and 喝 (matching S1).

### Acceptance criteria

- [ ] `write` picks from the official list of the level and checks strokes where stroke data exists (verify: component test).
- [ ] Where a character has no stroke data, `write` offers self-grade and records it through S7 (verify: component test).
- [ ] `write-result` shows the correct count and "Next character" (verify: screen check).
- [ ] The writing canvas is a temporary local component in `writing-practice`, registered in `.github/component-registry.json`,
      with a spine issue logged to replace it (verify: registry entry present; issue link in Status).
- [ ] "Report" on `write` does not navigate; its destination is deferred to epic 57 (verify: frame check).

### Screens

| Screen       | Frame          | Controls (variant · text → target)                                                                                                        | States                                     | Value sources                                   |
| ------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------- |
| write        | `write`        | RadioGroup · character pick; canvas (temporary local) · writing area; buttons · "Show strokes", "Clear", "Check"; button · "Back" → `hsk` | default, self-grade, no stroke data, error | `SUBSET_CHARACTERS` (S1); strokes where present |
| write-result | `write-result` | button · "Done" → `hsk`; button · "Next character" → `write`                                                                              | correct, partial                           | stroke result from S7 or self-grade             |

Rows that do not apply: `write-result` has no canvas.

### Rules

- Owner decision: canvas is temporary local; spine issue logged.
- The count "Correct: 9 of 9 strokes" is derived from the stroke check, not typed.
- Stroke data coverage for the 102-character list is an open item (owner/content).

## Verification

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | <pass, or the key line of the failure> |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
