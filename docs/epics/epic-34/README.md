---
purpose: "Epic 34 pack — AI Gateway, Observability & Cost Governance: goal, scope, seam contracts, story table with the 50% pause point, acceptance criteria, decisions, deferrals, edge cases, verification-at-close placeholder"
status: completed
last-verified: 2026-12-18
type: planning
---

# Epic 34: AI Gateway, Observability & Cost Governance

**Status:** completed — closed 2026-12-18 on 34-1–34-12 (evidence:
[verification-artifact-34-12.md](verification-artifact-34-12.md)); the 50 % pause point sat after
story 34-6 (story index 6 of 12)

**Binding text:** [`docs/planning/epics/epic-34.md`](../../planning/epics/epic-34.md) (wins on conflict;
its BR pre-answers and the owner-only defaults — the positional 5/3/1/1 mapping and the 80 % / 2×
alert thresholds — are adopted below). Consumers: epics 42, 43, 44, 46 (via `IAIQuota`, `IAIGateway`,
`AICallLog`); release gate: epic 48. Depends on 32 (outcome linkage and taxonomy) and 33 (closed
2026-12-18; its structured logs land before 34 closes). **UI: none** — backend spine; no design note.

**Premise corrections (re-measured 2026-12-18; adopted over the binding text):**

- **Zod is already a backend dependency** — `zod ^3.25.76` in `apps/backend/package.json` (the BR
  pre-answer saying otherwise is stale); no `package.json` change in any story.
  `packages/shared-types` stays dependency-free.
- **`ERROR_MESSAGES` is at `packages/shared-constants/src/index.js:160`** (not `:154`) and carries no
  quota code today.
- **The TTS guest-stance line is `docs/business/business-model.md:167`** (not `:164`); no code impact.
- **OI-8 promotion pre-screen → no promotion (D13):** M2 is not promoted to its own epic — the epic's
  goal and AC3–AC6 _are_ M2, the 34 → 31 edge was removed 2026-12-17 (Epic 31 owns its ASR guest
  attempt budget, `toneGateAttemptBudget`), and M2's counters sit on M1's `AICallLog` write path. One
  epic, 12 stories; the 50 % pause point after 34-6 is the owner gate.

**Measured tree state at planning (2026-12-18):** 20 backend modules under
`apps/backend/src/modules/`; 18 frontend features under `apps/frontend/src/features/`;
`apps/backend/src/prompts/` does not exist (34 creates it); `ROUTE_PATTERNS` has no `aiCost` key yet;
`GeminiClient.generateText` returns a string with no `usageMetadata`; `GeminiService.generateText`
swallows provider errors into `DEFAULT_FALLBACK`; `ReadersService` still holds
`MAX_DAILY_GENERATIONS = 5` beside `MAX_USER_PASSAGES = 5` (a storage cap, kept).

## Goal

Land the single AI seam — `IAIGateway` over an extended `GeminiClient` (task routing, provider
fallback, Zod-validated structured output, `usageMetadata` parsing) + `AICallLog` + prompt/Zod
discipline under `apps/backend/src/prompts/` — and the P11-AMEND/L5 demo-quota cost governance that
makes guest-facing AI safe: the `IAIQuota` contract, one cross-feature per-user daily counter at the
`AICallLog` write path, guest demo quotas, a $10/day guest-spend circuit breaker, cost-per-feature
metrics with AI-cost alerts, and OI-4 two-tier `AICallLog` retention. In-repo is the deliverable (no
satellite); consumers 42/43/44/46 inject one contract and keep no epic-local cap.

## Scope

**In:**

- **P0 Contracts (34-1):** `AI_FEATURES` / `AIFeature`, `AI_QUOTA_DEFAULTS`, `AIQuotaConsumeRequest`,
  `AIQuotaDecision`, `QuotaDecisionReason`, `AIQuotaState`, `IAIQuota` in `packages/shared-types`
  (dependency-free, `as const`); `ERROR_MESSAGES.QUOTA_EXHAUSTED` and `ERROR_MESSAGES.AI_CACHE_ONLY` in
  `packages/shared-constants`; `ROUTE_PATTERNS.aiCost = "/v1/ai/cost"`.
- **P1 Stores & log (34-2, 34-3):** server-side flag store (`model AiFeatureFlag` + migration +
  `FeatureFlagStore` + `ai.*` defaults); `model AICallLog` on monthly range partitions + additive
  migration + `AICallLogRepository` + `AICallLogWriter` (the single write path) + `QuotaCounterStore`
  (Redis Lua + in-memory fallback).
- **P2 Gateway (34-4):** `GeminiClient.generateContent` with `usageMetadata` parsing (P7) and
  `GeminiProvider`; `IAIGateway` implementing task-based routing, ordered provider fallback, Zod
  validation and exactly one `AICallLog` row per call; prompt registry `apps/backend/src/prompts/`
  with three `v1` prompt definitions (mnemonic story, quiz feedback, passage generation);
  `GEMINI_QUALITY_MODEL` config.
- **P3 Quota & seam wiring (34-5, 34-6):** `QuotaService` implementing `IAIQuota` (guest demo meters,
  registered-user token budget read, `Idempotency-Key` memo, breaker read, `resolveAIGuestKey`,
  `toQuotaHttpException`); the three existing AI seams (mnemonics, quiz feedback, passage generation)
  rewired through gateway + prompts + quota; `ReadersService`'s `MAX_DAILY_GENERATIONS` daily cap
  removed; two-feature shared-counter integration test.
- **P4 TTS + breaker (34-7, 34-8):** guest TTS generated-audio quota (2/day) and `tts` `AICallLog`
  rows on the cache-miss synthesis branch only; `AiBreakerService` — `guestspend:<date>` ≥ $10/day
  flips `ai.breaker.guestCacheOnlyUntil` to end of the UTC day; `breaker_cache_only` → 429
  `AI_CACHE_ONLY` for guest generation; passive reset at UTC midnight.
- **P5 Eval + cost surface (34-9, 34-10):** outcome linkage (`recordOutcome`) + committed golden-set
  fixtures + `RagMetricsService` (RAG-1 hit-rate / redirect-share); cost-per-feature aggregation
  (`AICostService`), AI-cost alerts (`AICostAlertService`), `GET /api/v1/ai/cost` behind a new
  `MetricsTokenGuard` (`METRICS_TOKEN` semantics: unset → 404, wrong → 401 `METRICS_UNAUTHORIZED`) +
  OpenAPI path.
- **P6 Retention (34-11):** `AICallRetentionService` — partition ensure on bootstrap, daily guarded
  timer, 6-month payload scrub (`promptText`/`responseText` → `NULL`, `payloadScrubbed = true`),
  24-month partition `DROP`, `ai.retention.enabled` kill switch, scratch-DB drop evidence.
- **P7 Close (34-12):** verification artifact (`verification-artifact-34-12.md`), Tier 1 + Tier 2
  gates, AC ticks.

**Out (and receivers):**

- AI generation features that consume `IAIGateway` / `IAIQuota` — Explain + retrieval, conversation
  SSE, Made-for-You + Guardian, exam-prep LLM summary, daily-plan summary -> epics 42, 43, 44, 46.
- Live outcome rows (real conversation / explain outcomes) -> epics 42, 43 (34 builds and tests on
  committed golden-set fixtures).
- RAG embeddings / vector index -> satellite `rag-mandarin-search`.
- ASR vendor billing rows and the ASR guest attempt budget -> epic 31 (own `toneGateAttemptBudget` +
  DB counter; vendor scorer gated on Q11); 34's writer accepts zero-token `asr` rows only, and no
  code emits `asr` in 34.
- Conversation guest-quota call site -> epic 43 (34 ships the meters + `IAIQuota` semantics).
- Admin console / flag-editing UI (S-12B) -> epic 48 (flag mutation is DB/script only in v1; no HTTP
  route mutates flags).
- Fine-tune corpus harvest -> dropped with A35; returns at V10 costing.
- Full OTel GenAI-semconv export / third-party exporter -> not v1 (in-repo structured logs +
  `AICallLog` + `/v1/ai/cost`).
- Prometheus text exposition / metrics persistence for AI cost -> not v1 (JSON snapshot).
- Two-table payload split (`AICallLogPayload`) -> not v1 (single table + scrub, D3).
- Second vendor provider adapter / non-Gemini provider -> not v1 (the provider chain is a list; one
  `kind` today).
- `responseSchema` JSON-Schema sent to Gemini -> not v1 (`responseMimeType: "application/json"` +
  Zod validation; no `zod-to-json-schema` dependency).
- Per-IP secondary quota ring beyond the existing express-rate-limiters -> not v1.
- Multi-instance-accurate quota when Redis is unavailable (in-memory fallback is per-instance) ->
  not v1 (documented limitation).
- Frontend: none (`UI: none`); quota-exhausted CTAs land with epics 31/43.

## Seam contracts

**`packages/shared-types/src/index.ts` (34-1, dependency-free)** — the one quota contract every AI
feature consumes:

```ts
export const AI_FEATURES = [
  "mnemonics",
  "quiz_feedback",
  "passage",
  "made_for_you",
  "explain",
  "conversation",
  "exam_prep_summary",
  "tts",
  "asr",
] as const;
export type AIFeature = (typeof AI_FEATURES)[number];

export const AI_QUOTA_DEFAULTS = {
  guestAiGenerationBucketPerDay: 5,
  guestFeaturePerDay: { mnemonics: 5, quiz_feedback: 3, passage: 1, made_for_you: 1, explain: 5 },
  guestConversationSessionsPerDay: 1,
  guestConversationTurnsPerDay: 5,
  guestTtsGeneratedPerDay: 2,
  userDailyInputTokens: 100_000,
  userDailyOutputTokens: 50_000,
  guestDailyBreakerUsd: 10,
  guestSpendAlertPct: 80,
  featureSpendSpikeMultiplier: 2,
} as const;

export type QuotaDecisionReason =
  | "ok"
  | "guest_quota_exhausted"
  | "user_budget_exhausted"
  | "tts_quota_exhausted"
  | "conversation_quota_exhausted"
  | "breaker_cache_only";

export interface AIQuotaConsumeRequest {
  feature: AIFeature;
  userId?: string | null; // registered user id
  guestKey?: string | null; // server-derived hash — never a raw device id
  idempotencyKey?: string | null; // caller's Idempotency-Key → charge once on retry
  sessionId?: string | null; // conversation: the session this turn belongs to
  units?: number; // default 1 (turns for conversation)
}
export interface AIQuotaDecision {
  allowed: boolean;
  reason: QuotaDecisionReason;
  feature: AIFeature;
  limit: number | null;
  remaining: number | null;
  resetAt: string; // ISO instant of the next UTC-midnight rollover
  retryAfterSeconds?: number;
  replayed?: boolean;
}
export interface AIQuotaState {
  feature: AIFeature;
  used: { calls: number | null; inputTokens: number | null; outputTokens: number | null };
  limits: { calls: number | null; inputTokens: number | null; outputTokens: number | null };
  breaker: { active: boolean; until: string | null };
}
export interface IAIQuota {
  consume(request: AIQuotaConsumeRequest): Promise<AIQuotaDecision>;
  state(
    query: Pick<AIQuotaConsumeRequest, "feature" | "userId" | "guestKey">,
  ): Promise<AIQuotaState>;
}
```

**`packages/shared-constants/src/index.js` + `index.d.ts` (34-1):**

| Export                           | Value                                       | Note                                            |
| -------------------------------- | ------------------------------------------- | ----------------------------------------------- |
| `ROUTE_PATTERNS.aiCost`          | `"/v1/ai/cost"`                             | 34 owns; bearer-guarded, not consumed by the FE |
| `ERROR_MESSAGES.QUOTA_EXHAUSTED` | `"Daily AI quota reached"`                  | 34 owns; 42/43/44/46 consume                    |
| `ERROR_MESSAGES.AI_CACHE_ONLY`   | `"Guest AI generation is paused for today"` | companion code for the breaker flag             |

**Gateway (`apps/backend/src/modules/ai/gateway/`, 34-4):**

```ts
export type AITask =
  | "mnemonic_story"
  | "quiz_feedback"
  | "passage_generation"
  | "explain"
  | "made_for_you"
  | "conversation_turn"
  | "exam_prep_summary"
  | "daily_plan_summary"
  | "tts"; // added in 34-7 (TTS synthesis rows)

export interface AICallContext {
  surface: AIFeature;
  userId?: string | null;
  guestKey?: string | null;
  idempotencyKey?: string | null;
  requestId?: string | null;
}
export interface AIGenerateRequest<T> {
  task: AITask;
  prompt: ResolvedPrompt<T>; // from apps/backend/src/prompts
  context: AICallContext;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}
export interface AIGenerateResult<T> {
  ok: boolean;
  data: T | null;
  fallbackText: string | null;
  fallback: boolean;
  provider: string;
  model: string | null;
  usage: { inputTokens: number; outputTokens: number };
  latencyMs: number;
  schemaValid: boolean;
  attempts: number;
  errorCode?: "provider_error" | "timeout" | "schema_invalid" | "all_providers_failed";
  log: { id: string; createdAt: string };
}
export interface IAIGateway {
  generate<T>(request: AIGenerateRequest<T>): Promise<AIGenerateResult<T>>;
}
export const AI_GATEWAY = "AI_GATEWAY";
export const AI_QUOTA = "AI_QUOTA"; // QuotaService implements IAIQuota
```

`ResolvedPrompt<T>` (`apps/backend/src/prompts/index.ts`): `{ id, version, task, text: string, schema: ZodType<T>, schemaName, fallbackText?, defaults: { maxTokens?, temperature?, timeoutMs? } }`.
Prompt layout is `prompts/<surface>/vN.ts` + `prompts/index.ts` registry with `definePrompt(...)`; a
prompt text or schema change is a new `vN+1.ts` file (old files stay). The gateway never throws for
provider failure; it returns `ok:false` with the prompt's deterministic fallback (the current
`DEFAULT_FALLBACK` string for mnemonics / quiz-feedback, `null` for passage generation → controller
keeps its 502 `GENERATION_ERROR`), and writes exactly one `AICallLog` row per call. The gateway does
**not** consume quota — consumers call `IAIQuota.consume` first. `GeminiService` stays for
`GeminiHealthMonitor` only.

**`model AICallLog` (34-3)** — mirrors `ActivityEvent` (no `@id`, no `@@map`; accessor
`prisma.aICallLog`; `PARTITION BY RANGE ("createdAt")`; composite `@@id([id, createdAt])`; indexes
`(surface, createdAt)`, `(userId, createdAt)`, `(guestKey, createdAt)`; no FK):

| Column group           | Columns                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| identity               | `id String @default(uuid())`, `createdAt DateTime @default(now())` (DB default)                                             |
| attribution            | `userId?`, `guestKey?` (hash), `surface` (`AIFeature`), `task` (`AITask`), `requestId?`                                     |
| provider               | `provider` (`"gemini"` \| `"google_tts"` \| `"deterministic"`), `model?`, `promptId`, `promptVersion`, `attempts`           |
| usage / cost           | `inputTokens`, `outputTokens`, `latencyMs`, `schemaValid`, `fallback`, `ok`, `errorCode?`, `costMicros` (integer micro-USD) |
| payload tier (6-mo)    | `promptText?`, `responseText?`, `payloadScrubbed Boolean @default(false)`                                                   |
| outcome linkage (34-9) | `outcome?`, `outcomeAt?`, `retrievalHit?`, `lowConfidence?`, `redirect?`, `goldenSetId?`                                    |

No raw audio column (F-02). The writer builds every row through a strict Zod schema; aggregate
columns hold no free text; `promptText`/`responseText` are the only text columns and are nulled by
retention. Write path (`AICallLogWriter.record`) = insert row + `HINCRBY aicall:<userId>:<date>`
(registered) + `INCRBY guestspend:<date>` (guest) + breaker check; awaited by the gateway, catches and
logs its own failures (never fails the AI response). `recordOutcome(handle, patch)` updates only the
outcome columns by `(id, createdAt)`.

**Counter store + quota keys (34-3 / 34-5)** — `QuotaCounterStore` on the raw ioredis client (Lua
check-and-increment for guest quotas; `RedisLockManager` is the Lua precedent), with an
`InMemoryQuotaCounterStore` fallback when `RedisClient.getClient()` is `null` (per-instance; warn
once). All keys roll at UTC midnight (`EXPIREAT` = next UTC midnight + 1 h):

| Key                                     | Shape                                                                                                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `guestquota:<YYYY-MM-DD>:<guestKey>`    | hash: `ai.total`, `ai.mnemonics`, `ai.quiz_feedback`, `ai.passage`, `ai.made_for_you`, `ai.explain`, `conv.sessions`, `conv.turns`, `conv.sessionId`, `tts.calls` |
| `aicall:<userId>:<YYYY-MM-DD>`          | hash: `inputTokens`, `outputTokens`, `calls`                                                                                                                      |
| `guestspend:<YYYY-MM-DD>`               | string integer micro-USD                                                                                                                                          |
| `quota:charge:<owner>:<idempotencyKey>` | string JSON decision, TTL 24 h (`owner` = `user:<id>` \| `guest:<hash>`)                                                                                          |
| `guestbreaker:<YYYY-MM-DD>`             | mirror of the breaker flag, TTL to day end                                                                                                                        |

Guest identity: `guestKey = sha256(deviceUserId + "|" + ip + "|" + fingerprint).slice(0, 16)` derived
server-side by `resolveAIGuestKey(req)` from `X-Device-Id`, `X-Client-Fingerprint` (added to
`CORS_ALLOWED_HEADERS` in `apps/backend/src/nest/cors-options.ts`) and `req.ip`; missing parts use
`"na"`. No cookie is set by 34. Quota denial is thrown by the consumer via `toQuotaHttpException` →
`429 { code, message, reason, requestId }` with `code` = `QUOTA_EXHAUSTED` or `AI_CACHE_ONLY`.

**Flag store + keys (34-2)** — `FeatureFlagStore.get<T>(key)` → DB → 30 s in-memory cache → built-in
default (`ai-flag-defaults.ts`); `set(key, value)`; `snapshot()`. Per-key Zod validation; missing row
→ default (the table may start empty); invalid DB value → log + default. No HTTP route mutates flags
in v1.

| Key                                     | Default                                                                                                                                                 | Used by                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `ai.quota.guestAiBucketPerDay`          | `5`                                                                                                                                                     | `QuotaService`                                     |
| `ai.quota.guestFeaturePerDay`           | `{ mnemonics: 5, quiz_feedback: 3, passage: 1, made_for_you: 1, explain: 5 }`                                                                           | `QuotaService`                                     |
| `ai.quota.guestConversation`            | `{ sessionsPerDay: 1, turnsPerSession: 5 }`                                                                                                             | `QuotaService`                                     |
| `ai.quota.guestTtsPerDay`               | `2`                                                                                                                                                     | `QuotaService`                                     |
| `ai.quota.userDailyTokens`              | `{ input: 100000, output: 50000 }`                                                                                                                      | `QuotaService`                                     |
| `ai.cost.guestDailyBreakerUsd`          | `10`                                                                                                                                                    | writer (trip), cost service                        |
| `ai.breaker.guestCacheOnlyUntil`        | `null`                                                                                                                                                  | breaker (set), `QuotaService` (read), cost service |
| `ai.alerts.enabled`                     | `true`                                                                                                                                                  | `AICostAlertService`                               |
| `ai.alerts.guestSpendAlertPct`          | `80`                                                                                                                                                    | `AICostAlertService`                               |
| `ai.alerts.featureSpendSpikeMultiplier` | `2`                                                                                                                                                     | `AICostAlertService`                               |
| `ai.routing.taskProviders`              | D2 table (quality tasks → pro then flash-lite; workhorse tasks → flash-lite then pro)                                                                   | gateway                                            |
| `ai.routing.providers`                  | `gemini-3.1-flash-lite` → `config.gemini.model`; `gemini-3.1-pro` → `config.gemini.qualityModel`                                                        | gateway                                            |
| `ai.cost.rates`                         | flash-lite `0.10`/`0.40` per 1M; pro `1.25`/`10.00` per 1M; tts `0.016` per 1k chars; asr `0.0167` per minute (planning defaults — recalibrate post-34) | writer, cost service                               |
| `ai.retention.fullPayloadMonths`        | `6`                                                                                                                                                     | retention                                          |
| `ai.retention.aggregateMonths`          | `24`                                                                                                                                                    | retention                                          |
| `ai.retention.enabled`                  | `true` (kill switch)                                                                                                                                    | retention                                          |

**Cost surface (34-10)** — `GET /api/v1/ai/cost?days=30` (default 30, clamp 1–180) → `200 AICostSnapshot { generatedAt, today: { guestSpendUsd, breakerCapUsd, breakerTrip, cacheOnlyUntil }, window: { days, from, to }, bySurface: AICostBySurface[], totals, alerts: AICostAlert[], outcomes: { sample, schemaValidRate, retrievalHitRate, redirectShare } }`. Auth: `MetricsTokenGuard` with the
same semantics as `/v1/metrics` — `METRICS_TOKEN` unset → 404, wrong bearer → 401
`{"code":"METRICS_UNAUTHORIZED"}`. Cost is computed at write time:
`costMicros = round(inputTokens × inputPer1MUsd + outputTokens × outputPer1MUsd)`; TTS
`costMicros = round(chars / 1000 × per1kCharsUsd × 1e6)`. Alerts: `ai_guest_spend_alert` (today's
`guestspend` ≥ 80 % of the breaker) and `ai_feature_spend_spike` (a surface's last-24 h cost ≥ 2× its
trailing 7-day daily mean), transition-only `logger.event("warn"|"error", "alert", "alert firing", { alert, severity, state, valueUsd, thresholdUsd, surface? })` — **not** wired into 33's
`AlertService`; 33's `metrics-nest.controller.ts` is not modified.

**Migrations (hand-written ADDITIVE SQL; `prisma migrate dev` is unusable in this repo; never run
`prisma migrate reset`):**

| Story | Migration dir                        | Shape                                                                                                                                                                                                        |
| ----- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 34-2  | `20261218000000_add_ai_feature_flag` | `CREATE TABLE "AiFeatureFlag"` (`key` PK, `value` Json, `updatedAt`, `createdAt`), reversible comment                                                                                                        |
| 34-3  | `20261218010000_add_ai_call_log`     | `CREATE TABLE "AICallLog" … PARTITION BY RANGE ("createdAt")`, PK `("id","createdAt")`, monthly children `AICallLog_2026_12` / `AICallLog_2027_01`, three indexes, commented reversal, static assertion test |

**Env vars (`.env.example` + `apps/backend/src/shared/config/index.ts`, 34-4 / 34-10 / 34-11):**

| Name                            | Default                 | Notes                                                              |
| ------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| `GEMINI_QUALITY_MODEL`          | `models/gemini-3.1-pro` | `config.gemini.qualityModel`; the provider flag map resolves to it |
| `AI_CALL_RETENTION_INTERVAL_MS` | `86400000`              | clamp ≥ 60000; unref'd daily timer                                 |
| `AI_COST_ALERT_INTERVAL_MS`     | `300000`                | clamp ≥ 60000; unref'd alert timer                                 |

`METRICS_TOKEN` (Epic 33) is reused for the cost route. Everything else tunable lives in the flag
store.

**Module / file ownership:**

| Owner                                                                                                                                                           | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared-types/src/index.ts`                                                                                                                            | `IAIQuota` + quota types, `AI_FEATURES`, `AI_QUOTA_DEFAULTS` (34-1)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `packages/shared-constants/src/index.js` + `index.d.ts`                                                                                                         | `ROUTE_PATTERNS.aiCost`, `ERROR_MESSAGES.QUOTA_EXHAUSTED`, `ERROR_MESSAGES.AI_CACHE_ONLY` (34-1)                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `apps/backend/src/modules/ai/`                                                                                                                                  | new module `AiModule` (`useFactory` providers, registered in `app.module.ts`): `types/`, `schemas/`, `repositories/ai-call-log.repository.ts`, `partition-naming.ts` (module root), `services/` (`feature-flag.store`, `ai-call-log-writer.service`, `quota-counter.store`, `quota.service`, `ai-breaker.service`, `rag-metrics.service`, `ai-cost.service`, `ai-cost-alert.service`, `ai-call-retention.service`), `guest/guest-identity.ts`, `gateway/`, `nest/` (`ai.module.ts`, `ai-quota.http.ts`, `ai-cost-nest.controller.ts`) (34-2 … 34-11) |
| `apps/backend/src/prompts/`                                                                                                                                     | new: `index.ts` registry + `mnemonic-story/v1.ts`, `quiz-feedback/v1.ts`, `passage-generation/v1.ts` (34-4)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `apps/backend/src/shared/infrastructure/external/GeminiClient.ts`                                                                                               | `generateContent` + `usageMetadata` (`generateText` stays a thin wrapper for `healthCheck`) (34-4)                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `apps/backend/src/nest/guards/metrics-token.guard.ts`                                                                                                           | new bearer guard for `/api/v1/ai/cost` (34-10)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `apps/backend/src/modules/mnemonics/**`, `modules/quiz/nest/quiz-nest.controller.ts`, `modules/readers/**`                                                      | the three seams rewired; `MAX_DAILY_GENERATIONS` removed, `MAX_USER_PASSAGES` kept (34-6)                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `apps/backend/src/modules/audio/services/AudioSynthesizer.ts`, `modules/audio/nest/audio-nest.controller.ts`, `modules/readers/services/ReadersAudioService.ts` | TTS `AIUsageContext` threading, quota on the synthesis branch, `tts` rows (34-7)                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `apps/backend/src/shared/docs/openapi.yaml`                                                                                                                     | `GET /api/v1/ai/cost` path + schemas + module-local contract test (34-10)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `apps/backend/src/nest/cors-options.ts`                                                                                                                         | `X-Device-Id`, `X-Client-Fingerprint` in `CORS_ALLOWED_HEADERS` (34-5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `docs/epics/epic-34/verification-artifact-34-12.md`                                                                                                             | close evidence (34-12)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

## Stories

One commit per story; scope token `story-34-M` (`feat(story-34-M): …`, docs-only `docs(story-34-M): …`). The pack lands as one commit (`docs(epic-34): land plan pack for AI gateway and cost governance`).

| #     | Story                                                                                                                                                                                             | Status    | Commit |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ |
| 34-1  | Seam contracts — `IAIQuota` + quota types, `QUOTA_EXHAUSTED`/`AI_CACHE_ONLY`, `ROUTE_PATTERNS.aiCost`                                                                                             | completed | —      |
| 34-2  | Server-side flag store — `AiFeatureFlag` model + migration + `FeatureFlagStore` + `ai.*` defaults                                                                                                 | completed | —      |
| 34-3  | `AICallLog` model + partition migration + repository + writer (single write path) + `QuotaCounterStore`                                                                                           | completed | —      |
| 34-4  | `IAIGateway` — `GeminiClient.generateContent` + `usageMetadata` (P7), `GeminiProvider`, routing/fallback/Zod, prompt registry                                                                     | completed | —      |
| 34-5  | `QuotaService` (`IAIQuota`) — guest demo meters, user budget check, idempotency memo, breaker read, guest identity                                                                                | completed | —      |
| 34-6  | Rewire the three existing seams (mnemonics, quiz feedback, passage generation) + remove the readers local daily cap                                                                               | completed | —      |
| ⏸     | **50 % pause point — story index 6 of 12 (after 34-6)** — demo: every AI call through `IAIGateway`, logged with tokens/cost/fallback, per-user budget enforced, second feature sees first's spend | —         | —      |
| 34-7  | TTS generated-audio quota + logging on cache miss (cache hits free)                                                                                                                               | completed | —      |
| 34-8  | Guest-spend circuit breaker — $10/day → `guest-ai-cache-only` rest of the UTC day                                                                                                                 | completed | —      |
| 34-9  | Outcome linkage + committed golden-set fixtures + RAG-1 hit-rate / redirect-share                                                                                                                 | completed | —      |
| 34-10 | Cost-per-feature metric + AI-cost alerts + `GET /api/v1/ai/cost` (`MetricsTokenGuard`, OpenAPI)                                                                                                   | completed | —      |
| 34-11 | `AICallLog` retention — partition ensure, 6-month payload scrub, 24-month drop, guarded daily timer                                                                                               | completed | —      |
| 34-12 | Verification artifact & close                                                                                                                                                                     | completed | —      |

34-1 … 34-12 are landed (`completed`); the Commit column stays `—` per the Epic 33 close-record style
(the SHAs are derived from git by `npm run epic:close`).

## Acceptance criteria

Evidence for every AC: [verification-artifact-34-12.md](verification-artifact-34-12.md) (measured
2026-12-18 on branch `epic-34-ai-gateway-observability` at the pre-close story HEAD).

- [x] **AC1** BE: all AI generation routes route through `IAIGateway`; a provider-fallback path is
      integration-tested (mock primary fail → fallback). _Verify: 34-4 (gateway routing/fallback with
      fake providers), 34-6 (three seams on the gateway; test asserts they no longer reference
      `GeminiService`)._
- [x] **AC2** BE: every AI call writes an `AICallLog` row (model/latency/tokens/schemaValid/fallback;
      `usageMetadata` parsed — cost computable); no orphan calls. _Verify: 34-3 (writer row shape +
      counters), 34-4 (`usageMetadata` fixture incl. `thoughtsTokenCount` and absent; exactly one
      writer call per `generate`), 34-6, 34-7._
- [x] **AC3** BE: guest demo quotas in the quota table (AI generation 5/3/1/1, conversation 1
      session ≤ 5 turns, TTS 2 generated-audio calls/day) are server-enforced — counters reject
      over-quota (integration test on the counter); the global guest-spend circuit breaker trips on
      its threshold (mock). **ASR row:** Epic 31 owns the ASR guest attempt budget
      (`toneGateAttemptBudget`); `IAIQuota` and the quota table carry no ASR row — the writer accepts
      zero-token `asr` rows and no code emits `asr` in 34. _Verify: 34-5 (every reason code,
      bucket + sub-cap interaction, atomic counter test, idempotency replay), 34-7 (2/day, cache hit
      free), 34-8 (trip at threshold, cache-only rest of day, passive reset)._
- [x] **AC4** BE: the single `IAIQuota` contract (`packages/shared-types`) + one `AICallLog`-backed
      per-user counter enforce the per-user daily generation budget across every AI generation
      feature (Explain in the 5/day bucket, mnemonics, quiz-feedback, passage-gen, Made-for-You) — a
      two-feature integration test proves the second feature sees the first's spend; no epic-local
      cap exists. **Explain / Made-for-You call sites:** epics 42 / 44; 34 ships the contract, the
      meters and the `explain: 5` / `made_for_you: 1` guest caps. _Verify: 34-1 (contract), 34-5,
      34-6 (`two-feature-budget.test.ts`; `MAX_DAILY_GENERATIONS` removed), 34-8._
- [x] **AC5** BE: `AICallLog` carries outcome linkage + the OI-4 two-tier retention (6-month full
      payload → non-PII aggregates → 24-month hard-delete; monthly partitions + drop job) + no-PII
      validation; golden-set fixtures committed. **Live outcome rows:** epics 42/43 arrive later —
      built and tested on the committed fixtures. _Verify: 34-3 (strict writer schema, no-PII
      rejection, partitions + assertion test), 34-9 (`recordOutcome`, fixture-driven hit-rate /
      redirect-share), 34-11 (scrub, guarded drop, timer; scratch-DB evidence in 34-12)._
- [x] **AC6** BE: cost-per-feature metric + AI-cost alert thresholds consume `AICallLog` (moved from
      Epic 33 — S-02, 2026-12-16) and are exposed on 34's own cost surface (`ROUTE_PATTERNS.aiCost`,
      added in 34-1; 33's `/v1/metrics` is not modified). _Verify: 34-10 (`AICostService` per-surface
      totals, `AICostAlertService` transition-only, auth matrix 404/401/200, OpenAPI contract test
      `path key === ROUTE_PATTERNS.aiCost`)._
- [x] **Close:** Tier 1 + Tier 2 (backend type-check, `test:full`, backend-audit), verification
      artifact with quota-table enforcement evidence, circuit-breaker test, the two-feature
      shared-counter test and the retention drop-job evidence; `npm run epic:close -- --check --epic 34` clean. _Verify: 34-12._

## Decisions

- **D1 — `IAIGateway` shape.** `generate<T>(request: AIGenerateRequest<T>)`; never throws for
  provider failure; returns `ok|fallback|schemaValid|usage|provider|model|latencyMs|errorCode|`
  `fallbackText|log`; DI tokens `AI_GATEWAY` / `AI_QUOTA` as string tokens with `useFactory`
  providers (no decorator metadata in the tsx/esbuild dev loop); one `AICallLog` row per call; the
  gateway does not consume quota.
- **D2 — Task routing + provider fallback.** Flag-driven provider chains: quality tasks
  (`passage_generation`, `made_for_you`, `exam_prep_summary`, `explain`) → `["gemini-3.1-pro", "gemini-3.1-flash-lite"]`; workhorse tasks (`mnemonic_story`, `quiz_feedback`, `conversation_turn`,
  `daily_plan_summary`) → `["gemini-3.1-flash-lite", "gemini-3.1-pro"]`. Fallback on provider error,
  timeout, empty candidates or schema-invalid output; chain walked once, no retry loop. All providers
  fail → `ok:false`, `fallback:true`, `fallbackText`. `GeminiService` stays for `GeminiHealthMonitor`
  only.
- **D3 — `AICallLog` shape.** Single monthly-partitioned table mirroring `ActivityEvent`; column
  scrub at 6 months (fork A1 — no separate payload table); no raw audio; strict writer Zod schema;
  `guestKey` is a hash.
- **D4 — `usageMetadata` parsing (P7).** `GeminiClient.generateContent` returns `{ text, finishReason, usage: { inputTokens, outputTokens, totalTokens }, model }`;
  `inputTokens = promptTokenCount ?? 0`; `outputTokens = (candidatesTokenCount ?? 0) + (thoughtsTokenCount ?? 0)`; missing `usageMetadata` → zeros (row still written); accepts
  `responseMimeType`, `maxTokens`, `temperature`, `timeoutMs`; `generateText` stays a thin wrapper for
  `healthCheck`.
- **D5 — Prompt versioning.** `apps/backend/src/prompts/<surface>/vN.ts` + `prompts/index.ts`
  registry; prompt text is never written to the application/structured log — `promptId` +
  `promptVersion` are logged (and on the row), while `promptText`/`responseText` live only in the
  6-month scrubbed payload tier of `AICallLog` (D3, D10); changing prompt text or schema = a new
  `vN+1.ts` + registry pointer; old files stay.
- **D6 — Server-side flag store.** `model AiFeatureFlag` (`key` PK, `value` Json), 30 s in-memory
  cache, DB source of truth, hard-coded defaults, per-key Zod validation, no HTTP mutation route in
  v1.
- **D7 — Quota counter storage + key formats.** `QuotaCounterStore` on the raw ioredis client (fork
  B1) with Lua check-and-increment and an in-memory fallback when Redis is absent; key formats and
  UTC-midnight `EXPIREAT` as in Seam contracts; `CacheService` and `RedisLockManager` are not
  modified; guest identity hash derived server-side.
- **D8 — `IAIQuota` semantics + error codes + HTTP mapping.** Guest: one shared bucket `ai.total`
  (5/day) **and** per-feature sub-caps, both checked in one atomic Lua call; conversation 1 session
  (first `sessionId` recorded) ≤ 5 turns/day; TTS 2/day; `exam_prep_summary` registered-only.
  Registered: `consume` reads `aicall:<userId>:<date>` against 100k in / 50k out (tokens increment at
  the log write path); over-budget → `user_budget_exhausted`. `Idempotency-Key` memoised (`SET NX`) —
  a replay returns `replayed:true` and never charges twice. The three existing AI routes stay
  `RequireAuthGuard`; TTS is the only guest-capable route 34 touches.
- **D9 — Circuit breaker.** `AICallLogWriter` increments `guestspend:<date>` for guest calls and
  compares against `ai.cost.guestDailyBreakerUsd × 1e6` ($10); on crossing sets
  `ai.breaker.guestCacheOnlyUntil` = end of the current UTC day and mirrors `guestbreaker:<date>` in
  Redis; `QuotaService.consume` returns `breaker_cache_only` while active; reset is passive at UTC
  midnight; manual kill switch = flag set to a far-future timestamp; registered users and cache-first
  reads are unaffected.
- **D10 — Retention two-tier + scheduled drop job.** `AICallRetentionService` ensures current + next
  UTC month partitions on `onModuleInit`; daily unref'd timer (`AI_CALL_RETENTION_INTERVAL_MS`,
  clamp ≥ 60000, cleared in `onModuleDestroy`) gated by `ai.retention.enabled`; never the current or
  next month; partition **end** ≤ now − 6 months → idempotent `UPDATE` scrub (`promptText`/
  `responseText` = `NULL`, `payloadScrubbed = true`); partition end ≤ now − 24 months → `DROP TABLE IF EXISTS "AICallLog_YYYY_MM"` after the `^AICallLog_(\d{4})_(\d{2})$` regex check; disabled →
  dry-run log only.
- **D11 — Outcome linkage + golden set + RAG-1.** Additive outcome columns created in the 34-3
  migration; `recordOutcome({ id, createdAt }, patch)`; golden-set fixtures at
  `apps/backend/src/modules/ai/__tests__/fixtures/golden-set-outcomes.json`; `RagMetricsService`
  `compute(windowDays)` → `{ retrievalHitRate, redirectShare, sample, schemaValidRate }` (null when
  no sample); live emitters are 42/43.
- **D12 — Cost-per-feature + AI-cost alerts + cost route.** Cost at write time from `ai.cost.rates`;
  `AICostService.snapshot({ days })` with all queries `createdAt`-bounded; two alerts; transition-only
  alert log lines; own route `GET /api/v1/ai/cost` behind a new `MetricsTokenGuard`; 33's
  `AlertService` and `/v1/metrics` untouched; OpenAPI + contract test.
- **D13 — No OI-8 promotion; one epic, stories sequenced.** See the premise-correction note above.
- **D14 — Quota rows with no vendor seam today.** No code emits `asr` in 34 (writer accepts
  zero-token rows, proven by fixture); conversation meters are built and tested, the call site is
  epic 43; TTS is enforced at the synthesis branch of `AudioSynthesizer.synthesizeToPath` (covers
  `POST /v1/tts` and passage audio) — cache hit → no consume, no log, no charge; synthesis → consume
  with `idempotencyKey = currentRequestId()` (a multi-sentence passage charges **once per HTTP
  request**) and one `AICallLog` row per synthesized chunk (surface `tts`, zero tokens, cost from
  char count).
- **D15 — Readers local cap removal.** Delete the `MAX_DAILY_GENERATIONS` daily check from
  `ReadersService.checkRateLimits`; the daily gate becomes `IAIQuota.consume({ feature: "passage", userId })`; keep `MAX_USER_PASSAGES = 5` (storage cap) with its existing 429 mapping; quota denial
  uses `QUOTA_EXHAUSTED`.
- **D16 — Env vars added.** `GEMINI_QUALITY_MODEL`, `AI_CALL_RETENTION_INTERVAL_MS`,
  `AI_COST_ALERT_INTERVAL_MS` (see Seam contracts); `METRICS_TOKEN` is reused.

## Deferrals

- AI generation features that consume `IAIGateway` / `IAIQuota` (Explain + retrieval, conversation
  SSE, Made-for-You + Guardian, exam-prep LLM summary, daily-plan summary) -> epics 42, 43, 44, 46.
- Live outcome rows (real conversation / explain outcomes) -> epics 42, 43 (34 builds and tests on
  committed golden-set fixtures).
- RAG embeddings / vector index -> satellite `rag-mandarin-search`.
- Admin console / flag-editing UI (S-12B) -> epic 48 (flag mutation is DB/script only in v1).
- ASR vendor billing rows and the ASR guest attempt budget -> epic 31 (own `toneGateAttemptBudget` +
  DB counter; vendor scorer gated on Q11); 34's writer accepts zero-token `asr` rows only.
- Conversation guest-quota call site -> epic 43 (34 ships the meters + `IAIQuota` semantics).
- Fine-tune corpus harvest -> dropped with A35; returns at V10 costing.
- Full OTel GenAI-semconv export / third-party exporter -> not v1 (in-repo structured logs +
  `AICallLog` + `/v1/ai/cost`).
- Prometheus text exposition / metrics persistence for AI cost -> not v1 (JSON snapshot).
- Two-table payload split (`AICallLogPayload`) -> not v1 (single table + scrub, D3).
- Second vendor provider adapter / non-Gemini fallback provider -> not v1 (provider chain is a list;
  one `kind` today).
- `responseSchema` JSON-Schema sent to Gemini -> not v1 (`responseMimeType: "application/json"` +
  Zod validation).
- Per-IP secondary quota ring beyond the existing express-rate-limiters -> not v1.
- Multi-instance-accurate quota when Redis is unavailable (in-memory fallback is per-instance) ->
  not v1 (documented limitation).

## Edge cases the stories must survive

**Guest / identity**

- **Guest headers missing:** `resolveAIGuestKey` substitutes `"na"` per missing part; all missing → ip
  only; the raw device id / fingerprint is never logged.
- **Guest with null `userId` and null `guestKey` (internal call):** treated as guest-less — allowed
  with `limit: null`, no counter write (not `user_budget_exhausted`).
- **Guest at cap:** `guest_quota_exhausted`, `remaining: 0`, `retryAfterSeconds` to UTC midnight;
  per-feature sub-cap reached with bucket remaining (e.g. 2nd passage) → the same reason, no
  increment.
- **Breaker active:** guest generation → `breaker_cache_only` → 429 `AI_CACHE_ONLY`; registered users
  and cache-first reads pass untouched; flag set manually → active regardless of Redis; Redis-only
  mirror (DB write failed) → still active.
- **UTC midnight rollover:** keys expire at next UTC midnight + 1 h; reset is passive (flag timestamp
  in the past / Redis key expiry); midnight crossing between insert and counter increment uses the
  insert's UTC date.

**Empty / zero**

- **Missing `usageMetadata`:** zeros stored, row still written; empty usage → zeros.
- **No cost rows:** zeroed totals, empty `bySurface`, `avgLatencyMs: 0`; empty `guestspend` → 0; no
  token → `/api/v1/ai/cost` 404; trailing mean 0 → no spike alert.
- **Empty golden-set fixture:** `null` rates + `sample: 0`.
- **Missing flag row / empty table:** defaults returned (the table may start empty); empty snapshot
  returns all defaults.
- **No partitions:** retention no-op; missing current-month partition → `ensureMonthPartition` on
  bootstrap covers current + next month.

**Error**

- **All providers fail:** gateway returns `ok:false`, `fallback:true`; mnemonics / quiz-feedback →
  200 with the same deterministic fallback string as today; passage generation → 502
  `GENERATION_ERROR`; row written with `errorCode`.
- **Primary throws / times out / returns schema-invalid output:** next provider in the chain
  (`fallback:true`, `attempts: 2`); fenced JSON / whitespace / empty text handled; task missing from
  routing table → `all_providers_failed`; unknown provider id → chain continues.
- **Quota denied before any provider call:** no `AICallLog` row (provider was never called); cache hit
  in mnemonics (`mnemonic:<glyph>`) → no consume, no gateway call; validation errors stay 400
  `VALIDATION_ERROR`.
- **Writer failure:** caught + logged; the AI response is never failed; DB insert fails → synthetic
  handle + error log; Redis down → memory counter.
- **TTS provider error after consume:** row with `ok:false` + `errorCode`, charge stands
  (pre-reserved).
- **DB down on flag `get`:** cached value, else default (fail-open with warn); malformed JSON →
  default; invalid DB value → log + default.
- **Ledger / flag service unavailable during snapshot:** snapshot still returns with `alerts: []`;
  retention DB error → logged, timer continues.
- **Zod rejection:** writer schema rejects PII keys and unknown keys; prompt schema rejection triggers
  provider fallback, then `schema_invalid`.

**Loading / concurrency**

- **Parallel guest consumes:** atomic Lua never exceeds the cap; `units > 1` exceeding the cap →
  denied without increment; concurrent `set` on a flag → last write wins; memo hit → `replayed:true`,
  no double charge.
- **TTS single-flight dedupe (`pathCache.dedupe`):** must not double-charge (consume sits inside the
  miss branch after the exists-check); a multi-sentence passage charges once per request and logs one
  row per synthesized chunk.
- **Timers:** retention and cost-alert intervals are `unref()`'d and cleared in `onModuleDestroy`;
  fake-timer tests; no `setInterval` leak; each consumer (`MnemonicsModule`, `QuizModule`,
  `ReadersModule`, `AudioModule`) imports `AiModule` itself, so root `AppModule` order is immaterial
  to `AI_GATEWAY` / `AI_QUOTA` injection.

**Offline / optional Redis**

- **No-Redis env:** counters fail over to the in-memory store (per-instance — documented limitation,
  not v1 multi-instance accuracy); breaker works from the DB flag alone.
- **No-DB unit tests:** fake stores / fake flags / fake timers; integration suites use
  `describe.skipIf(!db.available)`; the two-feature test uses the memory counter store so it runs
  without Redis; the scratch-DB drop proof in 34-12 uses a separate `DATABASE_URL`, never the shared
  dev DB.

**Retention guards**

- **Partition boundary:** only partitions whose **end** ≤ cutoff are touched; a partially aged
  partition is untouched; the current and next month are never dropped; `DROP` only after the name
  regex; scrub is idempotent (second run updates 0 rows); `ai.retention.enabled` off → no DDL, dry-run
  log line only.

## Verification (at close)

Measured 2026-12-18 on `epic-34-ai-gateway-observability` at the pre-close story HEAD + the close
commit — the full evidence tables are
[`verification-artifact-34-12.md`](verification-artifact-34-12.md).

| Gate   | Command                                                                                        | Result                                                                                                                            |
| ------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Tier 1 | `npm run format:check:changed`                                                                 | PASS (`151 file(s) changed vs 52355d3d, 145 checked, 6 skipped as ignored or unknown — every changed file is formatted`)          |
| Tier 1 | `npm run lint`                                                                                 | PASS (exit 0 — backend clean; frontend 0 errors / 30 pre-existing warnings)                                                       |
| Tier 1 | `npm run build`                                                                                | PASS (sweep — shared-utils tsc; backend tsc + openapi copy; frontend `tsc -b` + vite build, 2411 modules)                         |
| Tier 1 | `npm test`                                                                                     | superseded by `npm run test:full` (sweep row 6)                                                                                   |
| Tier 1 | `npm run check:commit-message`                                                                 | PASS (`12 checked · 0 finding(s) · 0 warning(s)` for the pack + 34-1…34-11; the close commit subject was re-checked after commit) |
| Tier 2 | `npm run test:full`                                                                            | PASS (exit 0 — backend 163 files / 1672 tests; frontend 189 files / 1451 tests)                                                   |
| Tier 2 | `npm run typecheck --workspace=@mandarin/backend`                                              | PASS (exit 0, `tsc --noEmit`)                                                                                                     |
| Tier 2 | `npm run check:module-boundaries`                                                              | PASS (sweep — 0 violations, naming guard clean)                                                                                   |
| Tier 2 | Gate 12 — backend-audit                                                                        | PASS with 1 MEDIUM residual risk + 2 LOW fixed in 34-7/34-10 (close notes below)                                                  |
| Tier 2 | `npm run check:doc-links`                                                                      | PASS (`127 current · 127 baseline · 0 new · 0 stale · 771 scanned · ok`)                                                          |
| Tier 2 | `npm run epic:close -- --check --epic 34`                                                      | PASS — 0 findings                                                                                                                 |
| Tier 2 | `npm run check:solar-parity`                                                                   | PASS — `25/25` gate coverage · C ok · D ok                                                                                        |
| Tier 2 | `npm run generate:system-map` → `npm run check:system-map`                                     | PASS after regeneration (`docs/README.md` + `docs/coverage.md` match sources; `backend/docs/design.md` 21/21 modules)             |
| Tier 2 | `cd apps/backend && npx vitest run src/modules/ai`                                             | PASS — 24 files / 209 tests                                                                                                       |
| Tier 2 | `cd apps/backend && npx vitest run src/modules/audio src/modules/readers`                      | PASS — 11 files / 114 tests                                                                                                       |
| Tier 2 | `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/ai` | PASS — 2 files / 3 tests, 0 skipped                                                                                               |
| Tier 2 | `cd apps/backend && npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts`   | PASS — 1 file / 11 tests                                                                                                          |

### Close notes — truth-check & surface table

**Close criteria evidence:**

- **Quota table enforced in code + tests:** the 5/3/1/1 guest bucket + per-feature sub-caps, the
  1 session ≤ 5 turns conversation matrix and the 2/day TTS meter are the `AI_QUOTA_DEFAULTS` values
  in `packages/shared-types/src/index.ts` and the `ai.quota.*` flag defaults; `quota.service.test.ts`
  (22), `quota-counter.store.test.ts` (14), `AudioSynthesizer.tts-quota.test.ts` (8),
  `tts-route.test.ts` (4), `quota-counter-atomicity.test.ts` (2 integration) — all green.
- **Circuit breaker:** `ai-breaker.service.test.ts` (12) — trip at the $10 cap, idempotent trip,
  one write per trip, passive UTC-midnight reset, far-future kill switch, DB-only / Redis-only
  survival, registered calls never trip; 429 `AI_CACHE_ONLY` proven at the TTS route.
- **Two-feature shared counter:** `tests/integration/ai/two-feature-budget.test.ts` (1) — a
  mnemonics call's `aicall:` token write is seen by a passage consume; ran with the integration
  config (3 tests across 2 files, 0 skipped).
- **Retention drop job (scratch DB only):** `runRetention(2026-12-18T10:00:00Z)` scrubbed
  `AICallLog_2026_05`, dropped `AICallLog_2024_11`, skipped the current/next partitions, second run
  idempotent — recorded in [`story-34-11.md`](story-34-11.md), executed on the separate scratch
  database (`scratch_epic34_retention`, dropped afterwards; shared dev DB untouched).

**Residual risk (MEDIUM, adopted design — carried, not fixed):** guest quota is keyed on the
unsigned client headers `X-Device-Id` / `X-Client-Fingerprint` (hashed with `req.ip` by
`resolveAIGuestKey`), so a guest can rotate them into a fresh `guestquota:` bucket; and
`POST /api/v1/tts` / the readers passage-audio POST carry no express-rate-limit fallback
(`configure-app.ts` mounts limiters elsewhere only). Suggested mitigation outside Epic 34: an
IP-keyed express limiter on those two routes, or a signed device cookie. Receiver: **Epic 48
VER-03** (API rate-limit check) — receiver file not edited here (Epic 33 close precedent). The two
LOW backend-audit drifts (stale `optional-auth-coverage.test.ts` ledger line; stale
`ai.module.test.ts` header) were fixed in the epic and verified on the branch before close.

**Carry-forward:** AI counter keys (`guestquota:`, `aicall:`, `guestspend:`, `guestbreaker:`,
`quota:charge:`) are not env-scoped — a preview env shares the prod counters (R5, recorded in
`docs/guides/operations/env-isolation.md`); the $10 cap / 100k–50k token budget / `ai.cost.rates`
are planning defaults to recalibrate at the first post-34 costing pass (OI-5); the README Deferrals
section remains the list of receivers (42/43/44/46, satellite `rag-mandarin-search`, 31, 48,
`not v1`).

**Surface table (re-opened by name):**

- `docs/architecture.md` — module list `20` → `21` with `ai` added; the stale frontend-pattern
  bullets (Split Context / Reducer Composition / `itemsById`) replaced with the measured Zustand +
  `AuthContext` shape (no `useReducer` in `src/`); dates bumped. Verified current.
- `README.md` — state line is Zustand (unchanged); Useful Commands diffed against `package.json`
  (all present); no module/feature count asserted. Verified current.
- `apps/backend/README.md` — endpoint table is a selected subset; added the `GET /api/v1/ai/cost`
  row and the guest TTS quota note on `POST /api/v1/tts`; every named route exists in
  `ROUTE_PATTERNS`. Verified current.
- `apps/frontend/README.md` — no frontend change in Epic 34 (`UI: none`). Verified current.
- `docs/knowledge-base/` — re-opened; no new article (Epic 32/33 precedent: no >3h-struggle
  extract; the practice lives in the pack + guides). Verified current.
- `docs/guides/` — `getting-started/environment-setup.md` gained the three Epic 34 env vars
  (`GEMINI_QUALITY_MODEL`, `AI_COST_ALERT_INTERVAL_MS`, `AI_CALL_RETENTION_INTERVAL_MS`) in both
  tables and the `/api/v1/ai/cost` note on `METRICS_TOKEN`; `getting-started/project-overview.md`,
  `setup/backend-development.md` (modules 17 → 21) and `conventions/frontend.md` (features 16 → 18)
  re-derived from `apps/backend/src/modules/` and `apps/frontend/src/features/`;
  `operations/env-isolation.md` gained the AI env row. Verified current.
- `apps/backend/docs/design.md` — `covers:` + module tree gained `ai`; "20 self-contained modules"
  and "wires the 20 feature modules" → 21; dates bumped. `docs/api/env.md` gained
  `GEMINI_QUALITY_MODEL`; `docs/api/README.md` already reads 21 modules / 64 routes (34-10).
  Verified current.
- `docs/coverage.md` + `docs/README.md` — regenerated from the leaves by `npm run generate:system-map`.
- Epic + story docs — closed: this README, `story-34-1.md` … `story-34-12.md` all `completed` with
  ticked ACs; `story-34-11.md` retention test count re-measured 14 → 13; planning epic
  `epic-status: completed` + close banner; `epics-25-49.md` row 34 completed + dated.
- `.github/` — no rule changed in Epic 34 (diff `52355d3d..HEAD` touches no `.github/` path).
  Verified current.

**Open-item notes:**

- **(a) Business-model lines not edited (out of the doc-truth surface table):**
  `docs/business/business-model.md` still says the AI quota / breaker are "(epic-34 scope —
  planned)" and that the breaker figure is "set once real costing data exists (post-epic-34)" — the
  shipped default is `$10/day` in the flag store. Flagged for the business-doc owner; not edited
  from a close commit.
- **(b) Operations guides mention `/api/v1/metrics` only:** `operations/caching-patterns.md` and
  `operations/deployment.md` do not describe `GET /api/v1/ai/cost` yet (the API reference,
  OpenAPI and env guides do). A docs follow-up, not a gate failure.
- **(c) `docs/guides/conventions/state-management.md` / `setup/frontend-development.md`:** still
  describe the retired Context/reducer layout (flagged at the Epic 33 close, unchanged here).
