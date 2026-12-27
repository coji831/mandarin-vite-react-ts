---
purpose: "Story 51-7: the write step of the session"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-7: Write step

**Status:** completed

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

| Command                                                                                                                                                                                                      | Result                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_OPTIONS=--no-experimental-webstorage npm run test:full`                                                                                                                                                | passes: 367/367 backend files (3727 tests), 327/327 frontend files (2611 tests), 1/1 shared-utils file (16 tests); run with NODE_OPTIONS=--no-experimental-webstorage (Node 26 exposes a global localStorage that breaks jsdom tests) |
| `NODE_OPTIONS=--no-experimental-webstorage npx vitest run src/features/session src/features/review src/features/writing-practice src/shared/components/CharacterStroke src/pages/session` (in apps/frontend) | 38/38 files, 237 tests: the write rules, the write hook, the write bodies, the run's write transitions, the outbox (handwriting and review kinds), the run service, the stroke-data stub through the run view                         |
| `npm run build`                                                                                                                                                                                              | passes (`tsc -b` and vite)                                                                                                                                                                                                            |
| `npm run lint`                                                                                                                                                                                               | 0 errors; the warnings are outside the files this story touched                                                                                                                                                                       |
| `npm run lint:css --workspace=@mandarin/frontend`                                                                                                                                                            | 0 errors; the 6 warnings are outside `WriteSteps.css`                                                                                                                                                                                 |
| `npm run format:check`                                                                                                                                                                                       | all matched files pass                                                                                                                                                                                                                |
| `npm run check:module-boundaries`, `npm run check:registry-stories`, `npm run check:page-inventory`                                                                                                          | pass; page inventory 30 entries (30 conform, 0 diverge)                                                                                                                                                                               |
| `npm run design-audit`                                                                                                                                                                                       | no errors in the touched files; advisory warnings only (the hanzi glyph heading, the gap rhythm shared with `RunSteps.tsx`)                                                                                                           |

## Status

- Commits: recorded by `npm run epic:close`
- Landed: the write step between read and sentence, for a signed-in learner whose item character is in the HSK 1-2
  writing subset. The canvas is the shared `CharacterStrokePlayer` (guide hidden until "Show strokes") with the
  writing-practice `TraceOverlay`; the stroke count is compared in the browser with the character's stroke total, which
  the player reports through a new optional `onStrokeCount` prop. The verdict is saved through `ratingOutbox` as a
  handwriting entry (`rateHandwriting`, mode `clean_recall`), so a failed save is kept and sent again. The write step
  shares "Step 3 of 4" with read; no count is added to the frame.
- Decisions applied: question 8 is applied per item: the write step is skipped for an item whose character is not in the
  subset. A guest skips it (the handwriting endpoint is signed-in only).
- Not done / limitations:
  - stub: the stroke total comes from the hanzi-writer CDN data; when it never loads, Check stays disabled and the
    learner can skip (replaced by epic 55, which owns HSK writing). Pinned by `SessionRunView.write.test.tsx`.
  - stub: a guest skips the write step (replaced by epic 52, guest Today and sample).
  - open for the owner: an exact match shows "Got it", since the wireframe draws only "Not quite"; the copy is not in
    the frame. Confirm or change it.
  - the handwriting canvas is not a spine component; the repo canvas is kept. The epic README already records that
    handwriting is covered by a repo component, so no spine difference row is added.
