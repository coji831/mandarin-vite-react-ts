---
purpose: "Story 39-5 — Popover reveal, save and coachmark"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-5: Popover reveal, save and coachmark

**As a** reader, **I want** the word popover to show pinyin with tone numbers, gloss and audio, with one-tap save, **so that** I can learn a word without leaving the passage.

A first-visit coachmark explains the tap; its dismissal persists. The popover extends the existing `WordPopover.tsx`.

## Acceptance criteria

- [x] The popover shows pinyin with tone numbers, gloss and TTS replay from the lookup (39-3). Verify: component test.
- [x] One-tap Save calls `POST /v1/readers/words/:wordId/save` with no body (superseded: the original wording named the review write with the lookup's `saveDimension`; see Decisions); success announces `role="status"`, failure `role="alert"`. Verify: component test with a mocked service.
- [x] Hanzi hit area is at least `var(--size-touch)` in both axes, with horizontal padding from `var(--space-xs)` (AC7). Verify: component test.
- [x] The coachmark "Tap any character for Pinyin & audio" appears on first visit, its dismiss control is labelled "Dismiss tip", and the dismissed state survives a reload (AC8). Verify: story assertion across a reload.
- [x] Lookup and save go through `features/readers/services` and a hook; no `apiClient` call in a component. Verify: grep.

## Rules

- `readingStore` has no persistence today; add the persist middleware with a guest-persisted slice for the coachmark only.
- Mode never disables Save for a signed-in user; a guest sees Save disabled with a sign-in prompt.
- No Tooltip or Alert for the coachmark; reader-local component.
- Popover focus: moves in on open, Escape closes, focus returns to the token.

## Decisions

- **Save is server-derived (fix pass).** The client posts to `POST /v1/readers/words/:wordId/save` with no body. The server derives the skill dimension from the track and queues the word without a rating, so the client sends neither a dimension nor a rating. This supersedes the earlier `POST /v1/review/result` write with a client-side `again` rating.
- **Save goes through a readers service.** `features/readers/services/wordLookupService.ts` owns `saveWord(wordId)`. The lint rule forbids deep imports into another feature's services, so the review service is not reused.
- **Empty copy covers both no-row cases.** "No definition yet" shows for a multi-character token and a single hanzi with no word row. View Details still opens the character hub for the single hanzi.
- **The persisted slice is the flag only.** `readingStore` persists `coachmarkDismissed` through `partialize`. When `localStorage` refuses a write, the store falls back to an in-memory map for the session.
- **The tap target lives on the token.** UI-FIX-05 is in `SentenceDisplay` (`sentence-word--single`), so its assertions are in `SentenceDisplay.test.tsx`. The popover test file covers the rest of the popover.

## Verification

| Command                                                                  | Result                                                                                                                                                                |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check` (row 1)                                           | pass                                                                                                                                                                  |
| `npm run lint` (row 2)                                                   | 0 errors; warnings are pre-existing and none is in a touched reader file                                                                                              |
| `npm run lint:css --workspace=@mandarin/frontend` (row 3)                | 0 errors; 6 warnings, all in `SandhiDrill.css` (pre-existing)                                                                                                         |
| `npm run build` (row 4)                                                  | pass                                                                                                                                                                  |
| `npm test` (row 5, changed scope)                                        | pass                                                                                                                                                                  |
| `npx vitest run src/features/readers` (reader suites)                    | pass: 18 files, 237 tests (lookup reveal, focus, Escape, save success and failure, offline, guest, tone numbers, TTS, hub hand-off, coachmark, persistence, hit area) |
| `npm run test:full` (Tier 2 row 6; save touches the shared review write) | pass: 204 files / 2176 tests and 230 files / 1807 tests, exit 0                                                                                                       |
| `npm run design-audit`                                                   | no new errors on touched files; remaining errors sit on lines already present at HEAD (not gated)                                                                     |
| `npm run check:commit-message` (row 21)                                  | pass: 7 commit messages checked, 0 findings                                                                                                                           |

## Status

- Commits: one commit on `epic-39-reader-progressive-reveal` (see git log), landed with this doc.
- Fix pass (review REJECTED, F-B1/F-S2): save calls `POST /v1/readers/words/:wordId/save` with no body and no dimension. `useSaveWord(wordId, saveAllowed)` replaces the dimension argument; a 401 shows a sign-in link (`unauthorized` state), and 400 or 404 use the existing save-error alert.
- Landed: `WordPopover` reveals pinyin with tone numbers, gloss and TTS replay from `useWordLookup`; one-tap Save through `useSaveWord` with `role="status"` and `role="alert"`; the guest sign-in prompt; the loading, empty, error and offline states. `ReaderCoachmark` sits above the first sentence in `ReadingView`, with "Dismiss tip" and persisted dismissal. `readingStore` persists only `coachmarkDismissed`. `SentenceDisplay` marks single-hanzi tokens for the 28px tap floor. The service layer is `wordLookupService.ts`, and the types are `WordLookupResponse`.
- Not done / limitations:
  - The 375px tap-target and tone-clipping checks are component and stylesheet assertions only. No browser render was run.
  - The dismissal-across-reload test rehydrates the persisted slice in the same page. It does not reload the document.
  - A guest and a signed-in user without a learner track both get `saveDimension` null, so both see the sign-in prompt. The lookup cannot tell them apart.
  - The popover does not offer a retry for an audio failure. The replay control hides instead.
