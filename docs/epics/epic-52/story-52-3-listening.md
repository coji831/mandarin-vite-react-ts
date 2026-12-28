---
purpose: "Story 52-3: listening practice as the tone step"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-3: Listening practice

**Status:** planned

## Requirement

**As a** learner, **I want** to pick what I hear, **so that** I can practise tones.

This is the tone step of epic 52. The spoken check needs a tone scorer, which is not configured (Epic 31 M2).

### Acceptance criteria

- [ ] `/start/tone` shows these frames in order; the spoken check is not reachable and its code stays.
- [ ] Each pair plays, takes a choice and shows right or wrong before the next; no answer is sent or saved.
- [ ] Do this later records the skip and opens `today-tone-reminder`; Finish practice clears it and opens Today.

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

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
