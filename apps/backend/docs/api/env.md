---
purpose: Environment variables — required (fail-fast) and optional
status: active
last-verified: 2026-12-22
type: guide
---

# Environment Variables

## Required (fail-fast — `validateConfig()` throws at startup)

| Variable                     | Description                                                         |
| ---------------------------- | ------------------------------------------------------------------- |
| `DATABASE_URL`               | Neon Postgres connection string                                     |
| `JWT_ACCESS_SECRET`          | JWT access-token signing secret                                     |
| `JWT_REFRESH_SECRET`         | JWT refresh-token signing secret                                    |
| `GCS_BUCKET_NAME`            | Google Cloud Storage bucket name                                    |
| `GCS_SERVICE_ACCOUNT_JSON`   | Service account JSON for GCS (SA: gcs-storage-service), stringified |
| `TTS_SERVICE_ACCOUNT_JSON`   | Service account JSON for TTS (SA: tts-service), stringified         |
| `GEMINI_API_CREDENTIALS_RAW` | Service account JSON for Gemini (SA: gemini-service), stringified   |

## Optional (safe defaults)

| Variable                          | Default                                            | Description                                                                                                                                    |
| --------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `TEST_DATABASE_URL`               | _(none)_                                           | Integration tests only: the Neon `test` branch URL. `tests/setup.ts` copies it into `DATABASE_URL` for the run and refuses when they are equal |
| `RUN_DB_WRITE_TESTS`              | _(unset)_                                          | `1` runs the integration suites that write rows; unset, they skip                                                                              |
| `PORT`                            | `3001`                                             | Server port                                                                                                                                    |
| `NODE_ENV`                        | `development`                                      | `development` / `production`                                                                                                                   |
| `APP_ORIGIN`                      | `http://localhost:5173`                            | CORS allowed origin                                                                                                                            |
| `REDIS_URL`                       | _disabled_                                         | Redis/Upstash URL (`rediss://` TLS) — enables cache when set                                                                                   |
| `GEMINI_MODEL`                    | `models/gemini-3.1-flash-lite`                     | Gemini model name                                                                                                                              |
| `GEMINI_QUALITY_MODEL`            | `models/gemini-3.1-pro`                            | Quality-task Gemini model (`config.gemini.qualityModel`; the `gemini-3.1-pro` provider id resolves to it; 34-4)                                |
| `GEMINI_ENDPOINT`                 | `https://generativelanguage.googleapis.com/v1beta` | Gemini API endpoint                                                                                                                            |
| `TTS_CACHE_TTL_SECONDS`           | `86400`                                            | TTS cache TTL (seconds)                                                                                                                        |
| `LOG_LEVEL`                       | `info`                                             | Structured JSON log level: `debug`/`info`/`warn`/`error` (invalid → warn once + `info`)                                                        |
| `ACCESS_LOG_ENABLED`              | `true`                                             | `"false"` disables the access-log line (request metrics still record)                                                                          |
| `GEMINI_CHECK_INTERVAL_MS`        | `900000`                                           | Low-frequency Gemini health-check cadence (ms, clamped ≥ `60000`); probes never call Gemini                                                    |
| `HEALTH_PROBE_EXTERNAL_ENABLED`   | `true`                                             | `"false"` makes external health probes return `false` without calling the vendor                                                               |
| `METRICS_TOKEN`                   | _(none)_                                           | Bearer token for `GET /api/v1/metrics` and `GET /api/v1/ai/cost`; unset/empty → 404 (no default secret)                                        |
| `AI_COST_ALERT_INTERVAL_MS`       | `300000`                                           | AI-cost alert evaluator tick (ms, clamped ≥ `60000`; Story 34-10)                                                                              |
| `AI_CALL_RETENTION_INTERVAL_MS`   | `86400000`                                         | `AICallLog` retention timer tick (ms, clamped ≥ `60000`; Story 34-11)                                                                          |
| `ALERT_EVAL_INTERVAL_MS`          | `60000`                                            | Alert evaluator tick (ms, 1000–3600000)                                                                                                        |
| `ALERT_ERROR_RATE_THRESHOLD`      | `0.05`                                             | 5xx fraction over the window that fires `error_rate` ((0, 1])                                                                                  |
| `ALERT_ERROR_RATE_WINDOW_SECONDS` | `300`                                              | `error_rate` window (seconds, 60–900)                                                                                                          |
| `ALERT_ERROR_RATE_MIN_REQUESTS`   | `20`                                               | Minimum requests in the window before `error_rate` can fire (1–100000)                                                                         |
| `ALERT_CONFIRMATIONS`             | `2`                                                | Consecutive failures to fire `redis_connectivity` / `gemini_failure` / `tts_failure` (1–100); one success resolves                             |

> **Full reference:** See [Environment Setup Guide](../../../../docs/guides/getting-started/environment-setup.md) for all variables, defaults, and optional configuration.
