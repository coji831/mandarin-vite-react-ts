---
purpose: "Story 42-2 — exact retrieval tiers (content_id, glyph, pinyin, NFKC) and PhaseScope ranking"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-2: Exact tiers and PhaseScope ranking

**Status:** planned

## Requirement

**As a** learner asking for an explanation, **I want** an exact match on id, glyph or pinyin to win first and phase to rank results, **so that** the right item is found without a lock on what I may see.

Phase is a priority signal only (L2/L6); AC2 bans decline-and-redirect.

### Acceptance criteria

- [ ] `DeterministicRetriever` resolves in order content_id, glyph, pinyin, NFKC-normalised exact match, and tags each hit with `matchedBy` (AC1).
- [ ] `PhaseScope` ranks hits by `hskLevel` and `grammarPhase` and limits the list; no hit is removed by scope alone (AC2).
- [ ] A ranking test shows an in-scope hit sorts above an out-of-scope hit with the same tier, and that an out-of-scope hit is still returned.

### Rules

- `PhaseScope` is `{ hskLevel?, grammarPhase? }` (seam contract). Fields read from the existing metadata sources, not a new word-level column.
- No decline-and-redirect (D2).

## Verification

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
