---
purpose: "Story 46-8 - thin LLM exam summary for registered users, deterministic for guests (epic 46 AC4)"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 46-8: LLM summary under IAIQuota, Guardian-validated (BE)

**Status:** completed

## Requirement

**As a** registered learner, **I want** a short written summary of my mock result, **so that** I know what to revise next.

Runs under Epic 34's `IAIQuota` per-user daily budget with no local cap, and is validated by the Epic 44 Guardian. Needs 46-9 and 46-10 landed first.

### Acceptance criteria

- [x] Summary is generated only for authenticated users, through the AI gateway under `IAIQuota`; guests get a deterministic template summary and no model call. Verify: integration test for both.
- [x] Output is Guardian-validated before return; a rejected summary falls back to the deterministic one. Verify: unit test.
- [x] Quota exhausted returns the deterministic summary plus the reset time, not an error. Verify: unit test.
- [x] Quota bucket is the existing AI-generation bucket (owner default); the row is added to 34's table doc. Verify: doc truth-check.

### Rules

- LOW carried from Epic 44 gate 12: quota check (`state`) and charge (`consume`) are separate around the model call (`GenerateContentService.ts:114-126`), so concurrent calls can overshoot. This story reserves or charges before the call, or records the accepted overshoot with a test.
- Edge: model error charges nothing; offline is a client concern.

## Verification

| Command                                                                                                                                              | Result                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/exam-prep src/modules/assistant src/nest src/prompts src/modules/study src/modules/goal-router src/modules/ai` (backend) | 109 files, 1050 tests passed                                                                                                      |
| `npm run test:full` (route set changed)                                                                                                              | backend 304 files / 3148 tests, frontend 271 files / 2122 tests, srs-core 1 file / 16 tests, all passed                           |
| `npm test` (Tier 1 row 5)                                                                                                                            | passed                                                                                                                            |
| `npm run format:check` (Tier 1 row 1)                                                                                                                | clean                                                                                                                             |
| `npm run lint` (Tier 1 row 2)                                                                                                                        | 0 errors (32 pre-existing warnings)                                                                                               |
| `npm run build` (Tier 1 row 4)                                                                                                                       | passed                                                                                                                            |
| `npm run check:module-boundaries`                                                                                                                    | clean                                                                                                                             |
| `npm run check:commit-message` (Tier 1 row 21)                                                                                                       | see commit                                                                                                                        |
| AC4 doc truth-check                                                                                                                                  | `docs/planning/epics/epic-34.md` quota table already lists the exam-prep summary in the one AI-generation bucket; no separate row |

## Status

- Commits: one (`feat(epic-46): add guardian-validated LLM exam summary under quota`).
- Route: `POST /v1/exam-prep/summaries` (`examPrepSummaries`, optional auth). Feature `exam_prep_summary`; guests are deterministic with no quota or model call.
- Not done / limitations:
  - Epic 44 gate 12 LOW, accepted and not redesigned: the quota check (`IAIQuota.state`) and the charge (`IAIQuota.consume`) are separate around the model call (`GenerateContentService.ts:114-126`, same order here), so concurrent calls from one user can each pass the check and overshoot the daily budget by the number in flight. A model error charges nothing, which rules out charging before the call. Recorded by the test "accepted limitation: concurrent calls each pass the check before either charges".
  - The Guardian is the assistant's summary text check (no Chinese characters, only the score's own numbers, no identifier tokens, at most 200 characters), not the item-level `ContentGuardian.check`, because a summary has no content ids.
