---
purpose: "Story 52-4: listening practice without a microphone"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-4: Listening practice without a microphone

**Status:** planned

## Requirement

**As a** learner without a microphone, **I want** to pick what I hear, **so that** I can still practise tones.

### Acceptance criteria

- [ ] Each pair shows right or wrong before the next.
- [ ] Nothing is sent or saved; the last pair opens `today-tone-reminder`.

### Screens

| Screen               | Frame                            | Controls (variant · text → target)               | States                  | Value sources                               |
| -------------------- | -------------------------------- | ------------------------------------------------ | ----------------------- | ------------------------------------------- |
| `tone-nomic`         | title, notice, Play, two choices | secondary · Play, Do this later; primary · Check | audio unavailable       | drill pinyin; the second choice swaps tones |
| `tone-nomic-checked` | as above with the answer line    | primary · Next pair                              | right or wrong, in text | the drill                                   |
| `tone-nomic-2`       | as `tone-nomic`, pair 20         | primary · Finish practice                        | —                       | the drill                                   |

### Rules

- The wrong choice is never the right reading.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
