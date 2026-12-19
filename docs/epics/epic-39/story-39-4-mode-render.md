---
purpose: "Story 39-4 — Mode-driven rendering in the reader"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-4: Mode-driven rendering in the reader

**As a** reader, **I want** the passage to show only the Pinyin and pills its mode allows, **so that** the characters stay the focus as I progress.

The gate sits in `SentenceDisplay` and `ReadingView`; the server already decided what is present in the payload.

## Acceptance criteria

- [x] `SentenceDisplay` gates the Pinyin line by mode (`pinyin_assisted` and `rolling_preview` only). Verify: DOM test per mode.
- [x] Pills render only in `rolling_preview`, and only on `pillEligible` tokens; the rendered pill set equals the `pillEligible` set. Verify: DOM test.
- [x] No ruby or `rt` element in any mode. Verify: DOM assertion across the three modes.
- [x] The pinyin toggle (spine `Switch`, label "Show pinyin", default on) is hidden in `clean_hanzi`. Verify: DOM test.

## Rules

- Replace the latin-letter guard at `apps/frontend/src/features/readers/components/SentenceDisplay.tsx:213-224` with the mode gate; the guard alone is not sufficient for `clean_hanzi`.
- Import spine components from `@coji831/spine-react` at the call site; do not re-export them through `src/shared/components/index.tsx`.
- No hardcoded colour, spacing or size; every value reads a `var(--token)`.

## Verification

| Command                                                               | Result                                                                                                          |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run format:check` (row 1)                                        | pass                                                                                                            |
| `npm run lint` (row 2)                                                | 0 errors; warnings are pre-existing and none is in a touched reader file                                        |
| `npm run lint:css --workspace=@mandarin/frontend` (row 3)             | 0 errors; 6 warnings, all in `SandhiDrill.css` (pre-existing)                                                   |
| `npm run build` (row 4)                                               | pass                                                                                                            |
| `npm test` (row 5, changed scope)                                     | pass: 19 + 10 + 3 files, 179 + 90 + 82 tests                                                                    |
| `npx vitest run src/features/readers src/pages/__tests__/ReadersPage` | pass: 18 files, 220 tests (mode matrix, toggle, pills, fail-closed, hook transform, render-mode predicates)     |
| `npm run design-audit`                                                | no new findings in touched files; remaining errors sit on lines already present at HEAD (not gated)             |
| `npm run design-audit:foundation`                                     | one finding in `shared/constants/pageChrome.ts` (`/learn/speaking-prompt`), pre-existing and outside this story |
| `npm run check:commit-message` (row 21)                               | run after the commit; subject is 64 characters, no trailer                                                      |

## Status

- Commits: one commit on `epic-39-reader-progressive-reveal` (see git log), landed with this doc.
- Landed: `ReaderMode` and per-token `pillEligible` / `pillRank` in the feature types; optional sentence and word pinyin; the hook carries mode and pill fields and fails closed on an absent or unknown mode; `SentenceDisplay` gates the transcript line and pills by mode (the latin-letter guard is removed); `ReadingView` renders the spine `Switch` "Show pinyin" (session-local `pinyinVisible` in `readingStore`, not persisted) only where the mode has a transcript, and the spine `Empty` for an empty passage; `ReadersPage` passes the mode down.
- Not done / limitations: the pill is non-interactive, so it has no focus state; the focusable token carries the affordance. Pill content is the token pinyin and is flagged for human preview. The spine `Switch` on the paper sheet has not had a visual contrast check. Word popover, save and coachmark are 39-5.
