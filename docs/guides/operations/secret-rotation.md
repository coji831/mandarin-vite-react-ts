---
purpose: "How to rotate each pinyin-pal secret without losing service"
status: active
last-verified: 2026-12-25
type: guide
---

# Secret Rotation

Order for any secret: **create the new value, set it in Railway, redeploy, verify, then delete the old one.**
Variables and their sources are in the [secret inventory](./secret-inventory.md).

| Secret                                    | Notes                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| Google JSON keys                          | add a second key on the service account first; delete the local file after |
| Gemini authorization key                  | bound to `gemini-service`; do not create a JSON key for that account       |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | signs every user out                                                       |
| Database password                         | reset in Neon, then update `DATABASE_URL`                                  |
| Redis password                            | reset in Upstash, then update `REDIS_URL`                                  |
| `NPM_TOKEN`                               | only builds need it                                                        |

Google keys are rotated every 90 days. After any rotation run the smoke script from the
[deployment guide](./deployment.md#post-deployment-verification).
