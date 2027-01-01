# Story 56-5: Prompt screen (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** to hear a short sentence, say it and mark it done, **so that** it counts without a timer.

Depends on 56-4.

### Acceptance criteria

- [x] "heard" is sent once when Model playback starts, and not when it fails.
- [x] Done sends "said", records the prompt as finished and opens the log sheet; Save logs a `prompt` session; closing
      the sheet logs nothing. The finished prompt stays shown until the sheet is saved or closed, then the next one.
- [x] "Can't speak now" goes to `/speak` with the later state, keeps the prompt and counts nothing.
- [x] A guest sends no word mark.

### Screens (UI stories only; omit otherwise)

| Screen         | Frame          | Controls (variant · text → target)                                                                                  | States                               | Value sources             |
| -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------- |
| `speak-prompt` | `speak-prompt` | secondary · Close → `/speak`; secondary · Model; secondary · Can't speak now → `/speak`; primary · Done → log sheet | auth loading, audio failure, offline | `SPEAKING_PHRASE_PROMPTS` |
| `speak-later`  | `speak-later`  | secondary · Back to Speak → `/speak`; secondary · Read something → `/read`                                          | one state                            | frame copy                |

Record and Mine are 56-6.

### Rules

- Model is `useAudioItemPlayback().play(hanzi, { textIsChinese: true })`.
- Copy: "Compare them yourself. A score, when shown, is a guess and never blocks you."
- Word marks that fail to send go to a per-user queue, replayed on mount and on `online`.
- `/speak/prompt` stays `detail` with its own Close (`ownExit: true` in `tabs.ts`; `page-inventory.json`).
- Add the `FrameLayout` entry in `.github/component-registry.json` and its story.
- Delete with their tests and stories: `PromptTimer`, `usePromptTimer`, `utils/promptTimer`, `useCompletionChime`,
  `useSpeakingPrompt`, `SpeakingPromptSurface` and its CSS, `ExternalLogForm`, `useExternalLogForm`, `TutorLinks`,
  `SpeakingGauge`, `SpeakingGuardrailPanel`, `SpeakingNudgeBanner`, `useBelowPaceNudge`, `nudgeSeenStore`, the panel
  mount in `features/dashboard/components/DashboardSections.tsx`, their barrel exports, and `SPEAKING_PROMPTS` and
  `SPEAKING_PROMPT_MINUTES` in shared-constants. Update `router/__tests__/LearnRoutes.speakingPrompt.test.tsx`.

## Verification

| Command                                                                                    | Result                                                            |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `npm run story:check` (lint, typecheck, `test:full`)                                       | passed                                                            |
| `npm run format:check`, `npm run lint`, `lint:css`                                         | passed (0 errors; existing warnings)                              |
| `npm run build`                                                                            | passed                                                            |
| `npm run check`                                                                            | passed after the system map and the spine canary counts           |
| `check:registry-stories`, `module-boundaries`, `page-inventory`, `design-audit:foundation` | passed                                                            |
| `vitest --project=storybook` (the five stories touched)                                    | 19 passed                                                         |
| `npm run smoke`                                                                            | passed (cold and warm)                                            |
| `npm run e2e:screens --workspace=@mandarin/frontend`                                       | passed, default `EPIC` (`speak-prompt`, `speak-later` at 3 sizes) |

## Status

- Commits: one story commit
- Landed: the prompt screen (Model, Done, Can't speak now), the next-prompt rule on the hub and the prompt screen,
  heard and said marks with their offline queue, the later and saved states on `/speak`, the `FrameLayout` registry
  entry and story, and the removal of the epic 37 prompt timer, gauge, nudge and external-log code.
- Done then Save goes to `/speak` with the saved minutes in router state; a guest's minutes save to the device.
- Shared audio change: the manager now emits `started` when the media element or the browser voice reports sound.
  `playing` fires before that, so it would have counted a failed load as heard.
- Screen check changes, for review: the `speak-prompt` row records Record and Mine as missing until 56-6 (which removes
  both entries); `speak-later` is reached through "Can't speak now". No change to the comparison code.
- Not done / limitations: Record and Mine are 56-6. Queued word marks replay while the prompt screen is open. The
  frames against the real app with an account are checked at epic close, as is the full story suite.
- Fixed after the code review and the frame check:
  - The screen behind the log sheet no longer changes to the next prompt on Done.
  - A browser-voice error now shows "The model audio could not be played." and marks nothing; it used to end like a
    normal play. This is a shared audio change: `BrowserTTS.speak` rejects on a real error and the manager emits
    `skipped`.
  - "Saved N minutes" and the later state no longer return after a reload or Back (`useSpeakArrival`).
  - The replay of heard and said marks stops when the account changes.
