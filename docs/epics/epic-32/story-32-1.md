---
purpose: "Story 32-1 — ActivityEvent taxonomy contract (packages/shared-types) + zod backend dependency + strict Zod schemas for the five closed-epic write-surface members"
status: completed
last-verified: 2026-12-17
type: story
---

# Story 32-1: Taxonomy Contract, `zod` Dependency & Closed-Epic Zod Schemas

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the closed 13-member taxonomy, payload types, discriminated
`ActivityEventInput` union and `ActivityEventRecord` in `packages/shared-types`, plus the strict Zod
schema set for the closed-epic members in the backend activity module, **so that** every emitter and
reader imports one dependency-free contract and every write is validated against one schema set.

### Acceptance criteria

- [x] `packages/shared-types/src/index.ts` exports `ACTIVITY_EVENT_TYPES` (`as const`, the 13 README
      members), `ActivityEventType`, `ActivityEventPayloadBase` (optional `experimentId?: string | null`,
      `variant?: string | null`), the 13 per-member payload types, the discriminated
      `ActivityEventInput` union and `ActivityEventRecord` (`ActivityEventInput & { id; userId; createdAt: string }`); package stays dependency-free. _Verify: typecheck + backend contract
      test asserts the 13 names._
- [x] `zod` added to `apps/backend/package.json` only (lockfile updated; not `packages/shared-types`).
      _Verify: `npm ls zod --workspace=@mandarin/backend`._
- [x] `apps/backend/src/modules/activity/schemas/activity-event.schema.ts` exports the strict base
      schema, `.strict()` payload schemas for `account_registered` (base only), `review_rating`,
      `quiz_completed`, `gate_passed`, `track_selected`, and the discriminated union on `type`;
      `experimentId`/`variant` accepted on all five; `responseMs` (optional, non-negative finite)
      accepted on `review_rating`/`quiz_completed` only; unknown `type`, unknown key, and any
      `createdAt`/`timestamp` field rejected. _Verify: `activity-event-schema.test.ts`._

### Rules

- `packages/shared-types` stays dependency-free — Zod lives in the backend writer (BR pre-answer).
- Closed list is exactly 13; never add `track_preference_selected`, `track_switch_intent` (Epic 47
  withdrew them) or `PathTransitionEvent` (Epic 41).
- `account_registered` payload is base-only: the registration timestamp is the record's server
  `createdAt`, never a payload field; no payload schema has a PII key.
- The Zod union is extended to the full list in 32-6 (parity test lands there). No route, no OpenAPI,
  no Prisma change, no `ActivityService` in this story.

## Verification

| Command                                                  | Result                                           |
| -------------------------------------------------------- | ------------------------------------------------ |
| `npm run typecheck --workspace=@mandarin/backend`        | passed                                           |
| `cd apps/backend && npx vitest run src/modules/activity` | passed — 1 file, 17 tests                        |
| `npm run lint --workspace=@mandarin/backend`             | passed                                           |
| `npm ls zod --workspace=@mandarin/backend`               | passed — `zod@3.25.76` under `@mandarin/backend` |
| `npx prettier --check` on touched files                  | passed                                           |
| `npm run check:module-boundaries`                        | passed                                           |

## Status

- Commits: `feat(story-32-1): add activity event taxonomy contract` — closed 13-member taxonomy contract in `packages/shared-types`, `zod@^3.25.76` added to `@mandarin/backend`, strict Zod schemas for the five closed-epic members (`account_registered`, `review_rating`, `quiz_completed`, `gate_passed`, `track_selected`) plus contract tests.
- Not done / limitations: schemas for the 8 taxonomy-only members land in 32-6; persistence in 32-2/32-3.
