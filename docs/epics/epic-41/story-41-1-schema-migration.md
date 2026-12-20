---
purpose: "Story 41-1 — Schema migration for BridgeQueueItem and PathTransitionEvent (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-1: Schema migration

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the bridge entities committed as Prisma models, **so that** every later story writes and reads the same rows.

The two entities are the persistence seam that Epic 47 reads as a consumer. This story is first in the epic.

### Acceptance criteria

- [ ] `PathTransitionEvent` and `BridgeQueueItem` exist in `apps/backend/prisma/schema.prisma` with the fields listed in the README seam contracts.
- [ ] The migration is produced by `npm run db:generate` then `npm run db:migrate`; no migration SQL is hand-edited.
- [ ] `BridgeQueueItem.tier` is an enum of `tier_1_recognition`, `tier_2_handwriting`, `tier_3_grammar`, `tier_4_unseen_hsk`.
- [ ] `unlock_status` accepts `active`, `locked_pending_recognition`, `completed`.
- [ ] `PathTransitionEvent` has no update path in code (append-only); enforced by the service layer in 41-4.

### Rules

- Prisma protocol: `db:generate`, `db:migrate`. Never edit a generated migration by hand.
- `daily_bridge_cap` is stored on `PathTransitionEvent` with the value 10 (README decision).
- Field names match the binding text exactly (`transition_id`, `bridge_item_id`, and so on).

## Verification

| Command                                              | Result |
| ---------------------------------------------------- | ------ |
| `npm run db:generate` (apps/backend)                 | —      |
| `npm run db:migrate` (apps/backend)                  | —      |
| `npm run typecheck --workspace=@mandarin/backend`    | —      |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
