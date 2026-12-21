---
purpose: "Epic 44 pack — Guardian Content + Agent Contract, M1 only: deterministic Content-Guardian, Made-for-You lesson builder, rule-scheduled daily plan with cached summary, one opt-in nudge, C17 judge sample. M2 agent contract and machine tokens deferred (A33)."
status: planned
last-verified: 2026-12-21
type: planning
---

# Epic 44: Guardian Content + Agent Contract (M1)

**Status:** planned

Binding text: [`docs/planning/epics/epic-44.md`](../../planning/epics/epic-44.md) (wins on conflict; left unchanged by this plan, see Decisions D9). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Readiness: `npm run epic:ready -- 44` reports READY (dependencies 27, 32, 34, 35, 42, 43 all completed, 2026-12-21).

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

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                           | Basis                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Whitelist = the studied set from `getStudiedSet` (AC3). Keys are `${itemType}:${itemId}`, built from rows with `studyCount > 0`. Imported from `@mandarin/shared-constants`, never redeclared.                                                                                                                                                                                                                     | `packages/shared-constants/src/mastery.js:57` (verified 2026-12-21)                                                                                                                      |
| D2  | PhaseScope ranks and limits Made-for-You candidates only and never locks or declines. This supersedes the "whitelist ⊆ unlocked" wording in the BR pre-answers of the binding text.                                                                                                                                                                                                                                | `docs/planning/epics/epic-42.md:21` (the "never a lock" text; line 19 is the Epic 42 AC index); `apps/backend/src/modules/retrieval/services/DeterministicRetriever.ts:15,45` (verified) |
| D3  | Nudge opt-in default OFF until the learner enables it.                                                                                                                                                                                                                                                                                                                                                             | Owner-only default; recommendation taken (owner direction 2026-12-21)                                                                                                                    |
| D4  | Quiet hours 21:00–08:00 learner-local; nothing is sent outside the window.                                                                                                                                                                                                                                                                                                                                         | Owner-only default; recommendation taken                                                                                                                                                 |
| D5  | One nudge rule (`nudge.review_due.v1`) with one AC; A/B through the Epic 32 `experimentId`/`variant` payload and the Epic 34 flag store. No ML bandit.                                                                                                                                                                                                                                                             | Owner-only default; recommendation taken                                                                                                                                                 |
| D6  | C17 judge runs on a 10 % sample of E.4 generations, charged to the system spend cap (not the learner quota); each judged item writes a structured log record.                                                                                                                                                                                                                                                      | Owner-only default; recommendation taken. Feature inventory: `docs/business/research/feature-inventory.md:105`                                                                           |
| D7  | No idempotency key in v1. `AIQuotaConsumeRequest.idempotencyKey` exists as an optional field (`packages/shared-types/src/index.ts:617`) and Epic 44 does not send it; a repeat POST re-spends the counter.                                                                                                                                                                                                         | Owner-only default; recommendation taken. Contract verified                                                                                                                              |
| D8  | Daily-plan summary cached per (user, UTC day) through `CacheService`. Guests get a rule-only plan with no LLM summary.                                                                                                                                                                                                                                                                                             | Owner-only default; recommendation taken. `apps/backend/src/shared/infrastructure/cache/CacheService.ts` exists                                                                          |
| D9  | Binding text not edited in this run. AC5 (nudge), AC6 (C17) and the D2 wording are recorded here as the recommendation taken. The binding epic file changes only with owner acknowledgement recorded in this section; until then the README is the plan of record for AC5 and AC6. The Closure-notes dated line is recorded here for the same reason. The epic-status flip is the only binding edit a close makes. | Epic rule: a binding-text change needs owner acknowledgement first. Owner ack for AC5, AC6 and D2 still outstanding                                                                      |
| D10 | Made-for-You builder and the daily-plan summary use the production `AI_GATEWAY` (`AIGateway` with `GeminiProvider`, `apps/backend/src/modules/ai/nest/ai.module.ts:75-88`), not `AssistantModelAdapter`. `FakeAssistantModelAdapter` is wired only into the assistant turn path (`apps/backend/src/modules/assistant/nest/assistant.module.ts:64`).                                                                | Verified 2026-12-21. This is the riskiest assumption in the plan, and it is checked, not assumed (see Risks)                                                                             |
| D11 | The dashboard strip is named `ContentPlanStrip`. Epic 35 already owns `DailyPlanStrip`, `useDailyPlan` and `dailyPlan` names in `apps/frontend/src/features/dashboard/`.                                                                                                                                                                                                                                           | Verified name collision, 2026-12-21                                                                                                                                                      |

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

| #     | Story                                                                          | Status  | Commit |
| ----- | ------------------------------------------------------------------------------ | ------- | ------ |
| 44-01 | Per-user studied-row loader feeding `getStudiedSet` (BE)                       | planned | —      |
| 44-02 | Guardian rule set, validator, sanitize (BE; needs 01)                          | planned | —      |
| 44-03 | `generate/content` route + Made-for-You builder (BE; needs 02)                 | planned | —      |
| 44-04 | Daily plan: rule scheduler, UTC-day cache, summary (BE; needs 02)              | planned | —      |
| 44-05 | Nudge rule: opt-in, quiet hours, A/B via 32/34 (BE; needs 04)                  | planned | —      |
| 44-06 | C17 judge sample (BE; needs 03)                                                | planned | —      |
| 44-07 | Frontend: ContentPlanStrip, Made-for-You, nudge control (FE; needs 03, 04, 05) | planned | —      |
| 44-08 | Verification artifact and AC1–AC6 truth-check (docs; needs 01–07)              | planned | —      |

## Acceptance criteria

AC1–AC4 are the binding text (`docs/planning/epics/epic-44.md`). AC5 and AC6 are added by this plan and are not yet in the binding text (Decisions D9). Each box is ticked at close only if delivered and verified.

- [ ] 1. BE: the Guardian rejects out-of-whitelist vocab and a non-existent `content_id` (integration test); generated content is sanitized (`sanitized: true` set only by the Guardian). Verify: 44-02 and 44-03 integration tests.
- [ ] 2. BE: daily plan = rule scheduler + thin LLM summary (no autonomous agent); cached per (user, UTC day); the per-user daily budget is enforced through `IAIQuota` with no Epic 44-local cap. Verify: 44-04 tests, including a cache-hit test and a summary-failure test.
- [ ] 3. BE: the Made-for-You builder generates Guardian-validated content under `IAIQuota` (guest = the `made_for_you` 1/day bucket; users within the per-user daily budget); the whitelist is `getStudiedSet`, imported not redeclared. Verify: 44-03 tests; grep shows no redeclared `getStudiedSet`.
- [ ] 4. FE: `ContentPlanStrip` and the Made-for-You surface render all states listed in the design note; Storybook-first, no page story. Verify: 44-07 stories and component tests.
- [ ] 5. BE (added by this plan, D9): one nudge, in-app, rule-scheduled and evaluated at request time, with no background job and no push; opt-in default OFF; nothing sent 21:00–08:00 learner-local; A/B payload through 32/34; suppressed when timezone or quiet hours are missing. Verify: 44-05 unit tests with a fixed clock.
- [ ] 6. BE (added by this plan, D9): C17 judge on a 10 % sample of E.4 generations, charged to the system spend cap and not the learner quota, with one structured log record per judged item. Verify: 44-06 integration test on the sample rate and the log shape.

## Deferrals

- Nudge settings control (44-07 AC3, Settings Switch "Practice nudges", default off): deferred, explicit. Reason: the opt-in store does not exist (44-05 fails closed), so a Settings control would save to nothing. Closed by the owner's opt-in store decision. Recorded in `story-44-07-frontend-plan-and-made-for-you.md`.
- M2 agent contract (`GET /v1/review/due`, `GET /v1/progress`, `GET /v1/recommendations/weak`) and machine-token infrastructure (G6) → not v1 (A33; returns only when the owner re-sequences it).
- Autonomous / LangGraph agent → satellite `agents-pinyinpal`.
- RAG embeddings → satellite.
- ML-bandit nudges → not v1.
- Learner timezone storage → not v1: nudges stay suppressed for a learner with no timezone (Risks; 44-05 decides whether a schema change is needed).
- Real model for the assistant turn adapter (`FakeAssistantModelAdapter`) → not in this epic; the Made-for-You path uses `AI_GATEWAY` (D10).

## Verification (at close)

Not yet run. The close record is written at `epic-close`.

| Gate   | Command                                                              | Result             |
| ------ | -------------------------------------------------------------------- | ------------------ |
| Tier 2 | `quality-gates` 6–20, plus 11–12 (frontend and backend audits)       | not run (at close) |
| Tier 2 | `npm run check:commit-message` (gate 21, on the close commit)        | not run (at close) |
| Close  | Verification artifact `verification-artifact-44-08.md` (story 44-08) | not run (at close) |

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
