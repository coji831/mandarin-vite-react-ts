---
purpose: "Story 51-6: the /session run core from front to answer, miss, read and sentence"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-6: Run core

**Status:** planned

## Requirement

**As a** learner, **I want** to answer the steps of today's session in order, **so that** I finish what is due.

The `/session` route is `session_page` (`apps/frontend/src/shared/constants/paths.ts`). It hides the tabs while the
session runs (`TAB_HIDDEN_SCREENS`, `sessionOnly: true`, `apps/frontend/src/shared/constants/tabs.ts`). The existing
`ReviewPage` (`apps/frontend/src/pages/practices/ReviewPage.tsx`) keeps its URL-driven picker until this story replaces it.

### Acceptance criteria

- [ ] Screens: `session-front`, `session-answer`, `session-miss`, `session-read`, `session-read-rated`, `session-sentence`.
- [ ] Frame: Close top left (to the resume state), "Step n of 4" top right, progress bar, main button at the bottom,
      "Skip this" above it.
- [ ] Front: Show answer (primary). Answer: Again, Good, Easy (secondary, one row). Miss: the tone line, the miss tip
      (Must; a static string; its source is named later, question 9), "Play slowly", "Saved as Again", Continue.
- [ ] Read: the known-words line, tappable tokens that open the 51-3 sheet, "Show meaning", Play, "I understood it".
- [ ] "Answer saved" is inline text on `session-read-rated`.
- [ ] Sentence: a text input, Record, Play mine, Finish.
- [ ] Bare `/session` is the run; `/session?type=&filter=` still opens the existing review.

### Screens

Run frame for all six: Close (`Button` `secondary`, top left) → `today-resume`; "Step n of 4" top right; `Progress` bar
under them; the main button full width at the bottom; "Skip this" above it. No tabs.

| Screen               | Controls (variant · text → target)                                                                                                                                                                                                                                                | States                                                                                                                                                                                             | Value sources                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `session-front`      | Close `secondary` → `today-resume`; "Step 1 of 4"; prompt "What does it mean, and how is it said?"; `Button` `secondary` "Skip this" → `session-read`; `Button` `primary` "Show answer" → `session-answer`                                                                        | Button set: default, hover, focus, pressed, disabled, loading. Progress set: default in use; empty, error, success not applicable (a step count is never empty or failed). Loading owner-confirmed | step index and count from the step list (51-2); the card is the run item from the server                                                    |
| `session-answer`     | "xǐhuan · to like"; `Button` `secondary` "Report" → `feedback` (epic 57, Later difference); `Button` `secondary` "Again" → `session-miss`; "Good" and "Easy" → `session-read-rated`                                                                                               | Button set as above                                                                                                                                                                                | pinyin and gloss from the item; rating kept in `ratingOutbox` if the send fails                                                             |
| `session-miss`       | tone line "xǐhuan: 3rd tone, then neutral"; neutral alert with the miss tip "Keep the first low and let the second fall short and light."; `Button` `secondary` "Play slowly"; ok "Saved as Again"; `Button` `primary` "Continue" → `session-read`                                | Button set as above; alert neutral; ok line is text                                                                                                                                                | tone line from item data; **miss tip: a static string in this story (Must), source named later (question 9); "Play slowly": NO SOURCE yet** |
| `session-read`       | "96% words you know"; five word buttons → the 51-3 sheets; `Button` `secondary` "Show meaning" (disclosure); "Do you like drinking tea?"; `Button` `secondary` "Play"; `Button` `secondary` "Skip this" → `session-write`; `Button` `primary` "I understood it" → `session-write` | Button set as above; word buttons: default, hover, focus, pressed, disabled. Disclosure: expanded or collapsed (text state)                                                                        | "96% words you know": the passage's stored `knownWordRatio`; sentence and tokens: `SentenceDisplay`; Play: `useAudioItemPlayback`           |
| `session-read-rated` | as `session-read`, plus ok text "Answer saved" inline (not a Toast)                                                                                                                                                                                                               | as `session-read`; ok is text                                                                                                                                                                      | the rating just sent; the same sources as `session-read`                                                                                    |
| `session-sentence`   | "Use it"; label "Your sentence" with `Input` (default, hover, focus, disabled, error); `Button` `secondary` "Record" and "Play mine" (`usePitchCapture`, no scoring); `Button` `secondary` "Skip this" → `session-summary`; `Button` `primary` "Finish" → `session-summary`       | Input set: default, hover, focus, disabled, error. Button set as above. Record: recording and idle as the hook reports (owner confirms)                                                            | recording from `usePitchCapture`; no scoring; the typed sentence is the learner's own text                                                  |

### Rules

- The tabs stay hidden for every run screen.
- Reuse the reader's tokens and audio, and `usePitchCapture` for recording (no scoring).

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: the write step is 51-7; "Report" is epic 57.
