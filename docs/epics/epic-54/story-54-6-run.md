# Story 54-6: Read step in the daily run

**Status:** planned

## Requirement

**As a** learner, **I want** today's reading to be a real next text, **so that** the run teaches something new.

Replaces the three epic 51 stubs: the first library passage, pinyin as "meaning", and no slow playback.

### Acceptance criteria

- [ ] The step list returns `read` (count 1) when the learner has an unfinished text at HSK 1 and has finished none today.
- [ ] The run shows that text's first sentence, its translation behind "Show meaning", and "Play slowly".
- [ ] Completing the step marks nothing finished; the text stays on the list until it is read in the reader.
- [ ] Today's review count does not include the read step; "Read 1 short story" shows only when the step exists.
- [ ] With nothing to review, Today's plan line has no "Review 0 words" part and the run opens at the read step.
- [ ] `GET /v1/assistant/daily-steps` takes `tzOffsetMinutes` (minutes east of UTC, default 0) to decide "finished today".
- [ ] The run's "% words you know" uses the `knownShare` rule, not the stored `knownWordRatio`.

### Screens

| Screen                               | Controls (variant · text → target) | States                                       | Value sources                 |
| ------------------------------------ | ---------------------------------- | -------------------------------------------- | ----------------------------- |
| `session-read`, `session-read-rated` | unchanged                          | as epic 51, plus no text left (step skipped) | step list; `GET passages/:id` |

### Rules

- "Today" uses the same time zone offset rule as Progress (epic 53).
- The server does not know the device level; the step uses HSK 1 until epic 55 stores a goal.
- A guest run keeps its current sample.

## Verification

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
