# Story 54-1: Reading texts with translations

**Status:** planned

## Requirement

**As a** learner, **I want** short everyday texts with their meaning, **so that** reading is worth doing.

Source: `content/seed/phase1/demo-passages.json` (six texts, one per level), seeded by `apps/backend/prisma/seed.ts`.

### Acceptance criteria

- [ ] 12 new texts (6 at HSK 1, 6 at HSK 2), 3-8 sentences, everyday situations (tea shop, weekend plan, a message, a notice), appended after the existing six.
- [ ] Each sentence of all 18 has `translation`; the seed keeps the field and a second run writes nothing.
- [ ] A test fails when a sentence has no translation, or a word of an HSK 1-2 text has no dictionary entry.
- [ ] The owner reads the new Chinese and English before the story closes.
- [ ] `GET /v1/readers/passages/:id` returns each sentence's `translation` (the segmenter's enrichment drops it today); a backend test and the shared type cover it.

### Rules

- Append only: `passageIndex` is the array position and `(hskLevel, passageIndex)` is unique.
- Words above the text's level are allowed only for names; list any in the story status.
- Stored `knownWordRatio` (always 1.0) is not shown anywhere.

## Verification

| Command             | Result |
| ------------------- | ------ |
| `npm run test:full` | —      |

## Status

- Commits: —
- Not done / limitations: —
