---
purpose: "Story 39-2 — Passage payload: mode, pill eligibility, ordering"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-2: Passage payload: mode, pill eligibility, ordering

**Status:** planned

## Requirement

**As a** reader, **I want** the passage response to carry the render mode and per-token pill eligibility, **so that** the client never decides what to show from its own state.

The payload is built in the existing readers module; no second surface is added.

### Acceptance criteria

- [ ] `PassageResponseData` carries `mode` from `resolveReaderMode` (39-1). Verify: payload test for each mode.
- [ ] Each token carries `pillEligible`, true only when `isMastered` holds on `audio_spoken` evidence AND `mode` is `rolling_preview`. Verify: payload test that flips mastery between two reads.
- [ ] Sentence `pinyin` is omitted from the payload when `mode` is `clean_hanzi`, not only hidden in CSS. Verify: payload test asserts the key is absent.
- [ ] Pill ordering puts `Word.isFoundationalAnchor` tokens first; ordering only, no cap. Verify: ordering test.

### Rules

- Mastery is read through the shared `isMastered`; no local rule.
- The `mode` value is the server's decision; the client cannot override it.
- `Word.isFoundationalAnchor` is at `apps/backend/prisma/schema.prisma:534`.
- Repository query is unchanged; the identity gap (`readers-nest.controller.ts:120-127`) is recorded in the README, not fixed here.

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending.
