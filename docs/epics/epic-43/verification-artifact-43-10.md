---
purpose: "Epic 43 story 43-10 verification record: RAG-1 trigger inputs (golden-set top-1 and low-confidence share), threshold comparison, and the FV14 fire-vs-hold call dated 2026-12-21"
status: active
last-verified: 2026-12-21
type: implementation
---

# Verification artifact 43-10

A record of the RAG-1 / FV14 decision for Epic 43 (AC5). The trigger is locked in
`docs/business/research/feature-validation-2026.md` (lines 119 and 150): E.2 golden-set top-1 hit-rate below 85 %, OR at least
30 % of turns on the low-confidence or redirect path. The trigger is an OR; either leg firing fires it.

## 1. Data sources checked

| Source                                                                                                                                                        | Finding                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production `AICallLog` outcome rows (`retrievalHit`, `lowConfidence`, `redirect`, `goldenSetId`, `requestId`, `apps/backend/prisma/schema.prisma` ~1175-1210) | No production rows are available in the repo. No query was run against a live database for this record, and `logs/` holds no RAG-1 query output.                                                                                                                                                                                                                                      |
| Conversation turns (43-06 `conversation_turn` tags, `apps/backend/src/modules/assistant/services/assistant-activity.ts`)                                      | `conversationTurnTags` derives `lowConfidence` from the turn's tool results (no confident hit means low confidence). `redirect` is always `false` (`assistant-activity.ts:40`): the v1 assistant has no redirect path, so the tag is a measured absence, not a rate. The tags go to `ActivityEvent`, not to `AICallLog`.                                                              |
| Conversation outcome linkage                                                                                                                                  | `apps/backend/src/modules/assistant` has no `recordOutcome` call (grep of the module, 2026-12-21). Conversation turns write no `AICallLog` outcome columns. This is epic-43 open question 3 (`docs/planning/epics/epic-43.md` and `README.md`), still open.                                                                                                                           |
| Explain outcome writes (`apps/backend/src/modules/assistant/services/ExplainService.ts:206`)                                                                  | A written explain records `retrievalHit` true, `lowConfidence` false and `redirect` false. These are fixed values set by the write path, not measured rates. Not used for the trigger.                                                                                                                                                                                                |
| E.2 golden-set measurement (`docs/epics/epic-42/verification-artifact-42-8.md`, section 5, G1)                                                                | Seed set `apps/backend/src/modules/retrieval/__tests__/fixtures/seed-golden-queries.json` (source `seed-authored-2026-12-20`, 40 rows, 36 with an expected content id). Top-1 **30 of 36 = 83.3 %**. Low-confidence **17 of 40 = 42.5 %**. Decision of record (2026-12-20): Epic 42 keeps the deterministic retriever; a live re-measure is required before Epic 43's decision point. |
| Epic 34 fixture (`docs/epics/epic-42/verification-artifact-42-8.md`, section 2)                                                                               | Low-confidence 40.0 % (2 of 5) and retrieval-hit 66.7 % (4 of 6) on 9 fixture rows. No top-1 figure. The fixture is not the E.2 golden set for top-1, so it is context only and is not used for the trigger.                                                                                                                                                                          |
| Re-run of the seed measurement (2026-12-21)                                                                                                                   | `npx vitest run src/modules/retrieval/__tests__/seed-golden-queries.test.ts` in `apps/backend`: 3 of 3 tests pass, log `logs/43-10-seed-golden.log`. The test asserts the floor (30 of 36 top-1) and the ceiling (17 of 40 low-confidence), so it confirms the recorded figures hold without re-deriving the counts.                                                                  |

## 2. Measured figures

| Measure                                                    | Numerator / denominator | Value                                                | Basis                                        |
| ---------------------------------------------------------- | ----------------------- | ---------------------------------------------------- | -------------------------------------------- |
| E.2 golden-set top-1 hit-rate                              | 30 / 36                 | 83.3 %                                               | Seed golden set (42-8 G1), re-run 2026-12-21 |
| Low-confidence share on the golden set                     | 17 / 40                 | 42.5 %                                               | Seed golden set (42-8 G1), re-run 2026-12-21 |
| Redirect share                                             | not measured            | 0 by construction in v1 (`assistant-activity.ts:40`) | Measured absence; contributes nothing        |
| Production low-confidence or redirect share (conversation) | 0 rows with outcome     | not available                                        | No conversation outcome columns (section 1)  |

The combined low-confidence or redirect share used for the trigger is the golden-set low-confidence figure, 42.5 %,
because the redirect tag is always false in v1.

## 3. Threshold comparison

| Leg                              | Threshold     | Measured | Leg trips? |
| -------------------------------- | ------------- | -------- | ---------- |
| Top-1 hit-rate (E.2 golden set)  | below 85 %    | 83.3 %   | yes        |
| Low-confidence or redirect share | at least 30 % | 42.5 %   | yes        |

Both legs trip. The trigger is an OR, so the trigger fires.

## 4. Fire-vs-hold call (FV14)

**Call: FIRE. Recorded 2026-12-21.**

- **Basis:** both legs of the locked trigger trip on the measured E.2 golden-set figures (section 3).
- **Data source:** the seed golden set recorded in `docs/epics/epic-42/verification-artifact-42-8.md` (section 5, G1), re-run today.
  No production outcome data exists in the repo (section 1), so the call rests on seed evidence.
- **What "fire" means here:** the RAG-1 trigger is met, so the embeddings decision is taken. The embeddings build stays in
  the satellite (`docs/planning/epics/epic-43.md`, Out). This record does not build it. The pgvector column reservation stays,
  as FV14 sets as the default when the gate fires.
- **Caveats:** the seed set is author-chosen from HSK 1 words, not labelled traffic. It is too small for a stable rate: one
  row is 2.5 points of top-1. The 42-8 decision of record asked for a live re-measure before Epic 43. None exists in the repo, so
  this call is made without it.
- **Recommendation, not owner override:** this call takes the recommendation recorded for this run. The owner may override it.
  The owner-only decision list in `docs/planning/epics/epic-43.md` is the place to record an override.

## 5. What would change the call

- **To HOLD:** both legs must clear. Top-1 at least 85 % AND low-confidence or redirect share below 30 %, measured on labelled
  golden queries with a sample large enough that one row is well under a point of top-1. One leg clearing is not enough.
- **Live measurement:** conversation turns must write outcome columns (epic-43 open question 3). Until then, no production
  low-confidence share can be computed, and AC2 of story 43-10 stays open.
- **Owner override** of this recommendation, recorded in `docs/epics/epic-43/README.md` Decisions.

## 6. Commands and results

Run from the repo root unless noted. Results are the exit codes observed in this session. Logs are in `logs/`.

| Command                                                                                          | Result                                                   |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `npm run format:check`                                                                           | exit 0 (`logs/43-10-format-check.log`)                   |
| `npm run lint`                                                                                   | exit 0 (`logs/43-10-lint.log`)                           |
| `npm run typecheck --workspace=@mandarin/backend`                                                | exit 0 (`logs/43-10-typecheck.log`)                      |
| `npm run build`                                                                                  | exit 0 (`logs/43-10-build.log`)                          |
| `npx vitest run src/modules/retrieval/__tests__/seed-golden-queries.test.ts` (in `apps/backend`) | 1 file, 3 tests, all pass (`logs/43-10-seed-golden.log`) |

## 7. Open items

- **Top-1 live re-measure:** pending, as recorded in 42-8 G1. Not in the repo.
- **Production conversation share:** not computable. Conversation turns write no outcome columns (epic-43 open question 3).
- **Story AC2 of 43-10:** unticked, because the production low-confidence and redirect share cannot be computed from the repo.
