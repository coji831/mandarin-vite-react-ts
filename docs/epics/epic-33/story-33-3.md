---
purpose: "Story 33-3 — Health split (/api/v1/live, /api/v1/ready, legacy /api/v1/health), low-frequency GeminiHealthMonitor, Railway healthcheckPath repoint"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 33-3: Health Split, Cached Gemini Check & Railway Probe

**Status:** completed

## Requirement

**As a** maintainer, **I want** `/api/v1/live` (no deps) and `/api/v1/ready` (live dependency checks)
split out of the legacy `/api/v1/health`, with Gemini moved to a low-frequency cached check, **so
that** probes stop billing Gemini and readiness reflects the real dependencies.

### Acceptance criteria

- [x] `GET /api/v1/live` -> 200 always, no deps, no awaits: `{ status: "ok", timestamp, uptime }`.
      _Verify: `health-nest-controller.test.ts`._
- [x] `GET /api/v1/ready` -> live checks in parallel, 2 s timeout each: `redis` ping, `database`
      (`prisma.$queryRaw` `SELECT 1`), `ttsCache` (GCS TTS-cache path metadata probe); 200
      `status: "ready"` when all three ok, 503 `status: "not_ready"` otherwise; body
      `{ status, timestamp, uptime, checks: { redis, database, ttsCache } (each { ok, latencyMs }), gemini: { ok, checkedAt, ageSeconds, stale } }`;
      `gemini` is informational and never gates readiness. _Verify: `health.service.test.ts` +
      controller 200/503 matrix._
- [x] Legacy `GET /api/v1/health` keeps the exact 5-key shape (`status`, `timestamp`, `uptime`,
      `services: { gemini, tts }`, `cache: { redis: { connected } }`) and the 500
      `HEALTH_CHECK_FAILED` branch; values re-sourced with no external call per probe (Gemini =
      cached monitor, `tts` = ttsCache probe, `redis` = live ping); controller reads
      `ROUTE_PATTERNS`. _Verify: `health-nest-controller.test.ts` +
      `tests/integration/nest/audio-health-parity.test.ts` health block._
- [x] `GeminiHealthMonitor` in the health module (`OnApplicationBootstrap` + `OnModuleDestroy`): one
      non-blocking check after boot then every `GEMINI_CHECK_INTERVAL_MS` (default `900000`, clamp
      ≥ 60000), timer `unref()` + `clearInterval` on destroy, in-memory `{ ok, checkedAt }`, emits
      `gemini_health_check`, exposes `getStatus()`; `HEALTH_PROBE_EXTERNAL === "false"` short-circuits
      to `false` without calling Gemini (documented in config + `.env.example`);
      `apps/backend/railway.toml` `healthcheckPath = "/api/v1/live"`; `apps/backend/scripts/pr-smoke.mjs`
      adds a `/api/v1/live` 200 assert and keeps the legacy asserts. _Verify:
      `gemini-health.monitor.test.ts` (fake timers) + no-Gemini-on-probe test._

### Rules

- No Gemini/TTS billed call on any probe path — `/live`, `/ready`, `/health` (AC2, OI-10).
- Legacy `/health` adds no key (no `deprecated`) so the "exact key set" parity test and the
  `pr-smoke` boolean asserts hold; `services.gemini` is `false` until the first interval check lands
  (D10).
- `services.tts` semantics shift to the GCS TTS-cache probe — documented in `health.md` at 33-9;
  keep the existing `HEALTH_PROBE_EXTERNAL === "false"` gate working.
- Unit tests have no Redis/DB — mock `redisClient`, `PrismaClient`, `GCSClient`, `GeminiService`;
  wrap the Prisma `SELECT 1` in a timeout race; no `setInterval` in `modules/activity`.
- No on-demand Gemini trigger route (D11).

## Verification

| Command                                                                                                                      | Result                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                            | Pass — 0 errors                                                                                                                           |
| `npm run lint`                                                                                                               | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                       |
| `npm test` (changed)                                                                                                         | Pass — backend 86 files / 930 tests, shared-constants 6 files / 44 tests, shared-utils 3 files / 82 tests; frontend no changed test files |
| `cd apps/backend && npx vitest run src/modules/health src/nest src/shared/config src/shared/observability`                   | Pass — 18 files / 167 tests                                                                                                               |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/nest/audio-health-parity.test.ts` | Pass — 1 file / 14 tests (real test DB available)                                                                                         |
| `npm run format:check:changed` (`npx prettier --write` on touched files)                                                     | Pass — 19 changed files vs HEAD, 17 checked, 2 skipped as ignored/unknown (`.env.example`, `railway.toml`)                                |
| `npm run build`                                                                                                              | Pass — backend `tsc -p tsconfig.build.json`, frontend `tsc -b && vite build`, shared-utils build                                          |
| `npm run check:module-boundaries`                                                                                            | Pass — 0 violations, naming guard clean                                                                                                   |

## Status

- Commits: `feat(story-33-3): split live/ready health + cached Gemini check` —
  `modules/health/services/{health.service.ts,gemini-health.monitor.ts}` (parallel 2 s redis/DB/GCS
  checks + low-frequency cached Gemini monitor), rewritten
  `modules/health/nest/health-nest.controller.ts` (`/v1/live`, `/v1/ready`, legacy `/v1/health`) +
  `modules/health/nest/health.module.ts` (SharedModule + PrismaClient/GCSClient/GeminiService + Redis singleton; no
  AudioModule import), additive `logger.event()` for the `gemini_health_check` line, config
  `observability.geminiCheckIntervalMs` + `.env.example` (`GEMINI_CHECK_INTERVAL_MS`,
  `HEALTH_PROBE_EXTERNAL`), `railway.toml` `healthcheckPath = "/api/v1/live"`, `pr-smoke.mjs`
  `/api/v1/live` 200 assert, `openapi.yaml` `/v1/live` + `/v1/ready` (+ `/v1/health` descriptions),
  health/config/logger/controller/monitor unit tests and the `audio-health-parity` integration
  health block.
- Not done / limitations: `/metrics` and alerting land in 33-4/33-5; `health.md`, `deployment.md`,
  `caching-patterns.md`, `secret-inventory.md` and `env-isolation.md` updates land in 33-9.
  Before the first monitor check lands, `/ready` reports `gemini: { ok: false, checkedAt: null,
ageSeconds: null, stale: true }` and legacy `services.gemini` is `false` (per D10). `stale` is
  true when the last check is older than two intervals (a missed cadence). `/ready` and `/health`
  checks log nothing per failure to avoid probe log spam; the response body is the signal.
