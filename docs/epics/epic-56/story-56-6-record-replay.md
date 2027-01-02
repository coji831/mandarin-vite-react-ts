# Story 56-6: Record, Mine and mic blocked (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** to record myself and play it back, **so that** I can compare with the model.

Depends on 56-5. Uses `shared/hooks/usePitchCapture.ts`, not the `PitchRecorder` component.

### Acceptance criteria

- [x] Record reads "Stop" while recording; Mine is disabled until a take exists and then plays it (verify: tests with
      mocked `getUserMedia` and `MediaRecorder`).
- [x] No request carries audio, and the media tracks stop on leaving the screen.
- [x] With permission denied, or Record failing as denied or unavailable (also no microphone), the screen is
      `speak-nomic`.
- [x] Done during a recording stops and discards it.

### Screens (UI stories only; omit otherwise)

| Screen         | Frame          | Controls (variant · text → target)                   | States                    | Value sources       |
| -------------- | -------------- | ---------------------------------------------------- | ------------------------- | ------------------- |
| `speak-prompt` | `speak-prompt` | secondary · Record or Stop; secondary · Mine         | idle, recording, has take | the take, in memory |
| `speak-nomic`  | `speak-nomic`  | secondary · Close; secondary · Model; primary · Done | mic blocked               | frame copy          |

### Rules

- The take is held in memory only: no upload, no storage, no score.
- `speak-nomic` is drawn as the frame, with no extra sentence.

## Verification

| Command                                                                                    | Result                                                                                                           |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `npm run story:check` (lint, typecheck, `test:full`)                                       | passed                                                                                                           |
| `npm run format:check`, `lint:css`, `npm run build`                                        | passed                                                                                                           |
| `npm run check`                                                                            | passed                                                                                                           |
| `check:registry-stories`, `module-boundaries`, `page-inventory`, `design-audit:foundation` | passed                                                                                                           |
| `vitest --project=storybook SpeakPromptView`                                               | 6 passed                                                                                                         |
| `npm run smoke`                                                                            | passed (cold and warm)                                                                                           |
| `npm run e2e:screens --workspace=@mandarin/frontend`                                       | default `EPIC`: 3 unrelated screens timed out loading in the full run; those passed alone, with the `speak` rows |

## Status

- Commits: one story commit
- Landed: Record (reads "Stop" while recording) and Mine on the prompt screen, the take held in memory only, and the
  blocked-microphone screen. It shows when the permission is already denied on arrival or when Record fails. Model,
  Record and Mine stop each other's sound where they would overlap.
- Fixed from 56-5: queued heard and said marks now also replay on `/speak` (on mount and on `online`), as the plan says.
- Also fixed: at 320 px the three buttons scrolled sideways; `FrameLayout` row items may now shrink.
- Fixed from 56-5: a model still loading when the learner leaves the prompt (Done or Close) no longer plays. `stop()` of
  `useAudioItemPlayback` now cancels a play that has not started, and the prompt screen calls it on leaving.
- Screen check: the two `speak-prompt` "missing" entries for Record and Mine are removed; `speak-nomic` is added, reached
  by pressing Record with the microphone refused.
- Not done / limitations: a recording has no length limit. "The microphone is blocked" also shows when there is no
  microphone or the browser cannot record (the story's rule; one frame). The frames against the real app with a real
  microphone are checked at epic close.
- Fixed after the code review: Model pressed during a recording ends it first, so the take does not hold the model; a
  Record still waiting for the microphone is dropped.
