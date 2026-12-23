---
purpose: "Story 48-3 - User.encrypted_pii_profile column (separate from pseudonymous User.id) and a staging seed assertion of zero raw PII"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 48-3: PII column and staging assertion

**Status:** planned

## Requirement

**As a** platform owner, **I want** the staging seed to carry zero raw PII and the encrypted profile to live in its own column, **so that** an admin cannot read decrypted PII and staging data is safe to share.

`User` today is `id`, `email`, `passwordHash`, `displayName` (`apps/backend/prisma/schema.prisma:9-22`). `encrypted_pii_profile` is not in the tree. The seed creates two dev-only test users inside `process.env.NODE_ENV !== "production"` (`apps/backend/prisma/seed.ts:501-516`, `test@example.com` and `demo@example.com`).

### Acceptance criteria

- [ ] `User.encrypted_pii_profile` is added through an additive migration and is separate from `User.id`.
- [ ] The staging seed asserts zero raw PII (email and display name fields are not raw PII in staging; the assertion names the fields it checks).
- [ ] The staging seed test fails on any raw PII value.
- [ ] No admin route reads `encrypted_pii_profile` (checked by the 48-2 matrix).

### Rules

- The assertion runs at staging seed time, not only in unit tests.
- Integration tests run against the disposable `TEST_DATABASE_URL` (the Neon `test` branch; `tests/setup.ts` maps it into `DATABASE_URL`) only.

## Verification

| Command                                                  | Result                  |
| -------------------------------------------------------- | ----------------------- |
| `npm run test:integration --workspace=@mandarin/backend` | planned (disposable DB) |
| `npm run test:full --workspace=@mandarin/backend`        | planned                 |

## Status

- Commits: none yet.
- Not done / limitations: planned. The "raw PII" field list is a decision for this story, recorded in its first commit.
