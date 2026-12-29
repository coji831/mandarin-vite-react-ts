# Story 54-2: Read list

**Status:** planned

## Requirement

**As a** learner, **I want** the texts at my level with how much I already know, **so that** I can pick one.

Replaces `ReaderLibrary` at `/read`.

### Acceptance criteria

- [ ] Chips HSK 1-6, HSK 1 first; the choice survives a reload on the same device.
- [ ] A signed-in learner sees "Title · N% known"; a guest sees the title only.
- [ ] Unfinished texts come first, then by known share, highest first; a finished text says "Read".
- [ ] A level with no text shows the empty notice; its button selects the nearest lower level that has one.

### Screens

| Screen               | Controls (variant · text → target)                                                      | States                                                                      | Value sources            |
| -------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------ |
| `read`, `read-guest` | chips; `secondary` "Open" → reader; `secondary` "Practise typing Pinyin" → typing; Menu | ready                                                                       | `GET passages?hskLevel=` |
| `read-empty`         | `primary` "Show an easier level"                                                        | empty (not shown at HSK 1, which always has texts)                          | the same list, empty     |
| `read-loading`       | chips                                                                                   | loading                                                                     | —                        |
| `read-error`         | `primary` "Try again"                                                                   | error; offline says "You are offline. Texts load when you are back online." | query error              |

### Rules

- A new account reads "0% known"; that is true, not an error.
- "N%" is the rounded share from the seam contract; reuse the recommendation scorer, do not add a second rule.

## Verification

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
