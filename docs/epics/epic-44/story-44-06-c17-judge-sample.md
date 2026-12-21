---
purpose: "Story 44-06 — C17 LLM-as-judge spot-check on a 10 percent sample of E.4 generations, charged to the system daily call cap (owner decision, no learner quota), with a structured log"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 44-06: C17 judge sample

**Status:** completed

## Requirement

**As a** product owner, **I want** a sampled quality check on generated questions, **so that** I can see whether generated content is good without judging every item.

C17 is homed at this epic in the feature inventory (`docs/business/research/feature-inventory.md:105`). The judge runs on a 10 % sample and is charged to the system call cap (50 judge calls per UTC day), not the learner quota.

### Acceptance criteria

- [x] The sample rate is 10 % of E.4 generations; verify with an integration test over a fixed set of contentIds (`c17-judge-sample.test.ts`: 107 of 1000 pinned ids).
- [x] The judge is charged to the system daily call cap, not `IAIQuota`; verify with a test (`GenerateContentService.c17-judge.test.ts`: exactly one quota consume, for the learner).
- [x] Each judged item writes one structured log record; verify with a test on the record shape (`C17JudgeService.test.ts`).

### Rules

- The judge output is never shown to a learner. The judge returns nothing to the request; it writes one log record and is never read back.
- The judge never blocks, changes or fails the learner response: `submit` is fire-and-forget, every judge failure is caught and logged.
- The sampling rule (stable hash of contentId) is chosen at build and recorded in this story's Status.

## Verification

| Command                                                                                           | Result                                                            |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `npx vitest run` (backend: the optional-auth guard, `modules/assistant`, `modules/ai`, `prompts`) | 61 files, 654 tests pass                                          |
| `npm run test:full --workspace=@mandarin/backend`                                                 | 280 files, 2941 tests pass                                        |
| `npm run test:full` (root, all workspaces)                                                        | see Status                                                        |
| `npm test` (changed scope)                                                                        | 64 + 10 + 3 files, 1106 tests pass                                |
| `npm run format:check`                                                                            | All matched files use Prettier code style                         |
| `npm run lint`                                                                                    | 0 errors; 30 warnings, none in files this story touched           |
| `npm run build`                                                                                   | pass                                                              |
| `npm run typecheck --workspace=@mandarin/backend`                                                 | pass                                                              |
| `npm run check:module-boundaries`                                                                 | all shared imports respect the direction rule; naming guard clean |
| `npm run check:commit-message`                                                                    | run on the commit (gate 21)                                       |

## Status

- **Sampling rule (recorded per the Rules section).** A generation is judged when `sha256(subjectKey + "\n" + contentId)`, read as the first four bytes big-endian, mod 100, is below 10. `subjectKey` is `user:<userId>` for a registered learner and `guest:<guestKey>` for a guest. The rule is pure, reads no clock and no random source, and is pinned by fixture in `apps/backend/src/modules/assistant/__tests__/c17-judge-sample.test.ts`.
- **Cap source: OWNER DECISION.** No system-level spend cap exists in Epic 34. The only spend control is the guest-scoped breaker (`ai.cost.guestDailyBreakerUsd`, story 34-8), which is not a system cap. The judge therefore uses a config-injected daily call cap, `C17_JUDGE_DEFAULT_DAILY_CALL_CAP = 50` judged calls per UTC day (`apps/backend/src/modules/assistant/types/c17-judge.ts`), counted in the shared counter store (`c17_judge:calls:<utcDay>`). It is a call count, not micro-USD. A real spend cap needs Epic 34's cost governance. The owner approved the value and unit on 2026-12-21: 50 judged calls per UTC day. The learner counter (`IAIQuota`) is never consumed for the judge.
- **Fail-closed cap.** A cap counter that cannot be read skips the judge (`capDecision: unavailable`) rather than spending unmetered.
- **Judge route.** `AI_GATEWAY` (task `c17_judge`), prompt `c17_judge` v1 (`apps/backend/src/prompts/c17-judge/v1.ts`). The gateway call carries no learner identity, so the AI call log writes no per-learner counter and the guest breaker is not incremented.
- **Additive Epic 34 contract touch.** `c17_judge` added to `AI_FEATURES` (`packages/shared-types/src/index.ts`), `AI_TASKS` (`apps/backend/src/modules/ai/types/ai-tasks.ts`), the `ai.routing.taskProviders` default, and the cost-by-surface enum (`apps/backend/src/shared/docs/openapi.yaml`). Same pattern as `daily_plan_summary` in 44-04. The AI call log `surface` column is a plain string, so no migration. `QuotaCounterStore` is re-exported from the AI module barrel for the cap counter.
- **Structured log.** One record per sampled generation, emitted as `c17_judge` with `{event, contentId, verdict, agreement, sampled, capDecision}`. `capDecision` is `allowed`, `exhausted` or `unavailable`; `verdict` and `agreement` are null when no verdict exists. No learner identifier and no free text is written.
- **Agreement measure, for the owner to read.** On the success path the Guardian has already passed the set, so the Guardian verdict is always `pass`. `agreement` therefore equals `verdict === "acceptable"`, and the ~85 % target is the judge's acceptance rate over the log. A richer comparator would need a second deterministic check on the same set; that is not built here.
- **Hook.** `GenerateContentService` calls `judge.submit` after the learner's quota charge succeeds and before the response returns. The default scheduler defers the judge with `setImmediate`. A refused charge never reaches the judge (asserted).
- **Commits:** the one story commit (`feat(epic-44): c17 judge spot-check sample with system cap (44-06)`).
- **Not done / limitations:** the cap is shared across instances only when Redis is available; with the in-memory counter fallback it is per process. Its value and unit were approved by the owner on 2026-12-21 (above). No frontend change; the judge output is never shown to a learner.
