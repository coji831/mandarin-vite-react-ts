---
purpose: "Implementation record for story 27.4 — CharacterProgress gains exactly one writer and a parity proof"
status: planned
last-verified: 2026-12-13
type: story
---

# Implementation 27-4: Character Progress: One Writer and a Parity Proof

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-4-character-progress-single-writer.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-4-character-progress-single-writer.md)
> **Last Updated:** December 13, 2026
> **Status:** Planned

## Technical Scope

The recognition dimension writes the projection inside the SRS transaction; every other dimension does not.
The parity test compares the projection to a recomputation from the dimension rows.

**Files:**

- `apps/backend/src/modules/review/services/RecognitionProjection.ts` — **NEW**: the field mapping and the recomputation
- `apps/backend/src/modules/review/services/ReviewService.ts` — update: recognition writes route through the projection, in-transaction
- `apps/backend/src/modules/progression/services/ProgressionService.ts` — unchanged reads: `checkCharacterCountGate`, `computeKnownWordRatio`
- `apps/backend/tests/integration/character-progress-parity.test.ts` — **NEW**: arbitrary-sequence parity
- `apps/backend/src/modules/review/services/__tests__/RecognitionProjection.test.ts` — **NEW**: mapping table

## Implementation Details

Not yet implemented. The shape that removes the drift risk:

```typescript
await prisma.$transaction(async (tx) => {
  const srs = await tx.srsCardState.upsert({ /* recognition row */ });
  await projectRecognition(tx, { userId, characterIds, srs });
});
```

## Architecture Integration

Two existing readers stay untouched: `checkCharacterCountGate` (`count` with `confidence > 0`) and
`computeKnownWordRatio` (a relation filter with `confidence > 0`). Until this story, both always read zero —
no writer exists anywhere in `apps/backend/src`.

## Technical Challenges & Solutions

None of note — not yet implemented. Two build-time decisions are recorded: the character set is resolved from
the word's `WordCharacter` rows, and `confidence` is defined once in `RecognitionProjection` rather than
inferred at each call site.

### Doc Truth-Check

- [ ] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim)
- [ ] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [ ] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [ ] All relative markdown links resolve
- [ ] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

Planned: writer-is-unique source scan; transaction rollback; arbitrary-sequence parity; both gate tests with
the real writer; per-dimension no-projection tests.
