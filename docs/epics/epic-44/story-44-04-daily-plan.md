---
purpose: "Story 44-04 — Daily plan: request-time rule scheduler, per-user UTC-day cached summary, Guardian-checked LLM summary charged to a user-only daily_plan_summary quota feature"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 44-04: Daily plan

**Status:** completed

## Requirement

**As a** learner, **I want** a short daily plan with a one-line summary, **so that** I know what to practise today.

The plan is a rule scheduler evaluated at request time. No scheduler package exists and there is no background job. Caching uses `CacheService`.

### Acceptance criteria

- [x] The plan is produced by rules at request time; verify with a test and no background job.
- [x] The summary is cached per (user, UTC day); verify with a cache-hit test.
- [x] Guests get the rule-only plan with no LLM call; verify with a test.
- [x] A summary failure returns the tasks with `summaryText: null`; verify with a test.

### Rules

- No autonomous agent. The summary is Guardian-checked.
- The summary's AI feature is an open question: escalate a new `AIFeature` value to Epic 34's contract; do not charge it to `made_for_you`.

## Decisions applied

- **Additive Epic 34 contract touch.** `AI_FEATURES` (`packages/shared-types/src/index.ts`) gains one value, `daily_plan_summary`, appended after `asr`. It is user-only: the guest buckets in `AI_QUOTA_DEFAULTS.guestFeaturePerDay` and `AIGuestFeatureCaps` are unchanged, and a guest never reaches the model. It is charged to the per-user daily budget (`IAIQuota.consume`, `ai.quota.userDailyTokens`) and not to `made_for_you`. `AI_TASKS` already lists `daily_plan_summary` with a routing default, so the gateway task needed no change. Every exhaustive reader of `AI_FEATURES` (`ai-call-log-entry.schema.ts`, `ai-cost.service.ts`, `ai-cost-alert.service.ts`) compiles and passes; the frontend has no `AIFeature` reference. The OpenAPI `AICostBySurface` enum lists the new value.
- **Due count source.** The owner's fact names `findLearnerSrsRows`, but that read selects no due date (`StudyQueueRepository.ts:268`). The due count uses `ReviewRepository.countDue(userId, "")`, the same `nextReview <= now` predicate as `GET /v1/review/due-count`.
- **Summary gateway.** `AI_GATEWAY` with task `daily_plan_summary` and prompt `daily_plan_summary` (v1). The prompt receives only counts and an availability flag, never a content id.
- **Summary Guardian.** `ContentGuardian.check` applies to generated items, and a one-line summary has none, so 44-02's rule set is unchanged. `checkDailyPlanSummaryText` (`types/daily-plan.ts`) enforces the summary rules: plain text, no Chinese characters, no digit other than the rule counts, no identifier-shaped token, and at most 200 characters.
- **Cache.** `contentPlan:<userId>:<utcDay>` through the shared `CacheService` (async `CacheFactory.create("default")` provider from `SharedModule`). The stored value is the summary text. The TTL runs to the next UTC midnight. The clock is injected, so tests pin the day.
- **Guest path.** Rule-only plan with the empty inputs. No read, no gateway call, no quota call, no cache write.

## Verification

| Command                                                                                                                                                                                                                                              | Result                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full`                                                                                                                                                                                                                                  | pass: 275 files / 2883 tests (backend), 263 files / 2060 tests (second project); exit 0                                                                                                                                                                                                                                                                                                               |
| `npx vitest run` on `DailyPlanService.test.ts`                                                                                                                                                                                                       | pass: guest path with zero reads, gateway, quota and cache calls; cold start with zero gateway, quota and cache-read calls; cache hit with no second model call or charge; UTC rollover with a pinned clock misses the cache; one charge after a usable body; summary failure, thrown gateway, Guardian rejection, quota headroom and refused consume each leave `summaryText: null` with zero charge |
| `npx vitest run` on `daily-plan-rules.test.ts`                                                                                                                                                                                                       | pass: scheduler counts, new-word cap, cold start, invalid counts; UTC day and TTL; summary Guardian accept and reject cases                                                                                                                                                                                                                                                                           |
| `npx vitest run` on `assistant-daily-plan.controller.test.ts`, `assistant-daily-plan-openapi.test.ts`, `daily-plan-summary.test.ts`, `prompts.test.ts`                                                                                               | pass: envelope, registered and guest identity, 500 `LOAD_ERROR`, OptionalAuthGuard, path and envelope contract, nullable `summaryText`, `daily_plan_summary` in the cost enum, prompt registry keys                                                                                                                                                                                                   |
| `npx vitest run` on `apps/backend/src/modules/assistant apps/backend/src/prompts apps/backend/src/nest/guards apps/backend/src/modules/goal-router apps/backend/src/modules/study/__tests__/study-queue-openapi.test.ts apps/backend/src/modules/ai` | pass: 68 files, 697 tests                                                                                                                                                                                                                                                                                                                                                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                                                                                    | pass (tsc --noEmit, no errors)                                                                                                                                                                                                                                                                                                                                                                        |
| `npm run check:module-boundaries`                                                                                                                                                                                                                    | pass (direction rule and naming guard clean)                                                                                                                                                                                                                                                                                                                                                          |
| `npm run lint`                                                                                                                                                                                                                                       | 0 errors; warnings are in frontend files this story does not touch                                                                                                                                                                                                                                                                                                                                    |
| `npm run build`                                                                                                                                                                                                                                      | pass                                                                                                                                                                                                                                                                                                                                                                                                  |
| `npx prettier --check` on the touched files                                                                                                                                                                                                          | pass (all matched files use Prettier code style)                                                                                                                                                                                                                                                                                                                                                      |

## Status

- Commits: the story commit (`feat(epic-44): daily plan with rule scheduler and cached summary (44-04)`); SHA derived at close by `npm run epic:close`.
- Landed:
  - `packages/shared-types/src/index.ts` (`daily_plan_summary` in `AI_FEATURES`)
  - `packages/shared-types/src/assistant-content.ts` (`DailyPlanTaskKind`, `ContentDailyPlanTask`, `ContentNudge`, `ContentDailyPlanSummary`, `ContentDailyPlanEnvelope`)
  - `packages/shared-constants/src/index.js` and `index.d.ts` (`assistantDailyPlan`)
  - `apps/backend/src/prompts/daily-plan-summary/v1.ts` (prompt, registered as `daily_plan_summary`)
  - `apps/backend/src/modules/assistant/types/daily-plan.ts` (constants, UTC-day helpers, summary Guardian)
  - `apps/backend/src/modules/assistant/services/DailyPlanRuleScheduler.ts` (pure rules)
  - `apps/backend/src/modules/assistant/services/DailyPlanService.ts` (plan, cache, summary, charge)
  - `apps/backend/src/modules/assistant/repositories/DailyPlanWordPoolRepository.ts` (HSK 1-2 id pool)
  - `apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts` (`GET /v1/assistant/daily-plan`)
  - `apps/backend/src/modules/assistant/nest/assistant.module.ts` (DI, `SharedModule` import)
  - `apps/backend/src/shared/docs/openapi.yaml` (path, schemas, `daily_plan_summary` in the cost enum, header count 78)
  - optional-auth inventory row; header route counts in the goal-router, study-queue and assistant OpenAPI tests (78)
  - tests under `apps/backend/src/modules/assistant/__tests__/`, `apps/backend/src/modules/assistant/nest/__tests__/`, `apps/backend/src/prompts/__tests__/`
  - 2026-12-21 review fix: a failed summary (gateway, Guardian, quota headroom or refused consume) is negative-cached per (user, UTC day) with the success TTL, so a repeat GET makes no gateway call and no quota check; the OpenAPI cold-start text now states the real condition (no model call only with no studied vocabulary).
- Not done / limitations:
  - **New-word target is a rule parameter the owner has not set.** `DAILY_NEW_WORDS_TARGET = 5` is a named constant in `types/daily-plan.ts`; the owner should confirm it. New words are zero until the learner has a studied vocabulary word, so a cold start schedules none.
  - **Quota constants.** `AI_QUOTA_DEFAULTS` was not changed. It has no per-user feature map (its per-feature map is the guest bucket), so an entry there would either touch the guest buckets or need a new field. The per-user budget is feature-agnostic and the feature needs no default of its own.
  - **Cached summary staleness.** Tasks are recomputed each request, but a cached summary keeps the counts it was generated with for the rest of the UTC day.
  - **Failed summaries are negative-cached for the UTC day.** Resolved by the 2026-12-21 review fix under Landed; the failure marker is `contentPlan:<userId>:<utcDay>:failed`.
  - **Summary language.** English, per the prompt. The owner has not confirmed it against the Chinese-first prompts used elsewhere.
  - **Availability excludes quota.** `made_for_you` availability means studied vocabulary exists. Quota headroom is not part of it; 44-07 reads the counter.
  - **Guardian scope.** The summary check lives in `types/daily-plan.ts`, not in `ContentGuardian`. 44-02's rule set has no free-text rule.
  - **Nudge.** `ContentNudge` is declared here so the field type exists. `nudge` is always null until 44-05.
  - **No integration test.** Coverage is unit tests with fakes and the real pure rules. No database or Redis integration test ran.
