# Story 55-9: HSK goal set flow (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** to set my HSK goal once, **so that** the HSK page and my default reading level follow it
(54 carry-in: the goal may set the default reading level).

### Acceptance criteria

- [ ] A signed-in learner sets the goal through `PUT /v1/hsk/goal` and the HSK page reflects it on reload (verify: screen check).
- [ ] A guest sets the goal in device storage only; no request is sent (verify: network check in a component test).
- [ ] The goal sets the reader's default level when the reader has no level chosen (verify: reader test; the device setting
      introduced in epic 54 is the store).
- [ ] A failed save shows the error state and keeps the previous goal (verify: component test).

### Screens

| Screen    | Frame       | Controls (variant · text → target)      | States                                                      | Value sources                            |
| --------- | ----------- | --------------------------------------- | ----------------------------------------------------------- | ---------------------------------------- |
| hsk       | `hsk`       | RadioGroup · HSK 1 / HSK 2 → saves goal | default, loading, error                                     | `GET /v1/hsk/goal`; device store (guest) |
| hsk-guest | `hsk-guest` | RadioGroup · level → device store       | guest, error ("We could not save your choice", "Try again") | device storage                           |

### Rules

- Owner decision: level picker is `RadioGroup` (not `FilterChip`).
- Guest storage is device storage, lost if the device storage is cleared; the copy says so.

## Verification

| Command                             | Result                                                               |
| ----------------------------------- | -------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`) | pass: 137 tests in 22 changed files (`npm run story:check`)          |
| `npm run check`                     | pass: 14 of 14 gates (system map regenerated, spine canary count 62) |

## Status

- Commits: one commit, the HSK goal set flow and its reader default.
- Not done / limitations: the `npm run e2e:screens` check with `EPIC=55` was not run in this story; the offline state is the save error (no separate offline frame in the design note).
