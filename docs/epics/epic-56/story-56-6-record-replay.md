# Story 56-6: Record, Mine and mic blocked (frontend)

**Status:** planned

## Requirement

**As a** learner, **I want** to record myself and play it back, **so that** I can compare with the model.

Depends on 56-5. Uses `shared/hooks/usePitchCapture.ts`, not the `PitchRecorder` component.

### Acceptance criteria

- [ ] Record reads "Stop" while recording; Mine is disabled until a take exists and then plays it (verify: tests with
      mocked `getUserMedia` and `MediaRecorder`).
- [ ] No request carries audio, and the media tracks stop on leaving the screen.
- [ ] With permission denied, or Record failing as denied or unavailable (also no microphone), the screen is
      `speak-nomic`.
- [ ] Done during a recording stops and discards it.

### Screens (UI stories only; omit otherwise)

| Screen         | Frame          | Controls (variant · text → target)                   | States                    | Value sources       |
| -------------- | -------------- | ---------------------------------------------------- | ------------------------- | ------------------- |
| `speak-prompt` | `speak-prompt` | secondary · Record or Stop; secondary · Mine         | idle, recording, has take | the take, in memory |
| `speak-nomic`  | `speak-nomic`  | secondary · Close; secondary · Model; primary · Done | mic blocked               | frame copy          |

### Rules

- The take is held in memory only: no upload, no storage, no score.
- `speak-nomic` is drawn as the frame, with no extra sentence.

## Verification

| Command                                              | Result  |
| ---------------------------------------------------- | ------- |
| `npm test`                                           | not run |
| `npm run e2e:screens --workspace=@mandarin/frontend` | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
