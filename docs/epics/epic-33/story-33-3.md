---
purpose: "Story 33-3 — Health split (/api/v1/live, /api/v1/ready, legacy /api/v1/health), low-frequency GeminiHealthMonitor, Railway healthcheckPath repoint"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-3: Health Split, Cached Gemini Check & Railway Probe

**Status:** planned

## Requirement

**As a** maintainer, **I want** `/api/v1/live` (no deps) and `/api/v1/ready` (live dependency checks)
split out of the legacy `/api/v1/health`, with Gemini moved to a low-frequency cached check, **so
that** probes stop billing Gemini and readiness reflects the real dependencies.

### Acceptance criteria

- [ ] `GET /api/v1/live` -> 200 always, no deps, no awaits: `{ status: "ok", timestamp, uptime }`.
      _Verify: `health-nest-controller.test.ts`._
- [ ] `GET /api/v1/ready` -> live checks in parallel, 2 s timeout each: `redis` ping, `database`
      (`prisma.$queryRaw` `SELECT 1`), `ttsCache` (GCS TTS-cache path metadata probe); 200
      `status: "ready"` when all three ok, 503 `status: "not_ready"` otherwise; body
      `{ status, timestamp, uptime, checks: { redis, database, ttsCache } (each { ok, latencyMs }), gemini: { ok, checkedAt, ageSeconds, stale } }`;
      `gemini` is informational and never gates readiness. _Verify: `health.service.test.ts` +
      controller 200/503 matrix._
- [ ] Legacy `GET /api/v1/health` keeps the exact 5-key shape (`status`, `timestamp`, `uptime`,
      `services: { gemini, tts }`, `cache: { redis: { connected } }`) and the 500
      `HEALTH_CHECK_FAILED` branch; values re-sourced with no external call per probe (Gemini =
      cached monitor, `tts` = ttsCache probe, `redis` = live ping); controller reads
      `ROUTE_PATTERNS`. _Verify: `health-nest-controller.test.ts` +
      `tests/integration/nest/audio-health-parity.test.ts` health block._
- [ ] `GeminiHealthMonitor` in the health module (`OnApplicationBootstrap` + `OnModuleDestroy`): one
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

| Command                                           | Result       |
| ------------------------------------------------- | ------------ |
| `npm run typecheck --workspace=@mandarin/backend` | TBD at close |
| `npm run lint`                                    | TBD at close |
| `npm test` (changed)                              | TBD at close |
| `npx prettier --check` on touched files           | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: `/metrics` and alerting land in 33-4/33-5; `health.md` and the operations
  docs update land in 33-9.
