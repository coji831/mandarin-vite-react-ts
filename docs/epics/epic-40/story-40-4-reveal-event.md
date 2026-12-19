---
purpose: "Story 40-4 — Pinyin reveal event through the activity writer (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-4: Reveal event through the activity writer

**Status:** planned

## Requirement

**As the** product team, **I want** each Pinyin reveal tap logged as `pinyin_reveal_logged`, **so that** Epic 47 can read the churn-leading indicator.

Epic 32's single writer does the write; this story adds no second path.

### Acceptance criteria

- [ ] `pinyin_reveal_logged` is written through `ActivityService` (`apps/backend/src/modules/activity/services/ActivityService.ts`), the single writer from Epic 32.
- [ ] No new Zod payload is added: the union and the schema already carry it (`packages/shared-types/src/index.ts`, `PinyinRevealLoggedPayload` lines 505-511; `apps/backend/src/modules/activity/schemas/activity-event.schema.ts:234`).
- [ ] One event per reveal tap, with a server-time anchor.

### Rules

- Use the smallest existing write path that accepts the event. Add a route only if none does, and then add it to `ROUTE_PATTERNS` in the same commit.

## Verification

| Command                       | Result            |
| ----------------------------- | ----------------- |
| `npm run test` (apps/backend) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none recorded.
