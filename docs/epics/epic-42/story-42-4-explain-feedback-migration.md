---
purpose: "Story 42-4 — Prisma migration adding ExplainCache and AssistantFeedback"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 42-4: Prisma migration: ExplainCache and AssistantFeedback

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the explain cache and the feedback rows committed as Prisma models, **so that** the Explain service and the feedback route write and read the same tables.

The cache is a database table, not Redis (D1). The pgvector column already in `schema.prisma` is untouched (D9).

### Acceptance criteria

- [ ] `ExplainCache` exists in `apps/backend/prisma/schema.prisma` keyed by `contentId`, `kind`, `level`, with `body`, `truncated` and timestamps (AC2, AC3).
- [ ] `AssistantFeedback` exists with `explainId`, `userId`, `note`, `createdAt` (AC3).
- [ ] The migration applies cleanly and the existing reserved pgvector column is unchanged.

### Rules

- Schema change in one migration; no column on existing word or grammar tables.
- Guest rows are never written to `AssistantFeedback` (D4).

## Verification

| Command                                                                                         | Result                                                                                                                                         |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prisma validate` (apps/backend)                                                            | pass: "The schema at prisma\schema.prisma is valid"                                                                                            |
| `npx prisma migrate diff --from-schema <HEAD schema> --to-schema prisma/schema.prisma --script` | pass: emits CreateTable ExplainCache, CreateTable AssistantFeedback, the unique and two indexes, and one FK; matches the migration SQL exactly |
| `npx prisma generate` (apps/backend)                                                            | pass: client generated                                                                                                                         |
| `npm run typecheck --workspace=@mandarin/backend`                                               | pass: exit 0                                                                                                                                   |
| `npx prettier --check` on the migration SQL, the schema and this doc                            | pass: all matched files formatted                                                                                                              |
| `npm run format:check`                                                                          | pass: all matched files use Prettier code style                                                                                                |
| `npm run check:commit-message`                                                                  | pass: the subject checked with `--message` follows the template (72-character limit, no trailer)                                               |

Migration folder: `apps/backend/prisma/migrations/20261220140000_add_explain_cache_and_assistant_feedback/`.
`npm run db:migrate` was not run: no local database URL is set in the shell, and the migration was written by hand and checked against the schema offline.
The pgvector reservation on `SrsCardState` and all existing tables are unchanged; the migration is additive only.

## Status

- Commits: explain cache and assistant feedback Prisma models (`ExplainCache`, `AssistantFeedback`, `User.assistantFeedback` back-relation) and the additive migration `20261220140000_add_explain_cache_and_assistant_feedback`.
- Not done / limitations: no local migrate run against a database (no local URL set); `AssistantFeedback.explainId` is a plain reference with no foreign key, since curated explains have no `ExplainCache` row. Repository, service and route are stories 42-5 and 42-6.
- 2026-12-20 (closed): the migration `20261220140000_add_explain_cache_and_assistant_feedback` was NOT applied to the database when this story closed; the verification above ("not applied") was accurate at that time. Before it was applied, explain requests failed with `table public.ExplainCache does not exist`. It was applied on 2026-12-20 with `prisma migrate deploy` to the hosted database `neondb` (Neon, ap-southeast-1); `prisma migrate status` reports the schema up to date. Closed.
