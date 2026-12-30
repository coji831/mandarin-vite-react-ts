# Story 54-3: Reader

**Status:** completed

## Requirement

**As a** learner, **I want** to read a text and get help only when I ask, **so that** I practise reading.

Replaces `ReadingView` at `/read/:passageId`.

### Acceptance criteria

- [ ] Every word is a button at least 44px high that opens the word sheet; punctuation never wraps alone.
- [ ] "Show meaning" reveals the translation under each sentence.
- [ ] "Play" reads the text and highlights the sentence being played; "Slower" plays at the slowest speed.
- [ ] "Finish reading" marks the text read for a signed-in learner, then returns to the list; a guest just returns.
- [ ] "Show pinyin" is offered to every reader and is off at each open; `GET passages/:id` returns sentence pinyin in every mode.
- [ ] Only "Finish reading" marks a text finished: seeing the last sentence or the end of audio does not.
- [ ] The scroll position is still saved as the current sentence, so reopening an unfinished text returns there.
- [ ] "Play" shows "Pause" while playing; audio pauses while a word sheet is open and when the tab is hidden.

### Screens

| Screen           | Controls (variant · text → target)                                                                                                      | States                                                                                                                                  | Value sources                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `reader`         | `secondary` "Back" → list; Switch "Show pinyin"; word buttons; `secondary` "Show meaning", "Play", "Slower"; `primary` "Finish reading" | ready, playing, audio unavailable ("Audio is not available right now."), finish failed ("Could not save that you finished. Try again.") | `GET passages/:id`; audio `POST passages/:id/audio` |
| `reader-loading` | "Back"                                                                                                                                  | loading                                                                                                                                 | —                                                   |
| `reader-error`   | "Back"; `primary` "Try again"                                                                                                           | error, offline, not found ("This text is not available.", button "Back to Read")                                                        | query error                                         |

### Rules

- Remove from the screen: coachmark, bookmark, recommendations, readiness panel, generate, the handwriting badge and the drill inside the reader. Backend endpoints stay.
- Delete components, hooks and tests that nothing else imports; keep the page tests honest.
- Also leaving the screen: inline pinyin pills, the pivot confirm panel, Stop and the per-sentence play buttons.
- The response keeps `mode` and the pivot signal keeps counting, but the reader no longer changes its look by mode. Update the tests that require no pinyin in `clean_hanzi`.

## Verification

Node v26.15.1 for every command. Frontend and backend unit runs use no database; the backend integration
suite was not run (no `TEST_DATABASE_URL` in this shell).

| Command                                                | Result                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `npx tsc --noEmit -p tsconfig.app.json` (frontend)     | exit 0                                                                                 |
| `npx tsc --noEmit -p tsconfig.json` (backend)          | exit 0                                                                                 |
| `npx vitest run --project=!storybook` (frontend, full) | 338 files, 2646 tests passed                                                           |
| `npx vitest run` (backend, unit)                       | 380 files, 3846 tests passed                                                           |
| `npx eslint` on the touched frontend files             | 0 errors; 1 pre-existing warning in `RunSteps.tsx` (exports predate this story)        |
| `npx stylelint` on the touched CSS                     | exit 0                                                                                 |
| `npm run design-audit:foundation`                      | exit 0, 0 page-anatomy findings                                                        |
| `npm run design-audit`                                 | no finding names a touched reader or session file                                      |
| `npm run check:page-inventory`                         | PASS, 31 entries conform                                                               |
| `npm run format:check`                                 | pass                                                                                   |
| `npm run check` (13 gates)                             | 13 passed                                                                              |
| `npm run test:full`                                    | the frontend and backend unit suites above; the root script was not run as one command |
| `npm run test:integration` (backend)                   | not run: no disposable `TEST_DATABASE_URL`                                             |
| `EPIC=54 npm run e2e:screens`                          | not run                                                                                |

## Status

- Commits: d635aab1
- Page header: the frame's Back and title row is rendered by `ReadingView` in every state (loading, error, populated), so `ReadersPage` renders no `PageHeader`; a second `h1` would break the `PageHeader` contract. The page-inventory entry for `/read/:passageId` records `header: null` for this reason.
- Completed: the reader at `/read/:passageId` follows the `reader`, `reader-loading` and `reader-error` frames. Every word is a button at least 44px high; punctuation stays with the word before it. "Show meaning" reveals translations; "Play" / "Pause" and "Slower" drive the shared audio and highlight the sentence being played. "Show pinyin" is one control, off at each open. "Finish reading" is the only completion (signed-in marks it, a guest returns); a failed save keeps the reader. Opening a word records the pinyin reveal for a signed-in learner, and the word sheet keeps Explain. The scroll position is still saved as the current sentence. The pinyin pills, pivot panel, Stop, per-sentence play, coachmark, generation, bookmarks, readiness panel and handwriting badge are off the reader screen. The backend serves sentence pinyin in every mode (word pinyin stayed out of `clean_hanzi` until the audit fix below).
- Differences from the frames: the HSK badge in the header is not shown (the frame has none); "Finish reading" is always offered (the frame shows it unconditionally; the old reader offered it only at the last sentence); the Show meaning control keeps its label and reports state with `aria-expanded`; the controls sit below the sentence list, which the single-sentence frame does not show; the loading frame is a plain "Loading…" card, not a skeleton; the speed pills are not on the reader (the frame has none).
- Not done / limitations:
  - The character sheet and its frames belong to 54-4; the reader opens the existing `WordSheet` only.
  - No Storybook story for `ReadingView` or `SentenceDisplay` (neither had one); the page and component tests cover the states.
  - Not walked on a real backend or a phone; the disposable-database integration suite and `e2e:screens` were not run.
  - The readers store keeps its coachmark slice (no longer read by any component); removing it is left for a later cleanup.

## Audit fixes (2026-12-30, owner approved)

- Word `pinyin` is served in every mode, so "Practise typing Pinyin" has words for clean-Hanzi learners.
- The reader is on the dark ground, not the paper register, with large centred word buttons and the
  buttons laid out as the `reader` frame draws them.
- A missing text shows "This text is not available." and "Back to Read"; an offline load says so.
- "Explain this" is now a full-width "Explain" button.
- The word index is loaded before cached segments are used, so words keep their pinyin and HSK level
  after a server restart.
