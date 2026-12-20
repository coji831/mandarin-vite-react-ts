---
purpose: "Story 42-4 — Prisma migration adding ExplainCache and AssistantFeedback"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-4: Prisma migration: ExplainCache and AssistantFeedback

**Status:** planned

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

| Command                                           | Result                                 |
| ------------------------------------------------- | -------------------------------------- |
| `npm run db:migrate` or the repo migration script | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
