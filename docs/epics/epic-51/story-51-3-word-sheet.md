---
purpose: "Story 51-3: word sheet component opened in the shared Sheet"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-3: Word sheet

**Status:** planned

## Requirement

**As a** learner, **I want** to open a word from a session and save it, **so that** I can review it later.

Depends on the shared `Sheet` (`apps/frontend/src/shared/components/Sheet/Sheet.tsx`, epic 50 story 50-3).

### Acceptance criteria

- [ ] The word sheet opens in the shared `Sheet`: bottom sheet on a phone, side panel on desktop.
- [ ] Frame: word and pinyin with Close on one row, the meaning in this sentence, then Play and Save side by side,
      both `Button` `secondary`.
- [ ] Lookup and save reuse `useWordLookup` and `useSaveWord`; no new save route. Saving, saved, error, offline and
      sign-in states follow `useSaveWord`.
- [ ] Screens covered: `session-word-ni`, `session-word-xihuan`, `session-word-he`, `session-word-cha`, `session-word-ma`.

### Rules

- Consumed by 54 and 57: the component is a seam contract.
- `WordPopover` stays the reader's surface until epic 54 moves it to this sheet.

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: Save is disabled for a learner with no track, as in the reader.
