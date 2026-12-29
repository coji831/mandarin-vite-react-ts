# Story 54-5: Pinyin typing

**Status:** planned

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

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
