# Story 54-3: Reader

**Status:** planned

## Requirement

**As a** learner, **I want** to read a text and get help only when I ask, **so that** I practise reading.

Replaces `ReadingView` at `/read/:passageId`.

### Acceptance criteria

- [ ] Every word is a button at least 44px high that opens the word sheet; punctuation never wraps alone.
- [ ] "Show meaning" reveals the translation under each sentence.
- [ ] "Play" reads the text and highlights the sentence being played; "Slower" plays at the slowest speed.
- [ ] "Show pinyin" is offered in the same reader modes as today and is off at each open.
- [ ] "Finish reading" marks the text read for a signed-in learner, then returns to the list; a guest just returns.
- [ ] Reopening an unfinished text returns to the saved sentence.

### Screens

| Screen           | Controls (variant · text → target)                                                                                                      | States                                                                                                                                  | Value sources                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `reader`         | `secondary` "Back" → list; Switch "Show pinyin"; word buttons; `secondary` "Show meaning", "Play", "Slower"; `primary` "Finish reading" | ready, playing, audio unavailable ("Audio is not available right now."), finish failed ("Could not save that you finished. Try again.") | `GET passages/:id`; audio `POST passages/:id/audio` |
| `reader-loading` | "Back"                                                                                                                                  | loading                                                                                                                                 | —                                                   |
| `reader-error`   | "Back"; `primary` "Try again"                                                                                                           | error, offline, not found ("This text is not available.", button "Back to Read")                                                        | query error                                         |

### Rules

- Remove from the screen: coachmark, bookmark, recommendations, readiness panel, generate, the handwriting badge and the drill inside the reader. Backend endpoints stay.
- Delete components, hooks and tests that nothing else imports; keep the page tests honest.

## Verification

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
