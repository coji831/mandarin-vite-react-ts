---
purpose: "Story 52-3: tone check screens"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-3: Tone check screens

**Status:** planned

## Requirement

**As a** learner, **I want** to check my tones and see which pairs to practise, **so that** I know where I stand.

### Acceptance criteria

- [ ] The built flow shows these frames in order and resumes after a reload.
- [ ] Every outcome of the server has its own screen; none claims a pass the server did not give.
- [ ] Do this later records the skip and opens `today-tone-reminder`.

### Screens

| Screen              | Frame                                 | Controls (variant · text → target)                                                                             | States                                         | Value sources              |
| ------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------- |
| `tone-intro`        | title, text, two cards                | primary · Continue; secondary · Do this later                                                                  | default                                        | built reference copy       |
| `tone-intro-2`      | title, text, one card                 | secondary · Play, Back, Do this later; primary · Continue                                                      | default, audio unavailable                     | built reference copy       |
| `tone`, `tone-2`    | title "Tone check: N of 20", the pair | secondary · Play, Record, Microphone not working (first pair), Do this later; primary · Next pair / See result | recording, scoring, mic denied -> `tone-nomic` | `GET /v1/tone-gate/drills` |
| `tone-result`       | title, one line                       | primary · Go to Today                                                                                          | success                                        | server pass                |
| `tone-result-retry` | title, line, failing pairs            | primary · Try again; secondary · Do this later                                                                 | fail                                           | server failing pairs       |
| `tone-result-limit` | title, notice                         | primary · Go to Today                                                                                          | guest limit                                    | server quota state         |
| `tone-error`        | title, notice                         | primary · Try again; secondary · Do this later                                                                 | error                                          | the failed request         |

### Rules

- Raw audio is not stored.
- The result line that says queues are open is removed.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
