---
purpose: "Story 51-7: the write step of the session"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-7: Write step

**Status:** planned

## Requirement

**As a** learner, **I want** a write step inside today's session, **so that** I practise writing the characters I am learning.

### Acceptance criteria

- [ ] Screens: `session-write` and `session-write-result`.
- [ ] Frame: "Write it from memory", pinyin and meaning, the writing area, Show strokes and Clear side by side, Skip
      this, then Check (primary).
- [ ] The canvas reuses `CharacterStrokePlayer` with `TraceOverlay`; the guide is hidden until "Show strokes".
- [ ] Result: the verdict, the character, the strokes written against strokes needed, "Try again" (secondary) and
      Continue (primary).
- [ ] The result is saved through the handwriting rating service; a failed save is kept and resent.

### Screens

Run frame as in 51-6 (Close, "Step 3 of 4", `Progress`, main button at the bottom).

| Screen                 | Controls (variant · text → target)                                                                                                                                                                                                                                                                                                                                   | States                                                                                                                                                                                                            | Value sources                                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `session-write`        | "Write it from memory"; pinyin chá · tea; writing canvas (`CharacterStrokePlayer` with `TraceOverlay`); `Button` `secondary` "Show strokes" (disclosure, reveals "The strokes of the character play here, one at a time."); `Button` `secondary` "Clear"; `Button` `secondary` "Skip this" → `session-sentence`; `Button` `primary` "Check" → `session-write-result` | Button set: default, hover, focus, pressed, disabled, loading. Canvas: idle, drawing (owner confirms). Disclosure: expanded or collapsed. Empty row for the canvas: not applicable, the canvas always has a state | pinyin and meaning from the item; stroke data for the character; the stroke count is compared in the browser; no coordinates sent                           |
| `session-write-result` | "Not quite"; neutral alert "8 strokes written, 9 needed. Saved; it comes back tomorrow."; `Button` `secondary` "Try again" → `session-write`; `Button` `primary` "Continue" → `session-sentence`                                                                                                                                                                     | Button set as above; alert neutral; error state for a failed save: kept and resent (owner confirms)                                                                                                               | "8 strokes written, 9 needed": canvas strokes against the character's stroke data, compared in the browser; the save goes to the handwriting rating service |

### Rules

- No stroke coordinates are sent; the stroke count is compared in the browser.
- Only characters in the writing subset are asked. When no due character is in the subset, the write step is skipped (decided, question 8).

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: none.
