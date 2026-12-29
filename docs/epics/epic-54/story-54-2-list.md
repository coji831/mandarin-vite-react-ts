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
- [ ] `GET /v1/readers/passages` returns `knownShare` and `completed` per text, with backend tests for a guest, a new account (0) and a learner with studied words.
- [ ] The `/read/made-for-you` page and its route are removed; `/learn/made-for-you` redirects to `/read`; no control points to it.

### Screens

| Screen               | Controls (variant · text → target)                                                      | States                                                                      | Value sources            |
| -------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------ |
| `read`, `read-guest` | chips; `secondary` "Open" → reader; `secondary` "Practise typing Pinyin" → typing; Menu | ready                                                                       | `GET passages?hskLevel=` |
| `read-empty`         | `primary` "Show an easier level"                                                        | empty (not shown at HSK 1, which always has texts)                          | the same list, empty     |
| `read-loading`       | chips                                                                                   | loading                                                                     | —                        |
| `read-error`         | `primary` "Try again"                                                                   | error; offline says "You are offline. Texts load when you are back online." | query error              |

### Rules

- "N% known" is one rule: the share of Hanzi word tokens in `getStudiedSet` (epic 35), as the recommendation scorer counts. No fallback to the HSK level, so a new account reads "0% known".
- The level chips are HSK 1-6 with no "All" chip (the existing `HskFilterChips` has one).
- The made-for-you feature code and backend stay.

## Verification

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
