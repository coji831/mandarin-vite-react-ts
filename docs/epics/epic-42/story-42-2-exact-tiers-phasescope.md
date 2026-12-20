---
purpose: "Story 42-2 — exact retrieval tiers (content_id, glyph, pinyin, NFKC) and PhaseScope ranking"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-2: Exact tiers and PhaseScope ranking

**Status:** completed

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

| Command                                                  | Result                                                   |
| -------------------------------------------------------- | -------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`        | pass (tsc --noEmit, no output)                           |
| `npx vitest run src/modules/retrieval` (in apps/backend) | 3 files, 20 tests passed                                 |
| `npx eslint src/modules/retrieval` (in apps/backend)     | exit 0                                                   |
| `npm run format:check`                                   | All matched files use Prettier code style!               |
| `npm run check:commit-message`                           | 2 checked, 0 findings, every commit follows the template |

## Status

- Commits: `DeterministicRetriever` resolves content_id, glyph, pinyin, then an NFKC-normalised exact match (`matchedBy` `fuzzy_nfkc`, the README value). The first tier with a hit wins. `PhaseScope.hskLevel` ranks in-scope words above out-of-scope ones (score x 0.5) and never removes a hit; the limit applies after ranking. A `WordContentRepository` (Prisma, reads `Word` and `WordHskLevel`) implements the injected `RetrievalContentSource` interface; the retriever itself never touches Prisma. Tests use an in-memory fake source.
- Not done / limitations: `grammarPhase` is accepted but not applied: word candidates carry no grammar phase, and the grammar source lands with grammar content in a later story. `kind: "grammar"` returns the empty result for now. Fuzzy and BM25 tiers and the low-confidence candidate fallback are story 42-3. No route and no DI wiring (story 42-6). `confidence` is `high` on any hit and `candidates` is always empty until 42-3.
