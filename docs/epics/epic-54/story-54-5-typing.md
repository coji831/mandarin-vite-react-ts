# Story 54-5: Pinyin typing

**Status:** completed

## Requirement

**As a** learner, **I want** to type the pinyin of words I met, **so that** I can use a Pinyin keyboard.

New route `/read/typing`; `ImeDrill` leaves the reader.

### Acceptance criteria

- [ ] Shows up to 10 words from the texts at the chosen level, one at a time.
- [ ] "Show answer" reveals pinyin and meaning; "Next" moves on; "Done" returns to the list at any time.
- [ ] After the last word, "Next" is hidden.
- [ ] Nothing is sent to the server except the reads; it works for a guest.

### Screens

| Screen   | Controls (variant · text → target)                                                      | States                                                                                | Value sources                                                             |
| -------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `typing` | `secondary` "Back"; input "Pinyin"; `secondary` "Show answer", "Next"; `primary` "Done" | loading, error (`reader-error` notice), no words ("No words yet. Read a text first.") | words and pinyin from `GET passages/:id`; meaning from `GET words/:glyph` |

### Rules

- The typed text is not checked or stored.
- Prefer words the learner does not know yet; a guest gets them in text order.

## Verification

Node v26.15.1 (the repo engines field names Node 24; these runs used 26).

| Command                                                                                                    | Result                                                     |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `npx vitest run` (apps/frontend): typingDrill, useTypingDrill, TypingDrill, ReadListPage, pageReachability | pass                                                       |
| `npx vitest run --project='!storybook'` (apps/frontend, full)                                              | 344 files, 2687 tests pass                                 |
| `npx vitest run --project storybook` on the TypingDrill and ReadList stories                               | 12 tests pass                                              |
| `npx tsc -p tsconfig.app.json --noEmit` (apps/frontend)                                                    | pass                                                       |
| `npm run lint` (apps/frontend)                                                                             | 0 errors; warnings only in files not touched               |
| `npm run check:registry-stories`                                                                           | 45 shared components pass                                  |
| `npm run check:page-inventory`                                                                             | 32 entries, 0 diverge                                      |
| `npm run design-audit:foundation`                                                                          | pass                                                       |
| `npm run design-audit`                                                                                     | exits 1 on 273 spine-owned findings; none in touched files |
| `npx prettier --write` on touched files                                                                    | done                                                       |
| `npm run test:integration` (apps/backend)                                                                  | not run: no backend change                                 |
| `npm run e2e:screens`                                                                                      | not run: needs a running app and a disposable database     |

## Status

**Status:** completed.

- Commits: c5ee1994
- Page header: the frame's Back and "Type the Pinyin" row is rendered by `TypingDrill` in every state, so `TypingPage` renders no `PageHeader`; a second `h1` would break the `PageHeader` contract. The page-inventory entry for `/read/typing` records `header: null` for this reason.
- Not done / limitations: the reveal shows pinyin from the text and the meaning from the word lookup, and a failed or missing lookup omits the meaning. Spine-react has no `TextInput`, so the Pinyin field is spine `FormField` with `Input`. "Show answer" is a toggle (`aria-expanded`) where the frame shows a disclosure.
