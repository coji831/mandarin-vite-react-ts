---
purpose: "Story 34-2 — AiFeatureFlag model, additive migration, FeatureFlagStore with 30 s cache and the ai.* flag defaults"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-2: Server-Side Flag Store

**Status:** planned

## Requirement

**As a** backend engineer, **I want** a DB-backed flag store with typed defaults, **so that** quota
numbers, the $10 breaker, alert thresholds, routing and cost rates are tunable without a deploy.

The table may start empty: a missing row returns the built-in default (D6).

### Acceptance criteria

- [ ] `apps/backend/prisma/schema.prisma` adds `model AiFeatureFlag` (`key String @id`, `value Json`,
      `updatedAt DateTime @updatedAt`, `createdAt DateTime @default(now())`) + hand-written additive
      migration `20261218000000_add_ai_feature_flag` (`CREATE TABLE "AiFeatureFlag"`, commented
      reversal). _Verify: static migration assertion test; `npx prisma validate` + `generate`._
- [ ] `modules/ai/services/feature-flag.store.ts`: `FeatureFlagStore.get<T>(key)`, `set(key, value)`,
      `snapshot()` — DB → 30 s in-memory cache → built-in default; per-key Zod validation; missing row
      → default; invalid DB value → log + default. _Verify: unit tests (defaults, cache TTL with fake
      timers, invalid-value fallback, schema rejections)._
- [ ] `ai-flag-defaults.ts` seeds the `ai.*` keys of the README's flag table (quota numbers, $10
      breaker, 80 % / 2× alerts, routing, cost rates, retention months, kill switch); the provider map
      resolves to `config.gemini.model` / `config.gemini.qualityModel`. _Verify: defaults test._
- [ ] `AiModule` registered in `app.module.ts` (`useFactory` providers); `modules/ai/types` +
      `schemas` + `repositories` folders created. _Verify: module wiring test; `npm run check:module-boundaries`._

### Rules

- Missing row → default; the table may start empty. Invalid value → log + default (fail-open).
- No HTTP route mutates flags in v1 (the admin console is epic 48); flag changes are DB/script only.
- `shared/**` must not import `modules/**`; module name is `modules/ai` (never a provider name).
- `zod` is already a backend dependency — no `package.json` change; never run `prisma migrate reset`.

## Verification

| Command                                           | Result       |
| ------------------------------------------------- | ------------ |
| `npm run typecheck --workspace=@mandarin/backend` | TBD at close |
| `npm test` (changed)                              | TBD at close |
| `npm run check:module-boundaries`                 | TBD at close |
| `cd apps/backend && npx prisma validate`          | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: flag store only; the counters, writer and gateway that read these keys land
  in 34-3 … 34-11.
