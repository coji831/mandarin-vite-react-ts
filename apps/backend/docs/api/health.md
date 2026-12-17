---
purpose: Health endpoints — /api/v1/live (liveness), /api/v1/ready (dependency readiness), and the legacy /api/v1/health alias
status: active
last-verified: 2026-12-17
type: guide
---

# Health Endpoints

The health surface is split into a liveness probe (`/api/v1/live`), a dependency-readiness probe (`/api/v1/ready`), and the legacy 5-key alias (`/api/v1/health`). All three are public (no auth) and excluded from the access log and request metrics. `apps/backend/railway.toml` sets `healthcheckPath = "/api/v1/live"`. Full schemas: [`src/shared/docs/openapi.yaml`](../../src/shared/docs/openapi.yaml).

## GET /api/v1/live

Liveness probe — no dependencies, no `await`s, always **200**. Route `ROUTE_PATTERNS.live` (`/v1/live`, mounted under `/api`).

**Response (200):**

```json
{
  "status": "ok",
  "timestamp": "2026-12-17T12:00:00.000Z",
  "uptime": 1234.56
}
```

## GET /api/v1/ready

Readiness probe — live dependency checks in parallel, 2 s timeout each: `redis` (ioredis `ping`; a null client — cache disabled — counts as ok), `database` (Prisma `SELECT 1`), `ttsCache` (GCS metadata probe `audio/.health-probe`; no TTS vendor call). `gemini` is informational (the cached `GeminiHealthMonitor` status; never gates the status code). Route `ROUTE_PATTERNS.ready`.

**Response (200 — all three checks ok):**

```json
{
  "status": "ready",
  "timestamp": "2026-12-17T12:00:00.000Z",
  "uptime": 1234.56,
  "checks": {
    "redis": { "ok": true, "latencyMs": 3 },
    "database": { "ok": true, "latencyMs": 12 },
    "ttsCache": { "ok": true, "latencyMs": 45 }
  },
  "gemini": {
    "ok": true,
    "checkedAt": "2026-12-17T11:55:00.000Z",
    "ageSeconds": 300,
    "stale": false
  }
}
```

**Response (503 — one or more dependency checks not ok):** the same shape with `"status": "not_ready"` and the failing check(s) carrying `"ok": false`. If readiness evaluation itself throws, the 503 body reports all three checks as `{ "ok": false, "latencyMs": 0 }` and `gemini` as `{ "ok": false, "checkedAt": null, "ageSeconds": null, "stale": true }`.

`gemini.stale` is `true` before the first cached check lands (the monitor runs one non-blocking check at bootstrap, then every `GEMINI_CHECK_INTERVAL_MS`, default 900000 ms, clamped ≥ 60000) or when the last check is older than two intervals.

## GET /api/v1/health (legacy alias)

Legacy 5-key shape preserved, always **200**, with no external/billed call per probe. Route `ROUTE_PATTERNS.health`.

```json
{
  "status": "ok",
  "timestamp": "2026-12-17T12:00:00.000Z",
  "uptime": 1234.56,
  "services": { "gemini": true, "tts": true },
  "cache": { "redis": { "connected": true } }
}
```

- `cache.redis.connected` — live Redis ping (`HealthService.checkRedis`; a null client counts as connected).
- `services.tts` — GCS TTS-cache path metadata probe (`HealthService.checkTtsCache`); not a TTS vendor call.
- `services.gemini` — cached `GeminiHealthMonitor` status (`false` until the first interval check lands).

**Response (500 — response assembly throws):**

```json
{
  "error": "Internal Server Error",
  "code": "HEALTH_CHECK_FAILED",
  "message": "Failed to perform health check"
}
```
