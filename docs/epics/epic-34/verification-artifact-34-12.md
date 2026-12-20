---
purpose: "Epic 34 verification artifact (Story 34-12): measured evidence by AC/story for the AI gateway, AICallLog, the IAIQuota demo-quota table, the guest-spend circuit breaker, outcome linkage / golden set / RAG-1, the cost surface + alerts, OI-4 retention, plus the Tier 1 + Tier 2 gate results at close"
status: completed
last-verified: 2026-12-18
type: implementation
---

# Epic 34 — Verification Artifact (Story 34-12)

**Scope:** this is the close record for Epic 34 (stories 34-1..34-12). All test counts below were
re-measured 2026-12-18 on branch `epic-34-ai-gateway-observability` at the pre-close story HEAD (the
close commit lands on top of it). The Tier 1 + Tier 2 sweep ran 2026-12-18 on the same branch at
the pre-fixup story HEAD — the story-34-11 commit as it stood before the audit-drift, r2 and r3
fixups were folded into the stories (the rebase rewrote that commit, so it has no branch-local SHA);
the sweep results are inlined in the Gates section below. The tree differences
between the sweep and the pre-close story HEAD are the two LOW backend-audit drift fixes
(`ai.module.test.ts` header, `optional-auth-coverage.test.ts` ledger line) and the r2/r3 code-review
fixes (comment cleanups, dead-export removals, plus the r3 runtime change: `MnemonicsService` logs the
`Error` object with a neutral failure message and `MnemonicsService.test.ts` asserts on it, and the
`AiModule` header comment update with the `ai.module.test.ts` root-order assertion dropped — test
counts unchanged; post-fix `npm run test:full`: backend 163 files / 1672 tests, frontend 189 files /
1451 tests). The suites
touched by the audit fixes were re-run here (`src/modules/ai` 24 files / 209 tests;
`optional-auth-coverage.test.ts` 11 tests).

## Evidence by AC / story

| AC / story                                                                                                                                                                                                                                                                                                    | Evidence (real files + test names)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Result |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC1 — all AI generation routes route through `IAIGateway`; provider-fallback path integration-tested (34-4, 34-6)                                                                                                                                                                                             | `apps/backend/src/modules/ai/gateway/{ai-gateway.ts,gemini-provider.ts,ai-gateway.types.ts}`; prompt registry `apps/backend/src/prompts/{define-prompt.ts,index.ts,mnemonic-story/v1.ts,quiz-feedback/v1.ts,passage-generation/v1.ts}`; seams `modules/mnemonics/services/MnemonicsService.ts`, `modules/quiz/nest/quiz-nest.controller.ts`, `modules/readers/services/PassageGenerationService.ts`. `ai-gateway.test.ts` (21) — task routing chains (quality vs workhorse), primary-fail → fallback with fake providers, schema-invalid → next provider, all-providers-failed → `fallbackText`, one writer call per `generate`; `seam-imports.test.ts` (6) — the three seams no longer import `GeminiService`; `src/prompts/__tests__/prompts.test.ts` (12 — registry/version checks; re-run 2026-12-18)                                                                                               | PASS   |
| AC2 — every AI call writes an `AICallLog` row (model/latency/tokens/schemaValid/fallback; `usageMetadata` parsed); no orphan calls (34-3, 34-4, 34-6, 34-7)                                                                                                                                                   | `apps/backend/src/shared/infrastructure/external/GeminiClient.ts` (`generateContent` + `usageMetadata`), `modules/ai/services/ai-call-log-writer.service.ts` (sole write path), `repositories/ai-call-log.repository.ts`, `schemas/ai-call-log-entry.schema.ts` (strict Zod + PII key denylist); migrations `prisma/migrations/20261218000000_add_ai_feature_flag`, `20261218010000_add_ai_call_log`. `ai-call-log-writer.test.ts` (11), `ai-call-log-sole-writer.test.ts` (2 — "only AICallLogRepository.ts touches prisma.aICallLog in production code", "no production source outside the ai module references AICallLogRepository"), `ai-call-log-migration.test.ts` (6 — `PARTITION BY RANGE ("createdAt")` + 2 monthly children), `GeminiClient.test.ts` (`usageMetadata` incl. `thoughtsTokenCount` and absent → zeros), `ai-gateway.test.ts` (21), `src/prompts/__tests__/prompts.test.ts` (12) | PASS   |
| AC3 — guest demo quotas in the quota table (AI generation 5/3/1/1, conversation 1 session ≤ 5 turns, TTS 2 generated-audio calls/day) server-enforced — counters reject over-quota (integration test on the counter); the global guest-spend circuit breaker trips on its threshold (mock) (34-5, 34-7, 34-8) | Contract `packages/shared-types/src/index.ts` (`AI_FEATURES`, `AI_QUOTA_DEFAULTS`, `IAIQuota`); errors `packages/shared-constants/src/index.js:171-172` (`QUOTA_EXHAUSTED`, `AI_CACHE_ONLY`); `modules/ai/services/{quota.service.ts,quota-counter.store.ts,ai-breaker.service.ts}`, `modules/ai/nest/ai-quota.http.ts`, `modules/ai/services/ai-flag-defaults.ts`. `quota.service.test.ts` (22), `quota-counter.store.test.ts` (14), `quota-counter-atomicity.test.ts` (2 — integration), `ai-breaker.service.test.ts` (12), `AudioSynthesizer.tts-quota.test.ts` (8), `tts-route.test.ts` (4), `ai-quota.http.test.ts` (5)                                                                                                                                                                                                                                                                            | PASS   |
| AC4 — the single `IAIQuota` contract + one `AICallLog`-backed per-user counter enforce the per-user daily budget across every AI generation feature; a two-feature integration test proves the second feature sees the first's spend; no epic-local cap exists (34-1, 34-5, 34-6)                             | `packages/shared-types/src/index.ts` (`IAIQuota`, `AIQuotaConsumeRequest/Decision/State`); `modules/ai/services/quota.service.ts` reads `aicall:<userId>:<date>` (incremented at the `AICallLog` write path); `MAX_DAILY_GENERATIONS` is gone from `apps/backend/src` (grep: 0 hits) and `MAX_USER_PASSAGES = 5` kept in `ReadersService`. `tests/integration/ai/two-feature-budget.test.ts` (1), `quota.service.test.ts` (22 — registered token caps, never writes counters at consume), `quota-counter-atomicity.test.ts` (2)                                                                                                                                                                                                                                                                                                                                                                         | PASS   |
| AC5 — `AICallLog` carries outcome linkage + the OI-4 two-tier retention (6-month full payload → non-PII aggregates → 24-month hard delete; monthly partitions + drop job) + no-PII validation; golden-set fixtures committed (34-3, 34-9, 34-11)                                                              | `modules/ai/types/ai-call-log.ts` (outcome columns), `schemas/ai-outcome-patch.schema.ts`, `services/{rag-metrics.service.ts,ai-call-retention.service.ts}`, `partition-naming.ts`, `repositories/ai-call-log.repository.ts` (`updateOutcome`, `aggregateOutcomes`, `listMonthPartitions`, `scrubPayload`, `dropPartition`), `__tests__/fixtures/golden-set-outcomes.json` (9 rows, `goldenSetId: "rag-1-v1"`). `ai-outcome-writer.test.ts` (6), `rag-metrics.service.test.ts` (8), `ai-call-retention.service.test.ts` (13), `ai-call-retention-config.test.ts` (4), `partition-naming.test.ts` (4), `ai-call-log-repository.test.ts` (16), `ai-call-log-migration.test.ts` (6)                                                                                                                                                                                                                        | PASS   |
| AC6 — cost-per-feature metric + AI-cost alert thresholds consume `AICallLog` and are exposed on 34's own cost surface (`ROUTE_PATTERNS.aiCost`; 33's `/v1/metrics` untouched) (34-10)                                                                                                                         | `packages/shared-constants/src/index.js:13` (`ROUTE_PATTERNS.aiCost = "/v1/ai/cost"`); `modules/ai/services/{ai-cost.service.ts,ai-cost-alert.service.ts,ai-cost.ts}`, `modules/ai/nest/ai-cost-nest.controller.ts`, `apps/backend/src/nest/guards/metrics-token.guard.ts`, `apps/backend/src/shared/docs/openapi.yaml` (`/v1/ai/cost` + `AICost*` schemas; 64 paths / 21 modules). `ai-cost.service.test.ts` (6), `ai-cost-alert.service.test.ts` (11), `ai-cost-nest.controller.test.ts` (4 — 404/401/200 auth matrix + `days` clamp), `ai-cost-openapi.test.ts` (3 — `path key === ROUTE_PATTERNS.aiCost`)                                                                                                                                                                                                                                                                                           | PASS   |
| Close criteria — Tier 1 + Tier 2 (backend type-check, `test:full`, backend-audit), verification artifact with quota-table enforcement, circuit-breaker, two-feature and retention drop-job evidence; `npm run epic:close -- --check --epic 34` clean (34-12)                                                  | This artifact + the gate table below; `docs/epics/epic-34/README.md` status completed, AC1–AC6 ticked; `docs/planning/epics/epic-34.md` `epic-status: completed`; `docs/planning/epics-25-49.md` row 34 completed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | PASS   |

Per-story docs (`story-34-1.md` … `story-34-11.md`) each carry their own Verification table with
the story-time command results; the counts in the evidence blocks below are the close-time
re-measurement.

## Close evidence blocks

### Quota-table enforcement evidence (AC3 / AC4)

- **The numbers live in one contract:** `packages/shared-types/src/index.ts` `AI_QUOTA_DEFAULTS` —
  `guestAiGenerationBucketPerDay: 5`, `guestFeaturePerDay: { mnemonics: 5, quiz_feedback: 3,
passage: 1, made_for_you: 1, explain: 5 }`, `guestConversationSessionsPerDay: 1`,
  `guestConversationTurnsPerDay: 5`, `guestTtsGeneratedPerDay: 2`, `userDailyInputTokens: 100000`,
  `userDailyOutputTokens: 50000`, `guestDailyBreakerUsd: 10`, `guestSpendAlertPct: 80`,
  `featureSpendSpikeMultiplier: 2`. The same values are the `ai.quota.*` / `ai.cost.*` flag defaults
  in `modules/ai/services/ai-flag-defaults.ts` (tested by `ai-flag-defaults.test.ts`, 7 tests).
- **The counters:** `modules/ai/services/quota-counter.store.ts` (atomic `guestConsume` Lua on
  `guestquota:<YYYY-MM-DD>:<guestKey>`; in-memory fallback when Redis is absent);
  `modules/ai/services/quota.service.ts` (shared 5/day bucket **and** per-feature sub-caps in one
  atomic call; conversation 1 session ≤ 5 turns; TTS 2/day; registered budget read of
  `aicall:<userId>:<date>`; `Idempotency-Key` memo `quota:charge:<owner>:<key>`; breaker read first).
- **Measured tests (re-run 2026-12-18):** `npx vitest run src/modules/ai` → **24 files / 209 tests
  passed**. Quota-specific: `quota.service.test.ts` 22 tests, `quota-counter.store.test.ts` 14,
  `guest-identity.test.ts` 3, `ai-quota.http.test.ts` 5. Cited names from `quota.service.test.ts`:
  "shares the 5/day bucket across features and denies once the bucket is spent", "allows a first
  passage then denies the 2nd (sub-cap) with bucket remaining", "enforces the 2/day TTS meter",
  "runs the conversation session/turn matrix and resets on the next day", "reads
  `aicall:<userId>:<date>` and denies at the input/output token caps", "never writes counters at
  consume for registered users", "returns the memo with `replayed:true` and charges once".
- **TTS surfaces (2/day, cache hit free):** `AudioSynthesizer.tts-quota.test.ts` 8 tests — "cache
  hit: no consume, no AICallLog row, no charge", "cache miss charges the guest meter before
  synthesis and writes one tts row", "a multi-sentence passage with one request id charges once and
  logs one row per chunk", "denies the 3rd guest generated call with 429 `QUOTA_EXHAUSTED` before
  the vendor call"; route-level `tts-route.test.ts` 4 tests — "guest cache miss: logs a tts row +
  guestspend, then the 3rd call is 429 `QUOTA_EXHAUSTED` before TTS". `npx vitest run
src/modules/audio src/modules/readers` → **11 files / 114 tests passed**.
- **Counter atomicity (integration, real run — not skipped):** `tests/integration/ai/quota-counter-atomicity.test.ts`
  2 tests — "never exceeds the cap under parallel `guestConsume` calls", "never exceeds the cap
  under parallel Lua check-and-increment calls" (25 parallel → exactly 5 allowed).

### Circuit-breaker test evidence (AC3)

- `modules/ai/services/ai-breaker.service.ts` — `trip(now)` sets `ai.breaker.guestCacheOnlyUntil` to
  the end of the UTC day and mirrors `guestbreaker:<date>` (TTL to day end); `onGuestSpend` is the
  `AICallLogWriter` hook that compares `guestspend:<date>` against `ai.cost.guestDailyBreakerUsd`
  ($10).
- **Measured:** `ai-breaker.service.test.ts` **12 tests passed** (re-run 2026-12-18). Cited names:
  "does not trip below the cap and trips exactly at the cap", "trip is idempotent: an already-active
  breaker performs no second write", "trips once on crossing the cap and performs no per-call DB
  write afterwards", "denies guest generation (incl. tts) with `breaker_cache_only` after trip;
  registered unaffected", "resets passively at UTC midnight (next-day guest allowed again)",
  "manual kill switch: a far-future flag timestamp keeps guests cache-only regardless of Redis",
  "DB flag write failed (Redis-only mirror) still leaves the breaker active", "Redis mirror write
  failed (DB flag only) still leaves the breaker active", "registered calls never increment
  guestspend and never trip the breaker". HTTP mapping: `tts-route.test.ts` — "active guest-spend
  breaker: 429 `AI_CACHE_ONLY` before any vendor call".

### Two-feature shared-counter test evidence (AC4)

- `apps/backend/tests/integration/ai/two-feature-budget.test.ts` — 1 test: "a mnemonics call writes
  aicall tokens via the writer and a passage consume sees the reduced budget". The test uses the
  memory counter store and `describe.skipIf(!db.available)`.
- **Re-run 2026-12-18:** `npx vitest run --config vitest.integration.config.ts tests/integration/ai`
  → **2 files / 3 tests passed, 0 skipped** (`two-feature-budget.test.ts` 1,
  `quota-counter-atomicity.test.ts` 2).
- Supporting: `quota.service.test.ts` — "shares the 5/day bucket across features and denies once the
  bucket is spent"; `seam-imports.test.ts` (6 tests) asserts the three seams use `IAIGateway` /
  `IAIQuota` and no longer reference `GeminiService`; grep confirms `MAX_DAILY_GENERATIONS` no
  longer exists under `apps/backend/src`.

### Retention drop-job evidence (AC5, OI-4) — scratch DB, never the shared dev DB

Executed under Story 34-11 on a separate Neon scratch database (`scratch_epic34_retention`, its own
`DATABASE_URL`, created for the run and dropped afterwards); the shared dev DB was left unchanged.
The transcript is recorded verbatim in [`story-34-11.md`](story-34-11.md) (Scratch-DB transcript
section) and was not re-executed in the close commit:

```
created scratch_epic34_retention (same Neon server, separate DATABASE_URL; shared dev DB untouched)
cd apps/backend && DATABASE_URL=<scratch> npx prisma migrate deploy → All migrations have been successfully applied.
runRetention(2026-12-18T10:00:00Z):
  database: scratch_epic34_retention
  partitionsBefore: [AICallLog_2024_11, AICallLog_2026_05, AICallLog_2026_12, AICallLog_2027_01]
  firstRun:  scrubbed [AICallLog_2026_05], dropped [AICallLog_2024_11],
             skippedCurrentOrNext [AICallLog_2026_12, AICallLog_2027_01]
  secondRun: scrubbed [], dropped [], skippedCurrentOrNext [AICallLog_2026_12, AICallLog_2027_01]
  partitionsAfter: [AICallLog_2026_05, AICallLog_2026_12, AICallLog_2027_01]
  rows: scratch-scrub → promptText null, responseText null, payloadScrubbed true;
        scratch-current → promptText "keep prompt", responseText "keep response", payloadScrubbed false
  droppedPartitionRelation: null; droppedRowCount: 0
DROP DATABASE scratch_epic34_retention → dropped; dev DB migrate status unchanged (same 4 pending)
```

- Guards proven in code + unit tests (`ai-call-retention.service.test.ts` **13 tests**, re-run
  2026-12-18): "scrubs partitions with end <= now-6mo, drops end <= now-24mo, skips current/next and
  partials"; "touches a partition whose range end EQUALS the cutoff (boundary rule), never a
  partial"; "kill switch off → dry-run log line only, no DDL/DML"; "is idempotent on a second run
  (0 affected rows → not listed as scrubbed)"; "runs daily on the configured interval and stops
  after `onModuleDestroy`"; "clamps the interval to >= 60000 and unrefs the timer". Config:
  `ai-call-retention-config.test.ts` (4). Partition-name regex: `partition-naming.test.ts` (4);
  repository SQL: `ai-call-log-repository.test.ts` (16).
- **Re-run 2026-12-18:** `npx vitest run src/modules/ai` → 24 files / 209 tests passed. The scratch
  DB run itself is the Story 34-11 transcript above (never the shared dev DB).

### Outcome linkage / golden-set / RAG-1 evidence (AC5)

- `modules/ai/types/ai-call-log.ts` (`AI_OUTCOMES`, `AIOutcomePatch`), `schemas/ai-outcome-patch.schema.ts`
  (strict Zod), `repositories/ai-call-log.repository.ts` (`updateOutcome` by `(id, createdAt)`,
  `aggregateOutcomes` `createdAt`-bounded), `services/ai-call-log-writer.service.ts`
  (`recordOutcome`), `services/rag-metrics.service.ts` (`RETRIEVAL_SURFACES = ["explain","conversation"]`,
  window clamp 1–180 days, default 30).
- Committed fixture `apps/backend/src/modules/ai/__tests__/fixtures/golden-set-outcomes.json` — 9
  rows tagged `goldenSetId: "rag-1-v1"`.
- **Measured 2026-12-18:** `ai-outcome-writer.test.ts` **6 tests**, `rag-metrics.service.test.ts`
  **8 tests**. Cited assertions: "computes exact retrieval-hit-rate, redirect-share, sample and
  schemaValidRate" — `sample` 9, `schemaValidRate` 8/9, `retrievalHitRate` 4/6, `redirectShare` 1/7;
  "empty fixture → null rates + sample 0"; "excludes rows with no outcome from the redirect-share
  denominator"; "excludes retrievalHit on non-retrieval surfaces from the hit-rate". Live outcome
  emitters are epics 42/43 (deferral).

### Cost surface + alert thresholds evidence (AC6)

- `modules/ai/services/ai-cost.service.ts` (`snapshot({ days })` → `today`, `window`, `bySurface`,
  `totals`, `alerts`, `outcomes`; all queries `createdAt`-bounded), `services/ai-cost-alert.service.ts`
  (interval `AI_COST_ALERT_INTERVAL_MS` default 300000, clamp ≥ 60000, unref'd, cleared on destroy;
  `ai_guest_spend_alert` at `ai.alerts.guestSpendAlertPct` = 80 % of the $10 breaker, critical at the
  cap; `ai_feature_spend_spike` at `ai.alerts.featureSpendSpikeMultiplier` = 2× the trailing 7-day
  daily mean; transition-only `logger.event` lines, not wired into 33's `AlertService`),
  `modules/ai/nest/ai-cost-nest.controller.ts` (`@Controller("v1/ai") @Get("cost")`, `days` default
  30 clamp 1–180), `apps/backend/src/nest/guards/metrics-token.guard.ts` (`METRICS_TOKEN` unset →
  404, wrong bearer → 401 `METRICS_UNAUTHORIZED`), `apps/backend/src/shared/docs/openapi.yaml`.
- **Measured 2026-12-18:** `ai-cost.service.test.ts` **6**, `ai-cost-alert.service.test.ts` **11**,
  `ai-cost-nest.controller.test.ts` **4**, `ai-cost-openapi.test.ts` **3** (24 tests in these four
  files; 93 tests across the nine targeted evidence files). Cited names: "fires warning at 80 % of
  the breaker and critical at the cap", "fires when last-24h cost is >= 2x the trailing 7-day daily
  mean", "skips zero-history surfaces and zero trailing means", "emits exactly one firing line then
  one resolved line on transition", "404 when METRICS_TOKEN is unset (surface stays dark)", "401
  METRICS_UNAUTHORIZED when the bearer is missing or wrong", "200 with the AICostSnapshot shape for
  the valid bearer (days default 30)", "clamps days (0 → 1, 999 → 180, non-numeric → 30, explicit
  7 → 7)", "matches ROUTE_PATTERNS.aiCost and requires the metrics bearer auth".

## Gates (at close)

Gate sweep per `.github/skills/quality-gates/SKILL.md` (run 2026-12-18 at the pre-fixup story HEAD —
the story-34-11 commit as it stood before the audit-drift, r2 and r3 fixups were folded into the
stories, so no branch-local SHA applies after the rebase — Windows, PowerShell; results inlined
below). Rows marked **re-measured** were re-run at the close commit
(2026-12-18, Windows, PowerShell); rows not marked were recorded in the sweep on the same branch,
and no file under `apps/` or `packages/` changed between the sweep and the close commit except the
two LOW audit-drift test-text fixes and the r2/r3 code-review fixes (comment cleanups, dead-export
removals, the r3 `MnemonicsService` Error-object log message with its test assertion, and the
`AiModule` comment update with the `ai.module.test.ts` root-order assertion dropped — test counts
unchanged).

| Gate   | Command                                                                                                                         | Result                                                                                                                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tier 1 | `npm run format:check:changed -- --base 1cec23bd`                                                                               | PASS (re-measured at close — `151 file(s) changed vs 1cec23bd, 145 checked, 6 skipped as ignored or unknown — every changed file is formatted`)                                                                                    |
| Tier 1 | `npm run lint`                                                                                                                  | PASS (re-measured at close — 0 errors; frontend 30 pre-existing warnings; backend clean)                                                                                                                                           |
| Tier 1 | `npm run lint:css --workspace=@mandarin/frontend`                                                                               | PASS (0 errors / 6 pre-existing warnings in `SandhiDrill.css`)                                                                                                                                                                     |
| Tier 1 | `npm run build`                                                                                                                 | PASS (sweep — shared-utils tsc; backend tsc + openapi copy; frontend `tsc -b` + vite build, 2411 modules)                                                                                                                          |
| Tier 1 | `npm test`                                                                                                                      | superseded by `npm run test:full` (sweep row 6)                                                                                                                                                                                    |
| Tier 1 | `npm run check:commit-message`                                                                                                  | PASS (re-measured at close — `12 checked · 0 finding(s) · 0 warning(s)` for the pack + 34-1…34-11; the close commit subject was re-checked after commit)                                                                           |
| Tier 2 | `npm run test:full`                                                                                                             | PASS (re-measured at close — backend 163 files / 1672 tests; frontend 189 files / 1451 tests)                                                                                                                                      |
| Tier 2 | `npm run typecheck --workspace=@mandarin/backend`                                                                               | PASS (re-measured at close — exit 0, `tsc --noEmit`)                                                                                                                                                                               |
| Tier 2 | Gate 12 — backend-audit                                                                                                         | PASS with 1 MEDIUM residual risk + 2 LOW fixed in 34-7/34-10 (see Residual risk)                                                                                                                                                   |
| Tier 2 | `npm run check:module-boundaries`                                                                                               | PASS (sweep — FE shared 202 files / 2 feature imports; BE shared 61 files / 0; naming guard clean)                                                                                                                                 |
| Tier 2 | `npm run check:doc-links`                                                                                                       | PASS (re-measured at close — `127 current · 127 baseline · 0 new · 0 stale · 771 scanned · ok`)                                                                                                                                    |
| Tier 2 | `npm run check:solar-parity`                                                                                                    | PASS (re-measured at close — 25/25 gate coverage · C ok · D ok)                                                                                                                                                                    |
| Tier 2 | `npm run generate:system-map` → `npm run check:system-map`                                                                      | PASS after regeneration (re-measured at close — `System map CHECK PASS — docs/README.md + docs/coverage.md match sources`; A4 Backend Modules 19/21 documented, 2 partial, 0 undocumented; `backend/docs/design.md` 21/21 modules) |
| Tier 2 | `npm run epic:close -- --check --epic 34`                                                                                       | PASS (re-measured at close — 1 epic folder in scope, `0 finding(s)` — no mandatory-field `TBD`, no unticked AC)                                                                                                                    |
| Tier 2 | `cd apps/backend && npx vitest run src/modules/ai`                                                                              | PASS — 24 files / 209 tests (re-measured 2026-12-18)                                                                                                                                                                               |
| Tier 2 | `cd apps/backend && npx vitest run src/modules/audio src/modules/readers`                                                       | PASS — 11 files / 114 tests (re-measured 2026-12-18)                                                                                                                                                                               |
| Tier 2 | `cd apps/backend && npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts`                                    | PASS — 1 file / 11 tests (re-measured 2026-12-18)                                                                                                                                                                                  |
| Tier 2 | `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/ai`                                  | PASS — 2 files / 3 tests, 0 skipped (re-measured 2026-12-18)                                                                                                                                                                       |
| Tier 2 | `cd apps/backend && npx vitest run <9 targeted evidence files>`                                                                 | PASS — 9 files / 93 tests (re-measured 2026-12-18)                                                                                                                                                                                 |
| Tier 2 | Shared packages                                                                                                                 | `@mandarin/shared-utils` 3 files / 82 tests; `@mandarin/shared-constants` 7 files / 47 tests; `@mandarin/shared-types` no tests yet (sweep)                                                                                        |
| Tier 2 | `npm run test-storybook --workspace=@mandarin/frontend`; `check:registry-stories`; `check:page-inventory`                       | PASS (sweep — 43 files / 168 tests; 42 shared components; 23 entries, 21 conforms / 2 diverges)                                                                                                                                    |
| Tier 2 | Design gates — `design:lint`, `check:design-parity`, `check:spine-parity`, `check:class-catalog`, `check:load`, `check:closure` | PASS (sweep — 0/0/0; 45 pairs; 91/2/48; 160 classes; 17,722 B always-on / 37,031 B worst path; 0 dangling)                                                                                                                         |
| Tier 2 | Content validators — `validate:radical-content`, `validate:grammar-content`, `validate:chengyu-content`                         | PASS (sweep — radicals clean; 21 grammar patterns; 55 chengyu idioms)                                                                                                                                                              |

Sweep-time notes inlined from the 2026-12-18 run: **the only non-zero gate was `check:system-map`**
(exit 1, known-red — `docs/README.md` + `docs/coverage.md` stale, and `backend/docs/design.md`
declared 20/21 modules, missing `ai`); the close commit regenerated the system map and updated
`design.md` to 21/21 modules (re-measured PASS in the table). Other sweep measurements: `npm run
lint` — backend clean, frontend 0 errors / 30 pre-existing warnings; `check:doc-links` — 770
markdown files scanned, 127 current · 127 baseline · 0 new · 0 stale; `check:load` — always-on
17,722 B / cap 19,000, worst path 37,031 / 40,000; `check:closure` — 0 dangling; storybook 43 files
/ 168 tests; shared packages `@mandarin/shared-utils` 3 files / 82 tests,
`@mandarin/shared-constants` 7 files / 47 tests, `@mandarin/shared-types` no tests yet; content
validators — radicals clean, 21 grammar patterns, 55 chengyu idioms. Post-r2/r3-fix re-measurement:
`npm run test:full` → backend 163 files / 1672 tests; frontend 189 files / 1451 tests (unchanged).

### Residual risk and carry-forward

- **MEDIUM — guest quota can be bypassed by rotating client-supplied headers, and the TTS routes
  carry no express-rate-limit fallback (adopted design — recorded, not a defect).**
  `resolveAIGuestKey` hashes `X-Device-Id | req.ip | X-Client-Fingerprint`
  (`apps/backend/src/modules/ai/guest/guest-identity.ts`); `X-Device-Id` and
  `X-Client-Fingerprint` are unsigned client headers (in `CORS_ALLOWED_HEADERS`,
  `apps/backend/src/nest/cors-options.ts`). A guest can vary or omit them per request to land in a
  fresh `guestquota:` bucket, defeating the 2 TTS/day and 5 AI/day guest caps. The express
  limiters in `apps/backend/src/nest/configure-app.ts` cover words/auth/mnemonics/readers-GET/
  quiz-feedback/client-errors but **not** `POST /api/v1/tts` or the readers passage-audio POST
  (`rateLimitReadersByAuth` is GET-only). This is the adopted epic identity scheme (README
  "Guest identity"), so it is recorded as a residual risk. Suggested mitigation (outside Epic 34):
  an IP-keyed express limiter on `/api/v1/tts` and the passage-audio POST, or a signed device
  cookie. **Receiver:** Epic 48 VER-03 (API rate-limit check) — receiver file not edited here
  (epic-33 close precedent: consumer/receiving epics are not edited from a close commit).
- **LOW × 2 — backend-audit drifts, fixed in the epic (no close-commit code change):**
  `optional-auth-coverage.test.ts` ledger line now describes the passage-audio quota denial as a
  429 for the whole request (non-quota sentence failures still degrade per sentence to
  `source: "failed"`); `ai.module.test.ts` header now names the `AICostNestController` it
  declares. Both verified on the branch before close.
- **Carry-forward — AI counter keys are not env-scoped:** `guestquota:<date>:<guestKey>`,
  `aicall:<userId>:<date>`, `guestspend:<date>`, `guestbreaker:<date>` and
  `quota:charge:<owner>:<key>` sit in the shared Redis keyspace (no `mandarin:`/env prefix), so a
  preview env shares the prod counters — the same deferred R5 item recorded in
  `docs/guides/operations/env-isolation.md` (row added in this close).
- **Carry-forward — breaker/threshold figures are planning defaults:** `ai.cost.rates`, the $10/day breaker
  cap and the 100k/50k per-user token budget are pre-costing estimates in the flag store
  (`ai.cost.rates`, `ai.cost.guestDailyBreakerUsd`, `ai.quota.userDailyTokens`) — recalibrate at
  the first post-34 costing pass (OI-5 residual risk).
- **Carry-forward — deferrals:** the README's Deferrals section lists every item and its receiver
  (42/43/44/46, satellite `rag-mandarin-search`, 31, 48, `not v1`). Live outcome emitters (42/43)
  and the conversation guest-quota call site (43) are the two that complete the quota table's
  conversation row; `exam_prep_summary` is registered-only today.

## Notes / limitations

- **No Redis = per-instance quota:** `QuotaCounterStore` falls back to the in-memory store when
  `RedisClient` is absent (warn once) — multi-instance accuracy is not v1 (documented in the README
  deferrals).
- **Cost surface is JSON only:** `GET /api/v1/ai/cost` returns a JSON snapshot; no Prometheus text
  exposition, no persistence (not v1). `METRICS_TOKEN` unset keeps both `/api/v1/metrics` and
  `/api/v1/ai/cost` at 404 by design (no default secret — an ops step).
- **AI-cost alerts are transition-only structured log lines** (`logger.event("warn"|"error", "alert",
"alert firing", …)`), not wired into Epic 33's `AlertService`; the in-process alert state resets
  on restart.
- **No code in Epic 34 emits `asr` rows or `exam_prep_summary` guest calls** — the writer accepts
  zero-token `asr` rows (proven by fixture) and `exam_prep_summary` is registered-only; the ASR
  guest attempt budget stays Epic 31's.
- **Retention timer is in-process** (`AI_CALL_RETENTION_INTERVAL_MS`, `unref()`'d, cleared on
  destroy); a cron/ops runner remains out of scope.
- **No `docs/knowledge-base/` article added** — matching the Epic 32/33 close precedent (no >3h
  struggle extract); the durable practice lives in the epic pack (seam contracts), the guides
  touched in this close, and `docs/guides/operations/env-isolation.md`.

Back to the pack: [Epic 34 README](README.md) | [Story 34-12](story-34-12.md)
