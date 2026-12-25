---
purpose: "Which variables each pinyin-pal environment needs and where each value comes from; names only"
status: active
last-verified: 2026-12-25
type: guide
---

# Secret Inventory

Names only: no value belongs in this repository. Each value is set on the `app` service of its Railway
environment and differs per environment.

| Variable                     | Source                                                    |
| ---------------------------- | --------------------------------------------------------- |
| `DATABASE_URL`               | Neon project, direct (unpooled) connection                |
| `REDIS_URL`                  | Upstash database, `rediss://` address                     |
| `REDIS_KEY_PREFIX`           | chosen per environment                                    |
| `JWT_SECRET`                 | generated                                                 |
| `JWT_REFRESH_SECRET`         | generated, different from `JWT_SECRET`                    |
| `GEMINI_API_KEY`             | authorization key bound to `gemini-service`               |
| `GOOGLE_TTS_CREDENTIALS_RAW` | JSON key of `tts-service`                                 |
| `GCS_CREDENTIALS_RAW`        | JSON key of `storage-service`                             |
| `GCS_BUCKET_NAME`            | `pinyin-pal-<environment>-data`                           |
| `FRONTEND_URL`               | the environment's public origin                           |
| `APP_ENV`                    | `production`, `staging` or `preview`                      |
| `NPM_TOKEN`                  | GitHub token with `read:packages`; used by the build only |

GitHub Actions needs no stored secret for CI: it uses the job's own `GITHUB_TOKEN`. The secrets still on the
repository belong to the old setup.
