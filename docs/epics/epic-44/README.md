---
purpose: "Epic 44 pack — Guardian Content + Agent Contract, M1 only: deterministic Content-Guardian, Made-for-You lesson builder, rule-scheduled daily plan with cached summary, one opt-in nudge, C17 judge sample. M2 agent contract and machine tokens deferred (A33)."
status: completed
last-verified: 2026-12-22
type: planning
---

# Epic 44: Guardian Content + Agent Contract (M1)

**Status:** completed — closed 2026-12-22 on the M1 scope after the gaps were re-homed. AC1 to AC6 are met as delivered; the guest bucket is not v1 (BM L1), the nudge store, Settings control and Start lesson destination moved to Epic 46 (stories 46-1 to 46-3), and M2 is deferred (A33). Owner-ack 2026-12-22: "close epic 44".

Binding text: [`docs/planning/epics/epic-44.md`](../../planning/epics/epic-44.md) (wins on conflict; edited 2026-12-21 under the owner approval recorded in Decisions D9). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Readiness: `npm run epic:ready -- 44` reports READY (dependencies 27, 32, 34, 35, 42, 43 all completed, 2026-12-21).

## Goal

Ship the E.4 content lane on M1: a deterministic Content-Guardian that every generated item must pass, a Made-for-You lesson builder and a daily plan built on it, one opt-in practice nudge, and a C17 judge sample. This is the end of the Tier-1 critical path. M2 (the E.5 agent contract and machine-token infrastructure) is deferred under A33 and is not a close criterion.

## Scope

**In:**

- M1 (E.4): `POST /v1/assistant/generate/content` with the Content-Guardian (vocab whitelist ⊆ studied set, `content_id` existence, grammar constraint, sanitize). Rule-scheduled daily plan with a UTC-day cached LLM summary. Made-for-You lesson builder. One nudge rule (in-app, opt-in, quiet hours, A/B through 32/34). C17 judge on a 10 % sample of generations.
- Frontend: `ContentPlanStrip` on the dashboard, Made-for-You detail page at `/learn/made-for-you`, nudge opt-in control in Settings. Storybook-first, components only, no page story.
- Verification artifact with Guardian rejection evidence and the AC1–AC6 truth-check (story 44-08).

**Out:**

- M2 agent contract (`GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak`) and machine-token infrastructure (G6: token store, scoping, rate limits) → deferred, not v1 (A33; returns only when the owner re-sequences it).
- Autonomous / LangGraph agent → satellite `agents-pinyinpal`.
- ML-bandit nudges → not v1.
- RAG embeddings → satellite.

**Edge cases (named for the stories that own them):**

- Guest: rule-only daily plan with no LLM summary; Made-for-You charged to the guest `made_for_you` bucket (1 per day) (44-03, 44-04, 44-07).
- Empty studied set (cold start): generation refused before any model call, no quota charged; the plan shows an Empty state with a TextLink (44-03, 44-07).
- Error: Guardian rejects a candidate → one regeneration, then `content_rejected` shown inline; no quota charged (44-03, 44-07).
- Loading: Button loading and disabled, polite status text, `aria-busy` on the region (44-07).
- Offline: no request is sent; an Alert tone warn explains the state (44-07).
- Plan failure: the strip shows an error with a retry action; the dashboard is not blocked (44-04, 44-07).
- Summary failure: tasks render without the summary line and without an Alert (44-04, 44-07).
- Nudge with a missing learner timezone or quiet-hours value: suppressed (fails closed) (44-05).
- Retry after quota exhaustion: the button stays disabled and shows the reset time from the counter (44-07).

**Decisions:**

| #   | Decision                                                                                                                                                                                                                                                                                                                                            | Basis                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Whitelist = the studied set from `getStudiedSet` (AC3). Keys are `${itemType}:${itemId}`, built from rows with `studyCount > 0`. Imported from `@mandarin/shared-constants`, never redeclared.                                                                                                                                                      | `packages/shared-constants/src/mastery.js:57` (verified 2026-12-21)                                                                                                                      |
| D2  | PhaseScope ranks and limits Made-for-You candidates only and never locks or declines. This supersedes the "whitelist ⊆ unlocked" wording in the BR pre-answers of the binding text.                                                                                                                                                                 | `docs/planning/epics/epic-42.md:21` (the "never a lock" text; line 19 is the Epic 42 AC index); `apps/backend/src/modules/retrieval/services/DeterministicRetriever.ts:15,45` (verified) |
| D3  | Nudge opt-in default OFF until the learner enables it.                                                                                                                                                                                                                                                                                              | Taken: owner approved 2026-12-21 (owner-only default; owner direction 2026-12-21)                                                                                                        |
| D4  | Quiet hours 21:00–08:00 learner-local; nothing is sent outside the window.                                                                                                                                                                                                                                                                          | Taken: owner approved 2026-12-21 (owner-only default)                                                                                                                                    |
| D5  | One nudge rule (`nudge.review_due.v1`) with one AC; A/B through the Epic 32 `experimentId`/`variant` payload and the Epic 34 flag store. No ML bandit.                                                                                                                                                                                              | Taken: owner approved 2026-12-21 (owner-only default)                                                                                                                                    |
| D6  | C17 judge runs on a 10 % sample of E.4 generations, charged to the system call cap (50 judge calls per UTC day, not the learner quota); each judged item writes a structured log record.                                                                                                                                                            | Taken: owner approved 2026-12-21 (owner-only default). Feature inventory: `docs/business/research/feature-inventory.md:105`                                                              |
| D7  | No idempotency key in v1. `AIQuotaConsumeRequest.idempotencyKey` exists as an optional field (`packages/shared-types/src/index.ts:617`) and Epic 44 does not send it; a repeat POST re-spends the counter.                                                                                                                                          | Taken: owner approved 2026-12-21 (owner-only default). Contract verified                                                                                                                 |
| D8  | Daily-plan summary cached per (user, UTC day) through `CacheService`. Guests get a rule-only plan with no LLM summary.                                                                                                                                                                                                                              | Taken: owner approved 2026-12-21 (owner-only default). `apps/backend/src/shared/infrastructure/cache/CacheService.ts` exists                                                             |
| D9  | Owner acknowledged 2026-12-21 ("approve all"). The binding epic file now carries AC5 and AC6 (as Rough AC 5 and 6), the superseded note on the D2 pre-answer, the owner-only decisions taken (D3 to D8), and the dated closure note. The epic-status flip is the other binding edit. This README remains the plan of record for the rationale.      | Epic rule: a binding-text change needs owner acknowledgement first. Owner acknowledged for AC5, AC6 and D2 on 2026-12-21                                                                 |
| D10 | Made-for-You builder and the daily-plan summary use the production `AI_GATEWAY` (`AIGateway` with `GeminiProvider`, `apps/backend/src/modules/ai/nest/ai.module.ts:75-88`), not `AssistantModelAdapter`. `FakeAssistantModelAdapter` is wired only into the assistant turn path (`apps/backend/src/modules/assistant/nest/assistant.module.ts:64`). | Verified 2026-12-21. This is the riskiest assumption in the plan, and it is checked, not assumed (see Risks)                                                                             |
| D11 | The dashboard strip is named `ContentPlanStrip`. Epic 35 already owns `DailyPlanStrip`, `useDailyPlan` and `dailyPlan` names in `apps/frontend/src/features/dashboard/`.                                                                                                                                                                            | Verified name collision, 2026-12-21                                                                                                                                                      |

**Risks:**

- Riskiest assumption: the production generation path reaches a real model. Verified for `AI_GATEWAY`; the assistant turn adapter is the fake. Re-check at the start of 44-03. If the Made-for-You builder cannot use `AI_GATEWAY`, that is a scope escalation to the owner, not a local build.
- The Guardian's id checks need a structured-output spike before 44-02.
- Learner timezone storage is not in the tree: `apps/backend/prisma/schema.prisma` has no timezone field (verified). The nudge fails closed until this is resolved in 44-05.
- No scheduler package is in `package.json` (verified). The rule scheduler evaluates at request time; there is no background job.
- Partial reuse: `LearnerContextRepository.listStudyRows` (`apps/backend/src/modules/assistant/repositories/LearnerContextRepository.ts:30`, Epic 43-04) already reads the per-user study rows. Story 44-01 may reduce to exposing that read as the Guardian whitelist source.

**Open questions (recommendation recorded for each; none blocks the plan):**

- Which gateway `ExplainService` uses in production (blocks 44-03): answered. `ExplainService` receives `AI_GATEWAY`, which is Gemini-backed (`ai.module.ts:75-88`). Recommendation taken: use `AI_GATEWAY`.
- `getStudiedSet` content-id shape (blocks 44-01): answered in part. Keys are `${itemType}:${itemId}` (`mastery.js:57-70`). Recommendation taken: confirm the `itemType` vocabulary in 44-01.
- Scheduler package and the owner of the study-row read: no scheduler package exists. Recommendation taken: reuse the assistant `LearnerContextRepository` read; no new repository.
- Learner timezone storage: not present. Recommendation taken: nudges are suppressed for a learner with no timezone, and no schema change is made in 44 unless 44-05 finds one is required (that would come back to the owner).
- Guardian grammar constraint source: not defined in code (`apps/backend/src/modules/grammar/` has the service and repository, not a constraint vocabulary). Recommendation taken: confirm the source before 44-02 starts; do not start 44-02 on an undefined constraint.
- AI feature for the daily-plan summary: no value in `AI_FEATURES` fits (`packages/shared-types/src/index.ts:571-581`). Recommendation taken: escalate a new `AIFeature` value to Epic 34's contract at 44-04; do not charge the summary to `made_for_you`.
- `learn_made_for_you` route: absent from `apps/frontend/src/shared/constants/paths.ts` (verified). Recommendation taken: add it in 44-07.

## Seam contracts

**Owns (this epic defines them; no other epic redeclares them):**

- `GeneratedItem` (`word` or `grammar`, with `contentId`), `GeneratedContent` (`{contentId, items, sanitized}`, where `sanitized: true` is set only by the Guardian), `GenerateContentRequest` (`{kind: 'made_for_you', targetCount 1..10, focus?}`), `GenerateContentResponse` (`{content, quotaRemaining, resetAt}`) — `packages/shared-types/src/assistant-content.ts`, re-exported from `packages/shared-types/src/index.ts` (new in 44-03).
- `ContentNudge` (`{ruleId: 'nudge.review_due.v1', experimentId, variant, message | null}`) and `ContentDailyPlanSummary` (`{utcDay, tasks[], summaryText | null, nudge | null}`) — same file.
- `GuardianViolationCode` (`vocab_not_studied`, `content_id_missing`, `grammar_constraint`, `unsafe_text_sanitized`), `ContentGuardian.check(candidate, ctx) → GuardianVerdict {ok, violations, sanitized}` — backend-only, `apps/backend/src/modules/assistant/types/guardian.ts`. `ok` is false only for whitelist, id or grammar violations; sanitize never rejects.
- `NudgeRule` (`{id, experimentId, optInDefault: false, quietHours: {21, 8}, matches(ctx)}`) — backend-only, `apps/backend/src/modules/assistant/types/nudge.ts`.
- Route `POST /v1/assistant/generate/content` — new; no `ROUTE_PATTERNS` entry exists today (verified). The entry lands in `packages/shared-constants/src/index.js` in 44-03 with an OpenAPI contract test modelled on `apps/backend/src/modules/goal-router/__tests__/goal-router-openapi.test.ts`. The envelope is `{ success, data }` (`docs/guides/conventions/backend.md:468`).

**Imports (owned by other epics; tests inject the fake or fixture):**

- `getStudiedSet` — Epic 35, `packages/shared-constants/src/mastery.js:57`.
- `IAIQuota` — Epic 34, `packages/shared-types/src/index.ts:640`, wired as `AI_QUOTA`. `AICallLog` — Epic 34, `apps/backend/prisma/schema.prisma`.
- `AI_GATEWAY` — `apps/backend/src/modules/ai/gateway/ai-gateway.ts`.
- `PhaseScope` and `Retriever` — Epic 42, `apps/backend/src/modules/retrieval/types/index.ts:8`.
- `experimentId` / `variant` payload — Epic 32; flag store — Epic 34 (`epic-34.md:14`).
- `CacheService` — `apps/backend/src/shared/infrastructure/cache/CacheService.ts`.

## Stories

| #     | Story                                                                          | Status    | Commit                 |
| ----- | ------------------------------------------------------------------------------ | --------- | ---------------------- |
| 44-01 | Per-user studied-row loader feeding `getStudiedSet` (BE)                       | completed | 38707c4c               |
| 44-02 | Guardian rule set, validator, sanitize (BE; needs 01)                          | completed | 53774d0f               |
| 44-03 | `generate/content` route + Made-for-You builder (BE; needs 02)                 | completed | c85e8015, fix 967634b7 |
| 44-04 | Daily plan: rule scheduler, UTC-day cache, summary (BE; needs 02)              | completed | dea75f8a               |
| 44-05 | Nudge rule: opt-in, quiet hours, A/B via 32/34 (BE; needs 04)                  | completed | b82255c1               |
| 44-06 | C17 judge sample (BE; needs 03)                                                | completed | 81e974fc               |
| 44-07 | Frontend: ContentPlanStrip, Made-for-You, nudge control (FE; needs 03, 04, 05) | completed | c1fc07e4               |
| 44-08 | Verification artifact and AC1–AC6 truth-check (docs; needs 01–07)              | completed | bc81f6b2               |

## Acceptance criteria

AC1–AC6 are the binding text (`docs/planning/epics/epic-44.md`); AC3 and AC4 carry the re-homed wording of 2026-12-22. AC5 and AC6 were added on 2026-12-21 under owner approval (Decisions D9). Each box is ticked at close only if delivered and verified.

- [x] 1. BE: the Guardian rejects out-of-whitelist vocab and a non-existent `content_id` (integration test); generated content is sanitized (`sanitized: true` set only by the Guardian). Verify: 44-02 and 44-03 integration tests. The v1 grammar constraint list is empty (`V1_GRAMMAR_CONSTRAINTS = []`, `apps/backend/src/modules/assistant/types/guardian.ts:71`), so the grammar leg is a no-op in v1. Named follow-up: define the constraint source, with the grammar owner as the decider (the docs do not name one; the owner names them).
- [x] 2. BE: daily plan = rule scheduler + thin LLM summary (no autonomous agent); cached per (user, UTC day); the per-user daily budget is enforced through `IAIQuota` with no Epic 44-local cap. Verify: 44-04 tests, including a cache-hit test and a summary-failure test.
- [x] 3. BE: the Made-for-You builder generates Guardian-validated content under `IAIQuota` (users within the per-user daily budget); the whitelist is `getStudiedSet`, imported not redeclared. The guest `made_for_you` bucket is not v1 (BM L1): a guest-keyed server study store breaks `business-model.md:63,144` (guests are session-local). Verify: 44-03 tests; grep shows no redeclared `getStudiedSet`.
- [x] 4. FE: `ContentPlanStrip` and the Made-for-You surface render all states listed in the design note; Storybook-first, no page story. Verify: 44-07 stories and component tests. The nudge settings control moved to Epic 46 (story 46-2), 2026-12-22.
- [x] 5. BE (added by this plan, D9): one nudge, in-app, rule-scheduled and evaluated at request time, with no background job and no push; opt-in default OFF; nothing sent 21:00–08:00 learner-local; A/B payload through 32/34; suppressed when timezone or quiet hours are missing. Verify: 44-05 unit tests with a fixed clock. Met as code; not live until Epic 46 story 46-1 lands the store and timezone: no opt-in store and no timezone field today, so the nudge fails closed (Deferrals). The store-backed opt-in and timezone source moved to Epic 46 (46-1), 2026-12-22.
- [x] 6. BE (added by this plan, D9): C17 judge on a 10 % sample of E.4 generations, charged to the system call cap (50 judge calls per UTC day) and not the learner quota, with one structured log record per judged item. Verify: 44-06 integration test on the sample rate and the log shape. **Met; cap decided 2026-12-21:** the owner approved 50 judge calls per UTC day (Verification, owner decisions).

## Deferrals

- **Guest whitelist source (AC3, guest `made_for_you` bucket): not v1 (BM L1).** A guest has no studied set, so a guest is refused before any model call with 409 `STUDIED_SET_EMPTY` and no charge. A guest can pass the studied-set gate only once a guest-keyed study store exists, and that store is a schema change. Closure: not v1 (BM L1): a guest-keyed server study store breaks `business-model.md:63,144` (guests are session-local). Source: [verification-artifact-44-08.md](verification-artifact-44-08.md) section 4.
- **Nudge opt-in store and learner timezone (AC5, live): Epic 46 (46-1).** Neither exists: `apps/backend/prisma/schema.prisma` has no learner timezone field and no Epic 44 opt-in model. The nudge fails closed, so no nudge is sent to any learner. Closure: re-homed to Epic 46 story 46-1 (`NudgePreference` model, 2026-12-22). Until it lands AC5 is met as code only.
- **Nudge settings control (AC4; 44-07 AC3, Settings Switch "Practice nudges", default off): Epic 46 (46-2).** A Settings control would save to nothing while the opt-in store does not exist, so it is not built. Closure: re-homed to Epic 46 story 46-2 (2026-12-22). Recorded in `story-44-07-frontend-plan-and-made-for-you.md`.
- **Start lesson destination (Made-for-You surface): Epic 46 (46-3).** The "Start lesson" button only moves focus to the lesson heading. Receiver: Epic 46 story 46-3, an in-page stepper (re-homed 2026-12-22).
- M2 agent contract (`GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak`) and machine-token infrastructure (G6): not v1 (A33; returns only when the owner re-sequences it).
- Autonomous / LangGraph agent: satellite `agents-pinyinpal`.
- RAG embeddings: satellite.
- ML-bandit nudges: not v1.
- Learner timezone storage: not v1; the closure is the nudge store entry above. Nudges stay suppressed for a learner with no timezone.
- Real model for the assistant turn adapter (`FakeAssistantModelAdapter`): not in this epic; the Made-for-You path uses `AI_GATEWAY` (D10).

## Verification (at close)

Close date 2026-12-22. The first gate run was at `bc81f6b2` (2026-12-21); three code commits landed after it (`86a14b36`, `f1ea7c3f`, `1085ea1d`). The Tier 2 gates were re-run at HEAD `59823a60` on 2026-12-22 and are recorded in the re-run table below; the second table is the earlier `bc81f6b2` record, kept for history. Raw logs are written under `logs/` (git-ignored).

**Binding text and owner acknowledgement.** The binding edits that Decisions D2 to D9 record (AC5 and AC6 added, the PhaseScope note superseded, the owner-only defaults, and the dated closure note) were applied in commit `835f2de4`, and the owner acknowledged them on 2026-12-21 ("approve all"). The `epic-status` flip is part of the same binding change.

**Status.** `completed`. On 2026-12-21 the epic closed `completed-with-gaps` with AC3 to AC5 open. On 2026-12-22 the owner said "move all the gap of epic 44 to 46", "close epic 44" and "start epic 46": the gaps were re-homed to Epic 46 (stories 46-1 to 46-3) in commit `59823a60`, the binding AC3 and AC4 text was reworded to what was delivered, and all six AC boxes are ticked against that text. Nothing is ticked that was not delivered: the nudge store, Settings control and Start lesson destination are Epic 46 work and are not claimed here.

**Tier 2 re-run at HEAD `59823a60` (2026-12-22).** Row 9 is parked and not run.

| Gate                        | Command                                                                                               | Result at `59823a60`                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 6 Full tests                | `npm run test:full`                                                                                   | PASS: 288 files, 3023 tests                                                  |
| 7 Story tests and ledgers   | `npm run test-storybook`; `check:registry-stories`; `check:module-boundaries`; `check:page-inventory` | PASS                                                                         |
| 8 Design lint               | `npm run design:lint`                                                                                 | PASS                                                                         |
| 9 Parked                    | not run                                                                                               | Parked 2026-12-13 (`.claude/skills/quality-gates/references/tier2-notes.md`) |
| 10 Backend type-check       | `npm run typecheck --workspace=@mandarin/backend`                                                     | PASS                                                                         |
| 11 Frontend audit           | `npm run design-audit:foundation`                                                                     | PASS (machine part; KF-006 baseline)                                         |
| 12 Backend audit            | the backend-audit skill                                                                               | PASS: 0 HIGH, 2 MEDIUM, 3 LOW findings, carried below                        |
| 13 Docs, AC and truth-check | `npm run check:system-map`; `npm run check:doc-links`                                                 | PASS: doc links 127 unresolved, all pinned in the baseline                   |
| 14 Design parity            | `npm run check:design-parity`                                                                         | PASS                                                                         |
| 15 Name discipline          | `npm run check:spine-parity`                                                                          | PASS                                                                         |
| 16 Class catalog            | `npm run check:class-catalog`                                                                         | PASS                                                                         |
| 17 Rule surface budget      | `npm run check:load`                                                                                  | PASS                                                                         |
| 18 Solar parity             | `npm run check:solar-parity`                                                                          | PASS                                                                         |
| 19 Content seeds            | `validate:radical-content`; `validate:grammar-content`; `validate:chengyu-content`                    | PASS                                                                         |
| 20 Custom-property closure  | `npm run check:closure`                                                                               | PASS                                                                         |
| Extra                       | `npm run test:parity`                                                                                 | PASS                                                                         |

**Gate 12 findings at `59823a60` (known limits, not fixed in this close).**

- MEDIUM: `assistant.module.ts:38` deep-imports `StudyQueueRepository` from another module's internals, not its `index.js` barrel. Carried to Epic 46 as a fix story.
- MEDIUM: `GenerateContentService.ts:174-177`: the Guardian checks `contentId` against the studied set but not that item text uses only studied vocabulary, and nothing enforces `targetCount` or focus after generation. Carried to Epic 46 (the Guardian is consumed by Epic 46 AC4).
- LOW: the nudge sources are not wired in the module (fail-closed defaults). This is the Epic 46 re-home, story 46-1.
- LOW: the quota check and the charge are separate around the model call, so concurrent requests can overspend the headroom. Carried to Epic 46 as a note.
- LOW: `DailyPlanService.ts:131` uses an empty `itemTypePrefix` (`""`) to mean all types. Note only.

**Earlier gate table at `bc81f6b2` (2026-12-21), kept for history.** Tier 1 rows 1 to 5 and 21 and Tier 2 rows 6 to 20 (row 9 is parked). Every command was run with exit code 0 unless stated.

| Gate                          | Command                                                                                                                                                      | Result                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Format                      | `npm run format:check`                                                                                                                                       | PASS, exit 0 (`logs/gate1-format-check-20261221-112829.log`)                                                                                                                                            |
| 2 Lint                        | `npm run lint`                                                                                                                                               | PASS, exit 0 (`logs/gate2-lint-20261221-113008.log`)                                                                                                                                                    |
| 3 CSS lint                    | `npm run lint:css --workspace=@mandarin/frontend`                                                                                                            | PASS, exit 0 (`logs/gate3-lint-css-20261221-113040.log`)                                                                                                                                                |
| 4 Build and type-check        | `npm run build`                                                                                                                                              | PASS, exit 0 (`logs/gate4-build-20261221-113044.log`)                                                                                                                                                   |
| 5 Tests, changed scope        | `npm test`                                                                                                                                                   | PASS, exit 0 (`logs/gate5-test-changed-20261221-113111.log`)                                                                                                                                            |
| 6 Full tests                  | `npm run test:full`                                                                                                                                          | PASS: 268 files, 2089 tests passed, exit 0 (`logs/gate6-test-full-20261221-112829.log`)                                                                                                                 |
| 7 Story tests and ledgers     | `npm run test-storybook --workspace=@mandarin/frontend`; `npm run check:registry-stories`; `npm run check:module-boundaries`; `npm run check:page-inventory` | PASS: storybook exit 0 (`logs/gate7-storybook-20261221-112829.log`); all 42 shared components pass the storybook contract; module boundaries clean; page inventory 28 entries (26 conforms, 2 diverges) |
| 8 Design lint                 | `npm run design:lint`                                                                                                                                        | PASS: 0 errors, 0 warnings, 0 infos                                                                                                                                                                     |
| 9 Parked                      | not run                                                                                                                                                      | Parked 2026-12-13 (`.claude/skills/quality-gates/references/tier2-notes.md`)                                                                                                                            |
| 10 Backend type-check         | `npm run typecheck --workspace=@mandarin/backend`                                                                                                            | PASS, exit 0 (`logs/gate10-typecheck-backend-20261221-113118.log`)                                                                                                                                      |
| 11 Frontend audit             | `npm run design-audit:foundation`, then the frontend-audit skill (scoped, see below)                                                                         | PASS: foundation gate 0 page-anatomy findings; judgement sweep of the epic 44 frontend files, no blocking finding                                                                                       |
| 12 Backend audit              | the backend-audit skill (scoped, see below)                                                                                                                  | PASS: no HIGH finding in the epic 44 backend files; one MEDIUM finding (shared exception filter) for owner review                                                                                       |
| 13 Docs, AC and truth-check   | `npm run check:system-map`; `npm run check:doc-links`                                                                                                        | PASS: system map CHECK PASS; doc links 127 current, 127 baseline, 0 new, 0 stale. AC3 to AC5 open by design (closes `completed-with-gaps`). Truth-check below                                           |
| 14 Design parity              | `npm run check:design-parity`                                                                                                                                | PASS: 45 token/var pairs                                                                                                                                                                                |
| 15 Name discipline            | `npm run check:spine-parity`                                                                                                                                 | PASS: 92 canonical, 2 override, 48 domain, 0 generic, 0 deprecated                                                                                                                                      |
| 16 Class catalog              | `npm run check:class-catalog`                                                                                                                                | PASS: 160 classes, up to date                                                                                                                                                                           |
| 17 Rule surface budget        | `npm run check:load`                                                                                                                                         | PASS: always-on 5,754 B with 13,246 B headroom; worst path 29,088 B                                                                                                                                     |
| 18 Solar parity               | `npm run check:solar-parity`                                                                                                                                 | PASS: every gate resolves and is runnable by solar                                                                                                                                                      |
| 19 Content seeds              | `npm run validate:radical-content`; `npm run validate:grammar-content`; `npm run validate:chengyu-content`                                                   | PASS: radicals clean; 153 grammar patterns (148 HSK 1 to 2); 55 idioms                                                                                                                                  |
| 20 Custom-property closure    | `npm run check:closure`                                                                                                                                      | PASS: 0 genuinely dangling; 16 declared but unread (informational)                                                                                                                                      |
| 21 Commit message             | `npm run check:commit-message`                                                                                                                               | PASS on the branch range before the close commit: 11 checked, 0 findings, 1 warning. Re-run on the close commit after it is made                                                                        |
| Extra (frontend machine gate) | `npx --no-install @google/design.md lint DESIGN.md`                                                                                                          | PASS, exit 0 (`logs/gate13-design-md-lint-20261221-113140.log`)                                                                                                                                         |
| Epic close                    | `npm run epic:close`                                                                                                                                         | Run on the working tree after the flip: 8 findings, all on epics 37 to 43 (other epics' close records); none on epic 44                                                                                 |

**Known failures.** No gate was red, so no `KF-` entry was matched. The spine full design audit is the documented baseline: `276 error(s), 405 warning(s) in 681 finding(s)` (printed by `npm run design-audit:foundation`), and its page-anatomy count is 0. The 276 errors are pre-existing. This close did not re-attribute them to file paths, so none of them is recorded as epic 44 debt.

**Frontend audit (gate 11, scoped).** The machine gates ran: the foundation gate (0 page-anatomy findings), the storybook run with the axe gate, the registry contract and the page inventory. The judgement sweep covered the epic 44 frontend files (`features/content-plan`, `features/made-for-you`, `pages/dashboard/DashboardPage.tsx`, `pages/learn/made-for-you`). Findings: no colour, spacing, z-index or font-size literal in the epic 44 code; the two hooks call their services and not `apiClient` (the matches are doc comments); stories exist for `ContentPlanStripView` and `MadeForYouPanel` and none for a page. One LOW finding is pre-existing and outside epic 44: three `Skeleton` height literals at `DashboardPage.tsx` lines 82 to 84 (lines 82 and 83 from 2026-09, line 84 from 2026-10). A full 12-fundamentals rubric walk per surface and a userflow walk were not recorded in this run; the owner can require them before ship.

**Backend audit (gate 12, scoped).** Error messages in the epic 44 controller follow the `Failed to <action>` pattern (sampled: `Failed to generate content: ...`). Auth is intentional: `POST /v1/assistant/generate/content` and `GET /v1/assistant/daily-plan` both carry `OptionalAuthGuard`, and the guest path is tested (`refuses a guest, whose studied set is always empty, with no model call and no charge`; `never returns a nudge for a guest`; `optional-auth-coverage.test.ts` exists). The epic changed no Prisma schema or migration (no `apps/backend/prisma/` path in the changed-file list). The shared types changed in `packages/shared-types/src/assistant-content.ts` and `index.ts`. MEDIUM finding for owner review: commit `967634b7` added an additive `resetAt` pass-through to the shared exception filter `apps/backend/src/nest/exception.filter.ts`, which every route uses.

**Surface table.** Each surface was opened and checked by name.

| Surface                                             | Outcome                                                                                                                                                                                                                                                                    |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                              | Module count 27 re-measured. Epic 44 content lane added to the `modules/assistant/` paragraph, two feature bullets added (`ContentPlanStrip`, Made-for-You), and the Made-for-You page added to the `pages/learn/` list. Updated in the close commit                       |
| `README.md`                                         | Opened. No Epic 44 claim (searched for the route, Guardian, daily plan, Made-for-You, ContentPlanStrip: no match). Verified current, unchanged                                                                                                                             |
| `apps/backend/README.md`, `apps/frontend/README.md` | Opened. No Epic 44 term. Verified current, unchanged                                                                                                                                                                                                                       |
| `docs/knowledge-base/`                              | Searched for the Guardian and daily-plan terms: no article. The practice is not extracted in this close (open item)                                                                                                                                                        |
| `docs/guides/`                                      | Searched for the same terms: none. Verified current, unchanged                                                                                                                                                                                                             |
| `docs/coverage.md` and generated `docs/README.md`   | Regenerated with `npm run generate:system-map` because the epic status row changed; `npm run check:system-map` PASS                                                                                                                                                        |
| Epic and story docs                                 | This README updated (status, stories table, AC boxes, Deferrals, this section). Binding file: status flip, Rough AC 5 and 6 appended, the D2 superseded note, a dated closure note (owner approval 2026-12-21). Story docs 44-01 to 44-08 already read `status: completed` |
| `.claude/rules/`                                    | No rule file in the epic 44 changed-file list. Verified current, unchanged                                                                                                                                                                                                 |
| `docs/planning/epics-25-49.md`                      | Row 44 and the Last Updated line updated                                                                                                                                                                                                                                   |

**Truth-check.** Every claim was re-derived from the code on 2026-12-21.

| Claim                                 | Checked against                                                                                                                                                                                                                                 | Result                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `POST /v1/assistant/generate/content` | `ROUTE_PATTERNS.assistantGenerateContent` (`packages/shared-constants/src/index.js:94`); `@Post("generate/content")` at `apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts:300`, `@UseGuards(OptionalAuthGuard)` at line 302 | match                                                                               |
| `GET /v1/assistant/daily-plan`        | `ROUTE_PATTERNS.assistantDailyPlan` (`index.js:95`); `@Get("daily-plan")` at line 359, `@UseGuards(OptionalAuthGuard)` at line 360                                                                                                              | match                                                                               |
| Module names                          | `apps/backend/src/modules/` lists 27 folders; the epic adds code to `assistant` only                                                                                                                                                            | match                                                                               |
| Feature names                         | `apps/frontend/src/features/` lists 26 folders, including `content-plan` and `made-for-you`                                                                                                                                                     | match                                                                               |
| Whitelist source                      | `getStudiedSet` is defined only in `packages/shared-constants/src/mastery.js:57` and re-exported by `index.js`; the backend imports it (`StudiedSetLoader.ts`)                                                                                  | no redeclaration in `apps/` or `packages/`                                          |
| Data source                           | The epic 44 services read no `content/` file (no `readFile` match). A grep for `prisma` in the epic 44 services matched `DailyPlanWordPoolRepository.ts` and a comment in `nudge-sources.ts`                                                    | as described; no content file read                                                  |
| Schema                                | No `apps/backend/prisma/` path in the epic 44 changed-file list                                                                                                                                                                                 | no migration in this epic                                                           |
| Tooling                               | `package.json` contains no `jest` entry; the runner is Vitest                                                                                                                                                                                   | Jest is not named anywhere in this README                                           |
| Links                                 | `npm run check:doc-links`                                                                                                                                                                                                                       | 127 current, 127 baseline, 0 new, 0 stale                                           |
| Dates                                 | Front matter and Last Updated lines                                                                                                                                                                                                             | 2026-12-21                                                                          |
| Counts                                | `gate6-test-full` log; `check:page-inventory`; `check:registry-stories`; `check:class-catalog`                                                                                                                                                  | 268 test files, 2089 tests; 28 inventory entries; 42 shared components; 160 classes |

**Verification artifact.** [verification-artifact-44-08.md](verification-artifact-44-08.md): the Guardian rejection evidence and the AC1 to AC6 truth-check at `bc81f6b2`. Its section 4 is the deferral list, closed above.

**Commits.**

- `2e0d49d0` docs(epic-44): plan pack
- `c48cf0e1` docs(epic-44): format plan pack
- `38707c4c` feat(epic-44): per-user studied-row loader for the whitelist (44-01)
- `53774d0f` feat(epic-44): content guardian rule set and sanitize (44-02)
- `c85e8015` feat(epic-44): generate/content route with guardian and quota (44-03)
- `967634b7` fix(epic-44): derive quota resetAt as next UTC midnight (44-03 fix). Also touched the shared exception filter `apps/backend/src/nest/exception.filter.ts` (additive `resetAt` pass-through); flagged for owner review
- `dea75f8a` feat(epic-44): daily plan with rule scheduler and cached summary (44-04)
- `b82255c1` feat(epic-44): rule-scheduled nudge with quiet hours and A/B (44-05)
- `81e974fc` feat(epic-44): c17 judge spot-check sample with system cap (44-06)
- `c1fc07e4` feat(epic-44): frontend content plan strip and made-for-you page (44-07)
- `bc81f6b2` docs(epic-44): verification artifact (44-08)
- `3731081b` docs(epic-44): close record (adds this record and flips the status)
- `86a14b36` fix(epic-44): negative-cache failed summary, correct cold-start doc
- `f1ea7c3f` test(epic-44): exception filter keeps bodies without resetAt. Closes carry-forward 7a (decision 7 above)
- `1085ea1d` test(epic-44): cover made-for-you service generate and refusal. Closes carry-forward item 12
- Correction commit `docs(epic-44): apply approved decisions and correct close record`: the binding-text edits, the README decisions and close record, the status vocabulary rule, and the verification artifact corrections

**Acceptance criteria at close.** AC1 and AC2 met (ticked). AC3 met as reworded: the guest bucket is not v1 (BM L1) (ticked). AC4 met as reworded: the nudge settings control moved to Epic 46, story 46-2 (ticked). AC5 met as code, not live until Epic 46 story 46-1 (ticked). AC6 met, cap decided 2026-12-21 at 50 judge calls per UTC day (ticked).

**Owner decisions (approved 2026-12-21).** The owner approved all recommended decisions. The numbers 6 to 10 are the approved-decision list for this close; the bracketed open-item numbers are the earlier list they resolve.

Approved:

6. Additive `AIFeature` values `daily_plan_summary` and `c17_judge` (`packages/shared-types/src/index.ts:581-582`) accepted. [open item 7] The Epic 34 contract sign-off is a separate record and is not claimed here.
7. Shared exception filter `resetAt` pass-through accepted (commit `967634b7`). The regression test `f1ea7c3f` closes carry-forward 7a. [open item 8]
8. First-failure cost accepted: a failed daily-plan summary is negative-cached per (user, UTC day) by the marker `contentPlan:<userId>:<utcDay>:failed` (`apps/backend/src/modules/assistant/services/DailyPlanService.ts:73`), written with the success TTL. The first failure per UTC day costs one gateway call; later requests that day do not. [open item 9]
9. `resetAt` is the next UTC midnight (commit `967634b7`).
10. Nudge defaults confirmed: opt-in off, quiet hours 21:00 to 08:00 learner-local, one rule (D3 to D5).
11. D3 to D8 taken; the binding text carries AC5, AC6, the D2 superseded note and the dated closure note (D9).

Not v1, with closures (open items 2 to 4):

- Item 2, guest whitelist store: not v1. Closure: the owner decides when a guest-keyed study store (a schema change) is owned. Closes the guest bucket of AC3.
- Item 3, nudge opt-in store and learner timezone field: Epic 46 (46-1), re-homed 2026-12-22. Closes AC5 live.
- Item 4, nudge settings control: Epic 46 (46-2), re-homed 2026-12-22. Closes AC4.

Still open:

- C17 judge agreement comparator (open item 6): the current figure is the judge's acceptance rate, not agreement with an independent comparator.
- Epic 34 sign-off for the additive `AIFeature` values (open item 7).
- Gate re-run at HEAD: done 2026-12-22 at `59823a60` (see Verification).
- Gate 12 findings carried to Epic 46: the `StudyQueueRepository` deep import, the Guardian text and `targetCount` enforcement, and the quota check/charge race (see Verification).

Named follow-ups (2026-12-21):

- `useOnlineStatus` cross-feature import: `content-plan` and `made-for-you` import the hook from `features/audio-first`. Named follow-up; the owner picks a shared location. No receiving epic is named.
- Grammar constraint source (AC1): named follow-up. The decider is the grammar owner, who the docs do not name; the owner names them.
- Start-lesson focus-only (Made-for-You): Epic 46 (46-3), re-homed 2026-12-22 (see Deferrals).
- Knowledge-base extraction (epic-close step 4): step 4 asks for the practice to be extracted to `docs/knowledge-base/`. The exit gate does not list extraction (it lists Tier 2, mandatory-field TBD, the verification and surface tables, and the AC boxes), so step 4 is not a hard gate. Recorded as a named follow-up: the Guardian and daily-plan cache practice is extracted in a later docs pass; receiver: the docs owner. No article was written in this close.

## Design note (UI epics only)

Archetypes: `ContentPlanStrip` on the dashboard is an overview-archetype card; the Made-for-You surface is a `detail` archetype with one primary CTA (A33, `docs/guides/design/page-archetypes.md`). Components resolve to `@coji831/spine-react` exports checked against the spine registry (`/c/CodeProjects/Personal/spine/registry/components.json`) and existing frontend usage. `@coji831/spine-react` is not installed in the local `node_modules`, so the spine repo is the verification source for variant names. No spine gap is known for this epic.

**ContentPlanStrip** (dashboard; distinct from Epic 35's `DailyPlanStrip`):

- Box variant `card`, Chip variant `outline` for plan items, Button variant `secondary` (not primary: Epic 35's Start is the amber fill), Alert tone `warn` for error with a retry action (not a silent hide), Spinner with text for loading, Empty for the cold start with a TextLink.
- States: populated, loading, empty, error, offline, hidden (a guest renders nothing).
- Summary failure shows the card without the summary line and without an Alert.

**Made-for-You detail page** (`/learn/made-for-you`; add `learn_made_for_you` to `paths.ts`; page-inventory entry, archetype detail, mode focus; no page story):

- `PageShell` (detail measure) → `PageHeader` (no CTA) → `PageStack` → `PageGrid` with one Card task card.
- Exactly ONE primary Button at the bottom: "Build my lesson" by default; "Start lesson" when populated, with a ghost "Build a new one" alongside.
- Lesson rows are Box variant `item` and are not interactive.
- States: default; loading (Button loading and disabled, polite status "Building your lesson. This can take a few seconds.", `aria-busy`, focus moves to the status); populated; empty (Empty with a TextLink, no generate CTA); error (Alert tone `error`, "We could not build this lesson", Try again, focus moves to the alert title); guest (Alert tone `info` with the remaining count from the counter, never hardcoded; zero remaining disables the button and gives the reset time from the counter); quota exhausted (disabled, reset time from the counter); offline (disabled, Alert tone `warn`, no request sent); disabled submit (the reason is stated in text).

**Nudge opt-in control** (Settings; scope change, recommended over a dashboard control):

- Box variant `dark` section, Switch "Practice nudges", default off.
- Loading: Switch disabled, Spinner, "Saving...". Error: the toggle reverts and an inline message shows. Offline: disabled with Alert tone `warn`. Guest: hidden.
- Quiet hours shown as text only: "Quiet hours 21:00 to 08:00, your time". Nothing more is designed.

**Edge cases for the design:** guest, empty (cold start is refused before any model call and no quota is charged), error (Guardian rejects → one regeneration, then `content_rejected` inline; no quota charged), loading, offline, plan failure (strip error, not a dashboard block), summary failure (tasks without summary). A nudge missing a timezone or quiet hours is suppressed.

**Accessibility:** focus-visible on every control; errors are text, not colour alone; retry is keyboard reachable; AA contrast; reflow at 320 px with no horizontal scroll.

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md) | Binding epic: [epic-44](../../planning/epics/epic-44.md)
