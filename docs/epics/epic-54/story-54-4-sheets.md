# Story 54-4: Word and character sheets

**Status:** completed

## Requirement

**As a** learner, **I want** a word's meaning and its characters, **so that** I understand and keep it.

The reader drops `WordPopover` and uses `WordSheet` from epic 51.

### Acceptance criteria

- [ ] The word sheet shows the word, pinyin with tone marks, the gloss "(in this sentence)", Play, Save and "Character X" (one button per character).
- [ ] The character sheet shows the character, "From <word> (pinyin, gloss)", its parts with meanings, Play and Save.
- [ ] Save on a character saves the one-character word when the dictionary has it; otherwise it is disabled with "No card for this character yet".
- [ ] A part that is a radical links to `/library/radicals`.
- [ ] Closing returns focus to the word that opened the sheet.
- [ ] Opening a word in the reader records the pinyin reveal for a signed-in learner (`POST /v1/readers/words/:wordId/reveal`), once per opening; a test proves it. Progress, Today and the pivot signal read it.
- [ ] The reader's word sheet offers "Explain" (`features/explain/ExplainSlot`, epic 42) with its current states, including guest and "report a mistake".

### Screens

| Screen                  | Controls (variant · text → target)                          | States                                                                       | Value sources                                                                                             |
| ----------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `word-*`                | `secondary` Close, "Play", "Save", "Character X", "Explain" | as `WordSheet`: loading, missing, error, offline, saved, signed out, no goal | `GET /v1/readers/words/:glyph`, `POST words/:wordId/save`                                                 |
| `char-*`, `char-nosave` | `secondary` Close, "Play", "Save"; radical link             | loading, no parts (line hidden), error, offline; Save as above               | `GET /v1/characters/:glyph/decomposition` and component meanings; extend the response if they are missing |

### Rules

- The session run keeps the same `WordSheet`; a change for the reader must not remove its states.
- The character sheet replaces the word sheet's content; Close returns to the text, not to the word.
- The gloss is the dictionary's; it is not rewritten per sentence.
- `WordSheet` takes the Explain slot and the reveal from the reader; the session run's sheet is unchanged.

## Verification

Node v26.15.1 for every row (`node -v`). Integration ran against a disposable local Postgres (pgvector/pgvector:pg17) in Docker, not the Neon `test` branch: `TEST_DATABASE_URL` was not set in the shell and the env files were not read.

| Command                                                                                             | Result                                                       |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `apps/backend`: `npx vitest run src/modules/characters`                                             | 33 passed (3 files)                                          |
| `apps/backend`: `npm run test:integration -- character-decomposition-radical`                       | 2 passed (1 file)                                            |
| `apps/backend`: `npx tsc --noEmit`                                                                  | no errors                                                    |
| `apps/backend`: `npx eslint` on the changed characters module and the new integration test          | no errors (the test file is outside the lint config)         |
| `apps/frontend`: `npx tsc --noEmit -p .`                                                            | no errors                                                    |
| `apps/frontend`: `npx eslint src/features/readers src/features/session src/pages/learn/readers`     | no errors; 1 existing warning in `RunSteps.tsx`              |
| `apps/frontend`: `npx vitest run src/features/readers src/features/session src/pages/learn/readers` | 49 files, 360 tests passed (includes the new story test)     |
| `npx prettier --check` on every touched file                                                        | all formatted                                                |
| `npm run design-audit`                                                                              | repo-wide findings predate this story; none in touched files |

Not run: `npm run test:full`, `npm run check`, `npm run lint` and `npm run format:check` across the repo, `npm run test:integration` as a full suite, `e2e:screens`. Not measured: the 44px target height of the Character buttons.

## Status

- Commits: f8412cd2 (the backend decomposition flag), 4d7c50ab (the frontend sheets).
- Completed: the reader's word sheet offers one "Character X" button per Hanzi (`onOpenCharacter`, reader only); the character sheet shows the From line, parts, radical links, Play and Save; Save on no card is disabled with "No card for this character yet"; focus returns to the word when the sheets close; `GET /v1/characters/:glyph/decomposition` returns `isRadical` per part.
- Not done / limitations: the offline state of the character sheet is coded but has no story (MSW cannot simulate offline); no test covers the reader's pause and focus-return wiring in `ReadersPage`; the differences from the frames (radical links on `char-ni` and `char-cha`, the 欢 button on `word-xihuan`) are recorded in the epic README.
