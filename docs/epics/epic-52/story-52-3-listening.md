---
purpose: "Story 52-3: listening practice as the tone step"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-3: Listening practice

**Status:** completed

## Requirement

**As a** learner, **I want** to pick what I hear, **so that** I can practise tones.

This is the tone step of epic 52. The spoken check needs a tone scorer, which is not configured (Epic 31 M2).

### Acceptance criteria

- [x] `/start/tone` shows these frames in order; the spoken check is not reachable and its code stays.
- [x] Each pair plays, takes a choice and shows right or wrong before the next; no answer is sent or saved.
- [x] Do this later records the skip and opens `today-tone-reminder`; Finish practice clears it and opens Today.

### Screens

| Screen                   | Frame                                                        | Controls (variant · text → target)                        | States                                            | Value sources              |
| ------------------------ | ------------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------- | -------------------------- |
| `tone-intro`             | title, text, two cards                                       | primary · Continue; secondary · Do this later             | default                                           | built reference copy       |
| `tone-intro-2`           | title, text, one card                                        | secondary · Play, Back, Do this later; primary · Continue | default, audio unavailable                        | built reference copy       |
| `tone`                   | title "Listening practice: N of 20", text, Play, two choices | secondary · Play, Do this later; primary · Check          | no choice yet (Check disabled), audio unavailable | `GET /v1/tone-gate/drills` |
| `tone-checked`, `tone-2` | as above with the answer line and the two characters         | primary · Next pair / Finish practice                     | right or wrong, in text                           | the drill                  |
| `tone-error`             | title, notice                                                | primary · Try again; secondary · Do this later            | load error                                        | the failed request         |

### Rules

- Play speaks the two characters one at a time through `useAudioItemPlayback`, so no word reading or tone change applies.
  The drill files named by `audioRef` do not exist.
- The wrong choice is the two readings swapped; the order of the two choices is random.
- Before the story closes, all 40 syllables are listened to; a misread character is replaced in the seed data.
- Leaving part way starts again at pair 1; nothing is kept on the device.
- No Close bar above these screens: the frames draw none.

## Verification

| Command                                                                             | Result                                                                                                                       |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full` (`NODE_OPTIONS=--no-experimental-webstorage`)                   | pass: backend 374 files / 3788 tests; frontend 338 files / 2691 tests; shared-utils 1 file / 16 tests                        |
| `npm run typecheck`                                                                 | pass (backend, shared-utils, srs-core)                                                                                       |
| `npm run build --workspace=@mandarin/frontend`                                      | pass (frontend type-check included)                                                                                          |
| `npm run lint`                                                                      | pass for frontend: 0 errors, 34 warnings; the backend workspace has 6 errors in quiz and review nest files, not touched here |
| `npm run format:check`                                                              | pass                                                                                                                         |
| `npm run check`                                                                     | pass: 13 of 13 gates (the spine canary count moved 192 to 193 and the system map was regenerated)                            |
| `npm run design-audit:foundation`                                                   | pass: no page-anatomy, mode/chrome or session/route findings                                                                 |
| `npm run design-audit`                                                              | one warning on `ListeningPracticeView` (uniform gap rhythm, reported, not gated)                                             |
| `npm run check:registry-stories`, `check:page-inventory`, `check:module-boundaries` | pass                                                                                                                         |

Not run here: `npm run test-storybook` (no story added: a feature component has no story, the storybook rule), and
`npm run e2e:screens` (the epic close runs `screens.e2e.mjs`). `npm run test:integration --workspace=@mandarin/backend`
is not run: the story is not the epic's last.

## Status

- Commits: —
- Landed: `/start/tone` is the listening practice in `features/first-visit`: intro and tones frames, then 20 pairs from
  `GET /v1/tone-gate/drills`. Each pair speaks its two characters through the shared audio hook (text to speech, one
  character at a time), offers two readings in random order, and is checked locally with a right or wrong line. The
  spoken check is no longer routed; its code stays in `features/tone-gate` and its slot test renders the wizard
  directly. Do this later and Finish practice write the `toneCheck` skip, then open Today. The tone-error frame has
  Try again and Do this later. Leaving starts again at pair 1. Tests cover the pair flow, the no-request rule, the
  writes and navigation, the load error and retry, random order, the audio unavailable notice and restart on leave.
- Not done / limitations:
  - The seed audit is not done: "all 40 syllables listened to, misread character replaced in seed data" needs a person
    listening to the audio, so the rule stays open for the owner.
  - Do this later opens the Today route (`/`), as the story allows; `today-tone-reminder` is the note 52-7 adds to that
    page, so until 52-7 the reminder is not shown.
  - The drill's `audioRef` is not used: the audio is text to speech of each character, as the decision records.
