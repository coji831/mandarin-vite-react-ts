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

### Rules

- No stroke coordinates are sent; the stroke count is compared in the browser.
- Only characters in the writing subset are asked (open question 8).

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: none.
