# Story 55-13: Mock results by part (frontend)

**Status:** planned

## Requirement

**As a** learner, **I want** my mock results by part, the topics I missed, and a way to study the misses, **so that** I
know what to study next.

### Acceptance criteria

- [ ] `test-results` shows the total and each part, both parts side by side (verify: screen check).
- [ ] The pass line reads "60%" with no "(to confirm)" text; the band uses the shared pass constant (verify: component test).
- [ ] "Misses by topic" groups missed items by `topic`; `null` shows "Unsorted" (verify: component test).
- [ ] "Study the misses" opens `hsk-grammar`, "Skip words I got right" and "Back to HSK" work as the frame shows (verify: screen check).

### Screens

| Screen       | Frame          | Controls (variant · text → target)                                                                             | States                             | Value sources                                        |
| ------------ | -------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------- |
| test-results | `test-results` | button · "Study the misses" → `hsk-grammar`; button · "Back to HSK" → `hsk`; button · "Skip words I got right" | default, loading, error, no misses | attempt from S5; `topic` from S4 (null = "Unsorted") |

### Rules

- Pass mark is `PREDICTION_PASS_THRESHOLD` (60) on the backend; the frontend `EXAM_PASS_PERCENT` (60) must be tied to it.
  Open item in the epic README (owner or this story decides).
- Topic backfill is a content task (owner); until it runs, every miss lands in "Unsorted".
- "Report" is not on this screen (deferred to epic 57).

## Verification

| Command                                                               | Result                                 |
| --------------------------------------------------------------------- | -------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | <pass, or the key line of the failure> |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | <pass, or the key line of the failure> |
| `npm run check`                                                       | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
