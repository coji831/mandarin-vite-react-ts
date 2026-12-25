---
purpose: "How to deploy, verify and roll back pinyin-pal on Railway, and how previews and staging work"
status: active
last-verified: 2026-12-25
type: guide
---

# Deployment Guide

One Docker-capable Node service serves both the API and the built web app. Production is
`https://pinyin-pal.com`. Nothing deploys to staging or production on a push or merge.

## Environments

| Environment | Where                                    | Updated by                      |
| ----------- | ---------------------------------------- | ------------------------------- |
| Local       | `npm run dev`, or `compose.yaml` (image) | you                             |
| Preview     | Railway `pinyin-pal-nonprod`, `preview`  | follows `main`; one per open PR |
| Staging     | Railway `pinyin-pal-nonprod`, `staging`  | `railway up`, by hand           |
| Production  | Railway `pinyin-pal-prod`, `production`  | `railway up`, by hand           |

Each project has one service, `app`. PR environments are copies of `preview`: they have their own
Postgres, and share the non-production Redis (its own key prefix), bucket and keys.

## Backend (Railway)

- Build: Railway's builder on the uploaded source. CI builds the `Dockerfile` separately and starts it.
- Pre-deploy: `npm run db:migrate:deploy --workspace=@mandarin/backend`.
- Healthcheck: `/api/v1/live`.
- The web app is served by the same process from `apps/frontend/dist` (`WEB_DIST_DIR`).

These settings live in the Railway dashboard. `.railway/railway.ts` still describes the old, stopped
project and must not be applied.

## Deploy to staging or production

1. Merge through a pull request with CI green.
2. Export the merged commit to an empty folder, so that no local file is uploaded:

   ```bash
   git archive --format=tar <commit> | tar -x -C <empty-folder>
   ```

3. From that folder, `railway link` to the project and environment, then `railway up`.
4. First deploy of an empty database only: run `npm run db:seed --workspace=@mandarin/backend` inside the
   service. With `NODE_ENV=production` it creates no test users and turns no release flag on.
5. Verify (below).

Migrations run before the new version starts and are not undone by a rollback, so keep them backward
compatible.

## Post-Deployment Verification

```bash
node apps/backend/scripts/pr-smoke.mjs <BASE_URL>
```

It registers a user in the target environment, so delete that user or note it. `/api/v1/health` reports the
`gemini`, `tts` and `redis` booleans; check them, not only the status code.

## Domains

- `pinyin-pal.com` is a custom domain on the production service; DNS is at Name.com.
- `pinyin-pal.online` and `www` redirect to it by a Vercel routing rule (`redirect-online-to-com`).

## Reverse proxies

The server sets `trust proxy` to 1 (`apps/backend/src/nest/configure-app.ts`), which matches one proxy hop.
Per-IP rate limits depend on it; change it if another proxy is put in front.

## Environment Variables

Names and sources: [secret inventory](./secret-inventory.md). Meaning of each:
[environment setup](../getting-started/environment-setup.md). The server checks required settings at start
and refuses to run without them.

## Rollback

- **App:** redeploy the previous deployment in Railway (kept for a limited time on the current plan).
- **Database:** restore in Neon; production keeps 7 days of history.

## The old setup

The earlier Vercel frontend plus Railway backend, and the `terraform/` resources, are stopped. Their data is
kept. `.github/workflows/terraform-apply.yml` is disabled on GitHub.
