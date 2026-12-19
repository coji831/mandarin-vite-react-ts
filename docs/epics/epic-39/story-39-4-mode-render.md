---
purpose: "Story 39-4 — Mode-driven rendering in the reader"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-4: Mode-driven rendering in the reader

**As a** reader, **I want** the passage to show only the Pinyin and pills its mode allows, **so that** the characters stay the focus as I progress.

The gate sits in `SentenceDisplay` and `ReadingView`; the server already decided what is present in the payload.

## Acceptance criteria

- [ ] `SentenceDisplay` gates the Pinyin line by mode (`pinyin_assisted` and `rolling_preview` only). Verify: DOM test per mode.
- [ ] Pills render only in `rolling_preview`, and only on `pillEligible` tokens; the rendered pill set equals the `pillEligible` set. Verify: DOM test.
- [ ] No ruby or `rt` element in any mode. Verify: DOM assertion across the three modes.
- [ ] The pinyin toggle (spine `Switch`, label "Show pinyin", default on) is hidden in `clean_hanzi`. Verify: DOM test.

## Rules

- Replace the latin-letter guard at `apps/frontend/src/features/readers/components/SentenceDisplay.tsx:213-224` with the mode gate; the guard alone is not sufficient for `clean_hanzi`.
- Import spine components from `@coji831/spine-react` at the call site; do not re-export them through `src/shared/components/index.tsx`.
- No hardcoded colour, spacing or size; every value reads a `var(--token)`.

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending.
