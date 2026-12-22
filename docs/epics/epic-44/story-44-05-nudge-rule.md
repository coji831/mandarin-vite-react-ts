---
purpose: "Story 44-05 — One in-app nudge rule: opt-in default off, quiet hours 21:00–08:00 learner-local, A/B through the Epic 32/34 payload, fails closed without a timezone"
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 44-05: Nudge rule

**Status:** completed

## Requirement

**As a** learner who opted in, **I want** one in-app practice nudge at a sensible time, **so that** I am reminded without being interrupted.

One rule, `nudge.review_due.v1`, evaluated at request time. Nothing is pushed and no background job runs. The rule lives in `apps/backend/src/modules/assistant/types/nudge.ts`.

### Acceptance criteria

- [x] A new learner gets no nudge (`optInDefault: false`); verify with a unit test.
- [x] Nothing is returned 21:00–08:00 learner-local; verify with a unit test on a fixed clock.
- [x] A missing timezone or quiet-hours value returns `null` (fails closed); verify with a test.
- [ ] `experimentId` and `variant` come from the Epic 32 payload and the Epic 34 flag store; verify with a test.

### Rules

- In-app only; no push; no background job.
- Timezone storage is not in the tree (plan Risks). Do not add a schema change without returning to the owner.

## Verification

| Command                                                                     | Result                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:full`                                                         | pass: 276 files / 2913 tests (backend), 263 files / 2060 tests (second project); exit 0                                                                                                                                                                                                                                                                                                                |
| `npx vitest run apps/backend/src/modules/assistant apps/backend/src/shared` | pass: 51 files, 588 tests, including `nudge-rule.test.ts` (truth table, quiet-hour edges 20/21/7/8, every hour of the window, timezone reader with fixed instants, pinned A/B assignment, control message null) and the nudge block of `DailyPlanService.test.ts` (opt-in default off, control and nudge buckets, quiet hours, missing timezone, zero reviews, cold start, opt-in read failure, guest) |
| `npm run typecheck --workspace=@mandarin/backend`                           | pass (tsc --noEmit, no errors)                                                                                                                                                                                                                                                                                                                                                                         |
| `npm run check:module-boundaries`                                           | pass (direction rule and naming guard clean)                                                                                                                                                                                                                                                                                                                                                           |
| `npm run format:check`                                                      | pass (all matched files use Prettier code style)                                                                                                                                                                                                                                                                                                                                                       |
| `npm run lint`                                                              | 0 errors; 30 warnings, none in the files this story touches                                                                                                                                                                                                                                                                                                                                            |
| `npm run lint:css --workspace=@mandarin/frontend`                           | 0 errors; 6 warnings, none in the files this story touches                                                                                                                                                                                                                                                                                                                                             |
| `npm run build`                                                             | pass                                                                                                                                                                                                                                                                                                                                                                                                   |
| `npm test`                                                                  | pass: 58 files / 889 tests (backend), 10 files / 100 tests, 3 files (changed scope)                                                                                                                                                                                                                                                                                                                    |

## Status

- Commits: the story commit (`feat(epic-44): rule-scheduled nudge with quiet hours and A/B (44-05)`); SHA derived at close by `npm run epic:close`.
- Landed:
  - `apps/backend/src/modules/assistant/types/nudge.ts` (rule `nudge.review_due.v1`, quiet hours 21:00 to 08:00 learner-local, `localHourIn`, deterministic A/B `assignNudgeVariant`, `buildNudge`, opt-in and timezone source interfaces)
  - `apps/backend/src/modules/assistant/services/nudge-sources.ts` (fail-closed defaults: not opted in, no timezone)
  - `apps/backend/src/modules/assistant/services/DailyPlanService.ts` (`resolveNudge`, evaluated at request time on the registered-learner path; null for guests and cold starts)
  - `packages/shared-types/src/assistant-content.ts` (comment only; `ContentNudge` reused, not redeclared)
  - `apps/backend/src/shared/docs/openapi.yaml` (the `nudge` object now lists its properties)
  - tests: `apps/backend/src/modules/assistant/__tests__/nudge-rule.test.ts`, and the nudge block of `apps/backend/src/modules/assistant/__tests__/DailyPlanService.test.ts`
- Not done / limitations:
  - **Live nudges re-homed to Epic 46 story 46-1 (2026-12-22).** There is no opt-in store and no learner timezone field in `apps/backend/prisma/schema.prisma`. Both default sources fail closed, so no nudge reaches a learner until the owner approves a store. Question: "Where is the per-learner nudge opt-in stored (a new Prisma field or model), and where is the learner IANA timezone stored (a new field on the user profile, and which surface sets it)?" No Prisma model or migration was added in this story. The owner decision is taken: Epic 46 story 46-1 adds the `NudgePreference` model (opt-in and IANA timezone) and wires the sources.
  - **Epic 34 flag key not added.** `AI_FLAG_KEYS` has no nudge or A/B key. `experimentId` is the rule constant `nudge_review_due_v1`, carried into the payload; the variant is a hash of `experimentId:userId`. A flag key would be an Epic 34 change and is not in this story.
  - **Control variant is measured, not shown.** A matched control learner receives `message: null`. Nothing records the exposure yet; the activity event wiring (Epic 32 `experimentId`/`variant`) is not part of this story.
  - **Rule is evaluated per request.** No background job and no push. The nudge is not cached, so each request re-reads opt-in and timezone.
  - **New-word target and quota are unchanged** by this story.
  - **No integration test.** Coverage is unit tests with fakes and the real pure rule. No database or Redis integration test ran.
