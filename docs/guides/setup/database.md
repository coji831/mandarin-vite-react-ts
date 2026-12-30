---
purpose: Comprehensive PostgreSQL and Prisma setup for local development and production
status: active
last-verified: 2026-12-23
type: guide
audience: backend
---

# Database Setup Guide

**Last Updated:** December 22, 2026  
**Purpose:** Comprehensive PostgreSQL and Prisma setup for local development and production  
**Audience:** Backend developers and DevOps engineers setting up the database layer

> **When to read this:** When setting up a database for local development, adding database migrations, troubleshooting connection issues, or preparing a production database deployment.

---

## Quick Start (5 minutes)

**Choose your database option:**

### Option 1: Local PostgreSQL (Recommended for Development)

**macOS (Homebrew):**

```bash
brew install postgresql@15
brew services start postgresql@15
createdb mandarin_dev
```

**Windows:**

```powershell
# Download and install from https://www.postgresql.org/download/windows/
# Create database using pgAdmin or command line
createdb -U postgres mandarin_dev
```

**Linux (Ubuntu/Debian):**

```bash
sudo apt-get install postgresql-15
sudo systemctl start postgresql
sudo createdb -U postgres mandarin_dev
```

**Configure `.env.local`:**

```env
DATABASE_URL="postgresql://localhost:5432/mandarin_dev?schema=public"
```

### Option 2: Prisma Cloud Database (No Installation)

Fastest way to get started:

```bash
cd apps/backend
npx create-db
```

This creates a free Prisma PostgreSQL database and auto-configures `DATABASE_URL`.

### Option 3: Neon (Serverless PostgreSQL)

1. Sign up at https://neon.tech
2. Create project
3. Get connection string from Neon Dashboard → Connection Details
4. Add to `.env.local` as `DATABASE_URL` with `sslmode=require`:

```env
DATABASE_URL="postgresql://pg.neon.tech/mandarin_dev?sslmode=require"
```

---

## Migration & Seeding

### Run Migrations

```bash
cd apps/backend

# Create and apply migration (development)
npm run db:migrate

# Apply pending migrations (production)
npm run db:migrate:deploy

# Push schema without migration (dev only)
npm run db:push
```

### Database Schema

Migrations create:

- **users** — User accounts, authentication
- **progress** — Vocabulary learning progress tracking
- **vocabulary_word** — Individual Mandarin words
- **category** — Thematic categories (food, business, etc.)
- **vocabulary_list** — User-created or predefined word lists
- **word_category** — Many-to-many: words ↔ categories
- **word_list** — Many-to-many: words ↔ lists

**View schema:** `apps/backend/prisma/schema.prisma`

### Load Vocabulary Data (Optional)

Populate vocabulary database from CSV:

```bash
cd apps/backend

# Clean existing data (if any)
npm run migrate:clean

# Load 500 HSK 3.0 Band 1 words
npm run migrate:vocab

# Load thematic categories
npm run migrate:categories

# Check migration progress
node scripts/check-migration-progress.js
```

**Result:**

- 500+ vocabulary words
- 7+ thematic categories
- Properly linked word-category relationships

---

## Prisma Client

### Generate Client

```bash
cd apps/backend
npm run db:generate
```

### Usage

**File:** `apps/backend/src/infrastructure/database/prismaClient.js`

```typescript
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

// Usage in services
export async function getUser(id: string) {
  return prisma.user.findUnique({ where: { id } });
}
```

### Schema Management

**File:** `apps/backend/prisma/schema.prisma`

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id        String  @id @default(cuid())
  email     String  @unique
  password  String
  createdAt DateTime @default(now())
  progress  Progress[]
}

model Progress {
  id       String  @id @default(cuid())
  userId   String
  wordId   String
  correct  Int     @default(0)
  incorrect Int    @default(0)
  user     User    @relation(fields: [userId], references: [id])
}
```

---

## Development Workflow

### Create New Migration

When you modify `schema.prisma`:

```bash
# Specify migration name
npx prisma migrate dev --name add_user_email

# Creates:
# - Migration file in prisma/migrations/
# - Updates database schema
# - Regenerates Prisma Client
```

### ⚠️ Migration Rule: Never Bypass the Migration System

**The problem:** Editing `schema.prisma` and then running `npx prisma db push` updates the database but **does not create a migration file**. The migration history becomes out of sync — a fresh deployment using `prisma migrate deploy` will miss those schema changes, causing runtime errors.

**The rule:** After every schema edit, always create a migration:

```bash
npx prisma migrate dev --name <short-description>
```

**Never** use `prisma db push` as a replacement for migrations. `db push` is only acceptable for:

- Rapid prototyping during early development (pre-initial migration)
- Temporary evaluation of schema ideas you plan to discard

**Naming convention:** Use kebab-case with the story/epic reference:

```bash
# Good: describes the change
npx prisma migrate dev --name add-review-item-display-fields

# Good: includes story reference for traceability
npx prisma migrate dev --name story-18-6-add-review-item-fields

# Bad: too vague
npx prisma migrate dev --name update-schema
```

**If you accidentally used `db push`** and need to fix the gap:

1. Check what's missing: `npx prisma migrate diff --from-config-datasource --to-schema`
2. Register the schema as-is without reapplying (if the DB already has the columns):
   ```bash
   npx prisma migrate dev --name describe-the-change --skip-generate
   ```
   Or if that fails, use `prisma migrate resolve`:
   ```bash
   npx prisma migrate resolve --applied <migration-name>
   ```
3. Verify: `npx prisma migrate status` should show "Database schema is up to date!"

**Before committing:** Always run:

```bash
npx prisma migrate status
npx prisma db push --dry-run  # confirms no drift
```

Migration files (`prisma/migrations/*/migration.sql`) **must** be committed to the repository. They are the source of truth for production deployments.

### Reset Database (Development Only)

```bash
# ⚠️ WARNING: Deletes all data
npx prisma migrate reset

# Equivalent to:
# 1. Drop database
# 2. Create fresh database
# 3. Run all migrations
# 4. Run seed script (if exists)
```

`npx prisma migrate reset` drops the database that `DATABASE_URL` points to. Never run it against the dev branch. During an integration run, `tests/setup.ts` copies `TEST_DATABASE_URL` into `DATABASE_URL`, so the writes go to the Neon `test` branch (see [Test Database](#test-database-neon-branch-test)). To clean that branch, reset it from dev in the Neon console instead.

### View Database

**Using Prisma Studio (GUI):**

```bash
npx prisma studio
# Opens http://localhost:5555 with database explorer
```

**Using `psql` (command line):**

```bash
# Connect to database
psql -U postgres -d mandarin_dev

# Common commands
\dt              # List tables
\d users         # Describe users table
SELECT * FROM users;  # Query data
\q              # Quit
```

---

## Local database, one command

```bash
npm run db:local          # start, migrate, seed, rebuild the audit accounts
npm run db:local -- off   # go back to .env.local
npm run db:local -- down  # stop the containers and delete their data
```

Needs Docker. It runs the Postgres and Redis images CI uses (`compose.db.yaml`, ports 5434 and 6380) and
writes `.env.db.local`, which the backend, Prisma and the tests load before `.env.local`. While that file
exists, a command with nothing set reaches only this machine, including `npm run test:integration` (database
`app_test`). `npm run env:doctor` prints which database a command would reach.

---

## Test Database (Neon branch `test`)

Integration tests (`npm run test:integration`, run in `apps/backend`) write to a separate, disposable Neon branch named `test`. `dev` is branched from `main` and `test` from `dev`, all in the Neon project `pinyin-pal-nonprod`. `main` is staging's database: never point a local variable at it. Integration runs never target the dev branch, staging or production.

### Setup (once per machine)

1. In the Neon project `pinyin-pal-nonprod`, confirm the `dev` and `test` branches exist. Copy the pooled URL of `dev` into `DATABASE_URL`.
2. Copy the pooled connection URL of the `test` branch into `TEST_DATABASE_URL` in the root `.env.local`. The variable names are listed in `.env.example`.
3. Leave `DATABASE_URL` on dev. The two values must name different databases: `tests/setup.ts` and the script guard both compare the parsed targets and refuse when they name one database (see `scripts/database/test-database-target.ts`).
4. Apply migrations to the test branch: `npm run db:test:migrate` (in `apps/backend`).

### Commands (in `apps/backend`)

- `npm run db:test:migrate` runs `prisma migrate deploy` against `TEST_DATABASE_URL` only (`scripts/database/migrate-test-db.ts`). It refuses when the variable is unset or names the same database as `DATABASE_URL` (same Neon endpoint id, pooled or direct, or the same host, port and database name), and it does not print the URL.
- `npm run db:test:run -- <script>` runs one backend script in a child process whose `DATABASE_URL` is `TEST_DATABASE_URL`. It sets the marker `PINYINPAL_TEST_DB_WRAPPER=1`. The row-writing scripts (`scripts/verify/kpi-volume-harness.ts`, `scripts/dev/seed-srs-fit-fixtures.ts`) refuse unless the marker is set and `DATABASE_URL` names the test database, so a direct `npx tsx` run of either script refuses before any database call.
- `npm run test:integration` runs the integration folder against the test branch. Set `RUN_DB_WRITE_TESTS=1` (the template sets it) to run the seven suites that write rows. Without it those suites skip, and the rest still run. `tests/integration/helpers/db.ts` refuses when `DATABASE_URL` is set and names a different database than `TEST_DATABASE_URL`, so a run started without the integration config's binding fails before any query.
- `scripts/dev/fit-srs-params.ts` is the one ops exception: it writes `UserSrsParams` to the configured database and has no test-database guard, by design (the scheduled ops run). Ops runs it only, with `DATABASE_URL` set explicitly in the process environment and `NODE_ENV=production`, as the script header describes. Nobody else runs it against a shared database. To rehearse it, use the wrapper on the test branch only: `npm run db:test:run -- scripts/dev/fit-srs-params.ts`.

### Reset when the branch drifts

The integration suites write rows, so the `test` branch accumulates data over time. To reset it:

1. In the Neon console, reset the `test` branch from its parent, `dev`. This is an owner action.
2. Run `npm run db:test:migrate` in `apps/backend`, so migrations newer than the parent are applied.
3. Run `RUN_DB_WRITE_TESTS=1 npm run test:integration` again.

### Never point `TEST_DATABASE_URL` at dev

`TEST_DATABASE_URL` must be the endpoint of the Neon `test` branch. The guards in `tests/setup.ts` and `scripts/database/test-database-target.ts` compare it with `DATABASE_URL`, not with a branch name: they refuse only when the two URLs name one database (same Neon endpoint id, or the same host, port and database name). They cannot verify the branch name. A URL that points at dev passes the guard if `DATABASE_URL` names something else. Check the branch name in the Neon console before you paste the URL.

## Environment Variables

### Required for Development

```env
# .env.local (project root)
DATABASE_URL=postgresql://localhost:5432/mandarin_dev?schema=public
# Only for integration tests: the Neon 'test' branch (see Test Database above)
TEST_DATABASE_URL=postgresql://ep-test-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```

### Format

**Local PostgreSQL:**

```
postgresql://host:port/database?schema=public
```

**Neon:**

```
postgresql://pg.neon.tech/mandarin_dev?sslmode=require
```

**Neon:**

```
postgresql://pg.neon.tech/database?schema=public&sslmode=require
```

**Connection Pooling (Production):**

```
# Neon with connection pooling
postgresql://pg.neon.tech/mandarin_dev?sslmode=require&pool=1
```

---

## Production Deployment

### Deployed environments

Each environment has its own database (Neon for production and staging, Railway Postgres for previews),
set as `DATABASE_URL` on the Railway service. Railway runs
`npm run db:migrate:deploy --workspace=@mandarin/backend` before each start. See the
[Deployment Guide](../operations/deployment.md).

### Database Backups

**Neon:** Automatic daily backups with point-in-time recovery (7-day retention)

**Railway:** Configure point-in-time recovery in PostgreSQL settings

**Manual Backup:**

```bash
# Export database
pg_dump -U postgres mandarin_dev > backup.sql

# Import backup
psql -U postgres mandarin_dev < backup.sql
```

---

## Troubleshooting

### Connection Refused

**Error:** `ECONNREFUSED localhost:5432`

**Solutions:**

1. Verify PostgreSQL is running

   ```bash
   # macOS
   brew services list | grep postgres

   # Linux
   sudo systemctl status postgresql
   ```

2. Check `DATABASE_URL` format
3. Verify credentials and port number

### "Relation does not exist"

**Error:** `relation "users" does not exist`

**Solution:** Migrations not applied

```bash
# Check migration status
npx prisma migrate status

# Apply pending migrations
npx prisma migrate dev
```

### Connection Timeout (Production)

**Cause:** Connection pool exhausted or database unreachable

**Solutions:**

1. Increase connection pool size in `DATABASE_URL`
2. Enable connection pooling (Neon pooler or PgBouncer)
3. Check database firewall rules
4. Verify backend can reach database (network/VPN)

### Schema Drift

**Error:** Database schema doesn't match Prisma schema

**Solution:**

```bash
# Push current schema (dev only)
npx prisma db push

# Or create migration
npx prisma migrate dev
```

---

## Best Practices

### Connection Pooling

For production, use connection pooling to limit concurrent connections:

```env
# Neon with connection pooling
DATABASE_URL=postgresql://pg.neon.tech/db?sslmode=require

# Connection pool settings
# Neon default: 100 connections (scales automatically)
# Increase in Neon Dashboard → Connection Details
```

### Prisma Client Lifecycle

**Single Instance (Recommended):**

```typescript
// infrastructure/database/prismaClient.js
export const prisma = new PrismaClient();

// Use throughout app
import { prisma } from "@/infrastructure/database/prismaClient";

const users = await prisma.user.findMany();
```

**Cleanup:**

```typescript
// app.listen(...) → on shutdown:
await prisma.$disconnect();
```

### Data Validation

Validate before inserting into database:

```typescript
import { z } from "zod";

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function createUser(input) {
  const data = createUserSchema.parse(input); // Throws if invalid
  return prisma.user.create({ data });
}
```

### Query Optimization

- Use `select` to fetch only needed fields
- Index frequently filtered columns
- Avoid N+1 queries (use `include` or batch queries)

```typescript
// ❌ N+1 query
const users = await prisma.user.findMany();
for (const user of users) {
  const progress = await prisma.progress.findMany({ where: { userId: user.id } });
}

// ✅ Optimized
const users = await prisma.user.findMany({
  include: { progress: true },
});
```

---

## Database Scripts

### Available Commands

```bash
cd apps/backend

# Generate Prisma Client
npm run db:generate

# Create and apply migration
npm run db:migrate

# Apply pending migrations (production)
npm run db:migrate:deploy

# Push schema without migration
npm run db:push

# Reset database (dev only)
npm run db:reset

# Open Prisma Studio
npm run db:studio

# Load vocabulary data
npm run migrate:vocab

# Load categories
npm run migrate:categories

# Clean vocabulary data
npm run migrate:clean

# Check migration progress
node scripts/check-migration-progress.js
```

---

## Reference

### Files

- **Schema:** `apps/backend/prisma/schema.prisma`
- **Migrations:** `apps/backend/prisma/migrations/`
- **Client:** `apps/backend/src/infrastructure/database/prismaClient.js`
- **Backend README:** `apps/backend/README.md`
- **Backend Database Doc:** `apps/backend/DATABASE.md`

### Related Guides

- [Backend Development Guide](./backend-development.md) — Server setup, services, middleware
- [Environment Setup Guide](../getting-started/environment-setup.md) — Environment variables
- [Backend Testing Guide](../testing/backend.md) — Database testing patterns
- [Troubleshooting Guide](../operations/troubleshooting.md) — Database connection errors

### External Resources

- [PostgreSQL Official](https://www.postgresql.org/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Neon Documentation](https://neon.tech/docs/introduction)

---

## Verification

Confirm your database setup is working:

```bash
cd apps/backend

# 1. Check Prisma can connect to the database
npx prisma db push
# Expected: "Your database is now in sync with your Prisma schema."

# 2. Open Prisma Studio to browse data
npx prisma studio
# Expected: Opens http://localhost:5555 with database explorer
```

**Expected result:** Prisma connects successfully, and Prisma Studio shows your database tables.

---

**Last Updated:** June 3, 2026
