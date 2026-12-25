---
purpose: "How the system's infrastructure services work together — dependencies, data flow, and ops tasks"
status: active
last-verified: 2026-12-25
type: guide
audience: devops
---

# Infrastructure Overview

**Last Updated:** December 25, 2026
**Purpose:** How the system's infrastructure services work together — dependencies, data flow, and ops tasks
**Audience:** DevOps engineers and developers managing infrastructure changes

> **Also see:**
>
> - [Deployment Guide](./deployment.md) — step-by-step deploy walkthrough
> - [Environment Setup](../getting-started/environment-setup.md) — env var catalog
> - [Database Setup](../setup/database.md) — Prisma migrations, connection pooling
> - [Redis Setup](../setup/redis.md) — Redis configuration and troubleshooting

---

## Service Dependency Map

### Logical Architecture (What the System Needs)

```
┌──────────┐     HTTPS     ┌──────────────────────────────────────┐
│ Frontend │──────────────▶│            Backend                    │
│ (SPA)    │               │  ┌──────────┐  ┌──── SQL DB ───────┐ │
└──────────┘               │  │ Express   │  │ • Users, progress │ │
                           │  │ Server    │──│ • Quiz sessions   │ │
                           │  │ port 3001 │  │ • Gamification    │ │
                           │  └─────┬─────┘  └───────────────────┘ │
                           │        │                              │
                           │        ├───────── KV Cache ──────────┐│
                           │        │  • TTS audio (24h TTL)      ││
                           │        │  • AI feedback (24h TTL)    ││
                           │        │  • Quiz sessions (24h)      ││
                           │        │  • Due words (5min TTL)     ││
                           │        │  (optional — fail-open)     ││
                           │        └─────────────────────────────┘│
                           │        │                              │
                           │        ├── Ext. APIs ────────────────┐│
                           │        │  • TTS (audio generation)   ││
                           │        │  • LLM (text gen/AI)        ││
                           │        └─────────────────────────────┘│
                           │        │                              │
                           │        └── Blob Storage ─────────────┐│
                           │           • Cached audio/assets      ││
                           │           (via GcsFileStore)         ││
                           └──────────────────────────────────────┘
```

### Current Concrete Implementation

| Logical Role     | Current Provider     | Config Source                   |
| ---------------- | -------------------- | ------------------------------- |
| Web and API host | Railway, one service | Railway dashboard, `Dockerfile` |
| SQL Database     | Neon PostgreSQL      | `DATABASE_URL` (Prisma ORM)     |
| KV Cache         | Upstash Redis        | `REDIS_URL`                     |
| Blob Storage     | Google Cloud Storage | `GCS_BUCKET_NAME` + credentials |
| TTS API          | Google Cloud TTS     | `GOOGLE_TTS_CREDENTIALS_RAW`    |
| LLM / AI         | Google Gemini        | `GEMINI_API_KEY`                |

**Data Flow:**

1. Frontend → HTTPS → Backend (Express)
2. Backend → Prisma ORM → Any SQL database (currently PostgreSQL)
3. Backend → Redis (optional, fail-open)
4. Backend → External APIs (lazy-init, fail only on use)
5. Backend → Blob Storage (via `GcsFileStore` / `StorageFactory`)

### Local Development vs Cloud Deployment

| Aspect   | Local                                      | Cloud                     |
| -------- | ------------------------------------------ | ------------------------- |
| Database | `DATABASE_URL` in `.env.local`, or compose | Neon, set in Railway      |
| Redis    | optional (cache becomes a no-op)           | Upstash                   |
| Env file | `.env.local` at project root               | Railway service variables |

---

## Multi-Storage & Multi-Cache Architecture

The backend supports multiple storage and cache endpoints through factory patterns — each module gets its own instance, not a shared singleton.

### Storage (`StorageFactory`)

Each module that needs blob storage creates its own `GcsFileStore` via `StorageFactory` in `container.js`:

```js
const ttsStorage = StorageFactory.create("tts", { bucket: config.gcsBucket });
const examplesStorage = StorageFactory.create("examples", { bucket: config.gcsBucket });
const vocabularyStorage = StorageFactory.create("vocabulary", { bucket: config.gcsBucket });
```

**What this enables:**

| Scenario                         | How                                                      |
| -------------------------------- | -------------------------------------------------------- |
| Same bucket, different prefix    | Instances auto-namespace under module name               |
| Different buckets per module     | Pass `{ bucket: "other-bucket" }` per call               |
| Different storage backend        | Swap `GcsFileStore` implementation behind same interface |
| Future: per-use-case GCS buckets | Each factory call can point to dedicated bucket          |

### Cache (`CacheFactory`)

Cache instances are created with `CacheFactory.create(name, options)`:

```js
const cache = await CacheFactory.create("default");
const analyticsCache = await CacheFactory.create("analytics", { enabled: false });
```

**What this enables:**

| Scenario                   | How                                                        |
| -------------------------- | ---------------------------------------------------------- |
| Multi-namespace caching    | Each instance gets its own Redis key prefix (`mandarin:*`) |
| Selective disabling        | Pass `{ enabled: false }` per-instance                     |
| Separate Redis connections | Each instance could use different Redis if needed          |
| No-op fallback             | `CacheService` silently no-ops when Redis is unavailable   |

### Current Cache Usage by Module

| Module        | Cache Instance                   | Key Pattern                     | TTL  |
| ------------- | -------------------------------- | ------------------------------- | ---- |
| TTS           | `CacheFactory.create("default")` | `tts:{sha256(text+voice)}`      | 24h  |
| AI Feedback   | `withCache()` wrapper            | `ai_feedback:{wordId}:{answer}` | 24h  |
| Quiz Sessions | Quiz module's Redis              | `quiz_session:{userId}`         | 24h  |
| Due Words     | `withCache()` wrapper            | `due_words:{userId}`            | 5min |

---

## Terraform Quick Reference

`infra/` creates the Google projects, buckets, service accounts, budgets and Neon projects. Railway and
Redis are managed by hand. See [infra/README.md](../../../infra/README.md). The `terraform/` folder belongs
to the old setup: do not apply it.

---

## Database Migrations Quick Reference

> **Full guide:** [Database Setup Guide](../setup/database.md)

Migrations live in `apps/backend/prisma/migrations`. Deployed environments run
`npm run db:migrate:deploy --workspace=@mandarin/backend` as Railway's pre-deploy command.

---

## CI/CD Workflows

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`: format, lint, typecheck, commit
messages, build, tests, database tests against a fresh Postgres and Redis, and an image build with a
sign-in check. It deploys nothing; see the [Deployment Guide](./deployment.md).

---

## Dependency Updates

```bash
# Audit
npm audit

# Update a single package
npm install --workspace=@mandarin/backend some-package@^2.0.0

# Test thoroughly after updating
npm run build && npm test
```

# Commit & push

git add package-lock.json
git commit -m "deps(scope): upgrade <package> to v<version>"

````

**Keep aligned:** typescript, vitest, shared packages same version across workspaces

**Checklist:** ✓ Changelog reviewed ✓ Tests pass ✓ Security audit clean ✓ Workspaces aligned

---

## Documentation Reference

When infrastructure changes are made, update corresponding documentation:

| Change Type        | Documentation to Update                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| New cloud resource | [Deployment Guide](deployment.md), [Environment Setup Guide](../getting-started/environment-setup.md)     |
| Database schema    | Prisma schema comments, migration files, affected story/epic docs                                         |
| Deployment process | [Deployment Guide](deployment.md)                                                  |
| New env variable   | [Environment Setup Guide](../getting-started/environment-setup.md), `.env.example`                        |
| CI/CD workflow     | [Workflow](../operations/workflow.md) (Step 4), GitHub Actions inline comments                            |
| Tooling config     | [tooling-standards.md](../setup/tooling-standards.md), [Frontend Conventions](../conventions/frontend.md) |

---

## Deployment Quick Reference

```bash
railway up                                   # deploy the linked environment (see the Deployment Guide)
node apps/backend/scripts/pr-smoke.mjs <URL> # verify it
npm run db:migrate:deploy --workspace=@mandarin/backend
```

---

## Key Resources

- [Terraform Documentation](https://www.terraform.io/docs)
- [Prisma Migration Docs](https://www.prisma.io/docs/orm/prisma-migrate/understand-prisma-migrate)
- [Railway Documentation](https://railway.app/docs)
- [npm Workspaces](https://docs.npmjs.com/cli/v7/using-npm/workspaces)
- [GitHub Actions](https://docs.github.com/en/actions)
````
