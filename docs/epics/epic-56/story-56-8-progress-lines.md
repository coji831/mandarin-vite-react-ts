# Story 56-8: Progress Hear and Say lines (frontend)

**Status:** planned

## Requirement

**As a** signed-in learner, **I want** to see how many words I have heard and said, **so that** speaking shows beside
reading and writing.

Depends on 56-3, 56-6 and 56-7. Last story of the epic.

### Acceptance criteria

- [ ] Progress shows "Hear {n}" and "Say {n}" and no "Hear and Say not counted yet" (verify: component tests).
- [ ] `EPIC=56 npm run e2e:screens --workspace=@mandarin/frontend` has no Must or Should open.

### Screens (UI stories only; omit otherwise)

| Screen     | Frame      | Controls (variant · text → target) | States                          | Value sources             |
| ---------- | ---------- | ---------------------------------- | ------------------------------- | ------------------------- |
| `progress` | `progress` | unchanged                          | other progress states unchanged | `words.hear`, `words.say` |

### Rules

- `features/progress/components/ProgressViews.tsx`.
- In `apps/frontend/e2e/screens.e2e.mjs`, the default `EPIC` becomes 56 and the `progress` difference is recorded as
  signed off 2027-01-01.

## Verification

| Command                                              | Result  |
| ---------------------------------------------------- | ------- |
| `npm test`                                           | not run |
| `npm run e2e:screens --workspace=@mandarin/frontend` | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
