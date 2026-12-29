# Story 54-3: Reader

**Status:** planned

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

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
