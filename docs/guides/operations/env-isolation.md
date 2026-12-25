---
purpose: "What each pinyin-pal environment owns and what previews share"
status: active
last-verified: 2026-12-25
type: guide
---

# Environment Isolation

| Resource        | Production             | Staging                   | Preview and PR environments               |
| --------------- | ---------------------- | ------------------------- | ----------------------------------------- |
| Railway project | `pinyin-pal-prod`      | `pinyin-pal-nonprod`      | `pinyin-pal-nonprod`                      |
| Google project  | `pinyin-pal-prod`      | `pinyin-pal-nonprod`      | shared with staging                       |
| Database        | Neon `pinyin-pal-prod` | Neon `pinyin-pal-nonprod` | own Railway Postgres, one per environment |
| Redis (Upstash) | `pinyin-pal-prod`      | `pinyin-pal-nonprod`      | shared with staging, own key prefix       |
| Bucket          | `pinyin-pal-prod-data` | `pinyin-pal-nonprod-data` | shared with staging                       |
| `APP_ENV`       | `production`           | `staging`                 | `preview`                                 |

- Production shares nothing with the other environments.
- A token is rejected when its `env` claim does not match the server's `APP_ENV`.
- A new preview database is empty apart from migrations: seed it if a test needs content.
