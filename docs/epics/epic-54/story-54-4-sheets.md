# Story 54-4: Word and character sheets

**Status:** planned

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

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
