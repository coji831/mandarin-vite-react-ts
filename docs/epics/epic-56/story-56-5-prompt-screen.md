# Story 56-5: Prompt screen (frontend)

**Status:** planned

## Requirement

**As a** learner, **I want** to hear a short sentence, say it and mark it done, **so that** it counts without a timer.

Depends on 56-4.

### Acceptance criteria

- [ ] "heard" is sent once when Model playback starts, and not when it fails.
- [ ] Done sends "said", moves to the next prompt and opens the log sheet; Save logs a `prompt` session; closing the
      sheet logs nothing.
- [ ] "Can't speak now" goes to `/speak` with the later state, keeps the prompt and counts nothing.
- [ ] A guest sends no word mark.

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

| Command                                              | Result  |
| ---------------------------------------------------- | ------- |
| `npm run test:full`                                  | not run |
| `npm run check:registry-stories`                     | not run |
| `npm run e2e:screens --workspace=@mandarin/frontend` | not run |

## Status

- Commits: none yet
- Not done / limitations: none yet
