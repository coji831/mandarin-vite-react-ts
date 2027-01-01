# Story 56-5: Prompt screen (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** to hear a short sentence, say it and mark it done, **so that** it counts without a timer.

Depends on 56-4.

### Acceptance criteria

- [x] "heard" is sent once when Model playback starts, and not when it fails.
- [x] Done sends "said", records the prompt as finished and goes to `/speak` with the log sheet open over the hub; Save
      logs a `prompt` session and shows "Saved N minutes"; closing the sheet logs nothing. Beside the Saved line the
      hub's card keeps the finished prompt, as the `speak-saved` frame draws it, and the next visit shows the next one;
      closing the sheet unsaved shows the next one at once (owner, 2027-01-02: "Match the frame"). "Start prompt" on the
      saved card opens the prompt the card shows; Done there advances as usual.
- [x] "Can't speak now" goes to `/speak` with the later state, keeps the prompt and counts nothing.
- [x] A guest sends no word mark.

### Screens (UI stories only; omit otherwise)

| Screen         | Frame          | Controls (variant · text → target)                                                                                                    | States                               | Value sources             |
| -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------- |
| `speak-prompt` | `speak-prompt` | secondary · Close → `/speak`; secondary · Model; secondary · Can't speak now → `/speak`; primary · Done → `/speak` with the log sheet | auth loading, audio failure, offline | `SPEAKING_PHRASE_PROMPTS` |
| `speak-later`  | `speak-later`  | secondary · Back to Speak → `/speak`; secondary · Read something → `/read`                                                            | one state                            | frame copy                |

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
- Done goes to `/speak` with the finished prompt's id in router state, and the hub opens the log sheet; a guest's
  minutes save to the device.
- Shared audio change: the manager now emits `started` when the media element or the browser voice reports sound.
  `playing` fires before that, so it would have counted a failed load as heard.
- Screen check changes, for review: the `speak-prompt` row records Record and Mine as missing until 56-6 (which removes
  both entries); `speak-later` is reached through "Can't speak now". No change to the comparison code.
- Not done / limitations: Record and Mine are 56-6. Queued word marks replay on the prompt screen and, from 56-6, on
  `/speak`. The
  frames against the real app with an account are checked at epic close, as is the full story suite.
- Fixed after the code review and the frame check:
  - The log sheet opens over the Speak hub, as the `speak-log` frame draws it, not over the prompt screen.
  - A browser-voice error now shows "The model audio could not be played." and marks nothing; it used to end like a
    normal play. This is a shared audio change: `BrowserTTS.speak` rejects on a real error and the manager emits
    `skipped`.
  - The later state and the Done arrival do not return after a reload or Back (`useSpeakArrival`), so the sheet does
    not open again.
  - Screen check change, for review: `speak-log` and `speak-saved` are now reached through Done. `speak-log` waits for
    the hub's week line behind the sheet; `speak-saved` checks that the card still reads the finished prompt.
  - The `speak-saved` card keeps the finished prompt, and "Start prompt" under it opens that prompt again (frame
    `speak-saved` to `speak-prompt`). The id travels in router state and is read once, so a reload, a Back or a new
    visit is on the next prompt.
  - A heard or said mark sent with an expired session is kept for after sign-in.
  - The replay of heard and said marks stops when the account changes.
