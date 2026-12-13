---
purpose: "Implementation record for story 27.9 — the as-built epic record and the verification artifact"
status: planned
last-verified: 2026-12-13
type: story
---

# Implementation 27-9: Docs and Verification Artifact

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-9-docs-and-verification-artifact.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-9-docs-and-verification-artifact.md)
> **Last Updated:** December 13, 2026
> **Status:** Planned

## Technical Scope

Closes the epic's evidence: the migration shape, the count arithmetic, the seed counts and the parity output,
each with the command or query that produced it.

**Files:**

- `verification-artifacts/epic-27-lexical-mastery-spine.md` — **NEW** (gitignored)
- `docs/issue-implementation/epic-27-lexical-mastery-spine/README.md` — update: gate table, decisions, as-built deltas
- The nine story implementation docs — update: status, dates, key commits, challenges
- `docs/business-requirements/epic-27-lexical-mastery-spine/*` — update: AC boxes ticked against shipped code, statuses, PR

## Implementation Details

Not yet implemented. The artifact's required readings:

| Reading                    | Produced by                                                   |
| -------------------------- | ------------------------------------------------------------- |
| Migration up/down          | `prisma migrate deploy` on a scratch DB; recorded reversal (`migrate reset` or down SQL) |
| Empty drift                | `prisma migrate diff --from-migrations --to-schema-datamodel` + a shadow database          |
| `NULLS NOT DISTINCT` proof | the duplicate-`null` test                                      |
| Duplicate split            | the generator test + a query on `WordHskLevel`                 |
| Syllabus arithmetic        | the count module's per-band test                               |
| Character labels           | a per-level `groupBy` query                                    |
| 100-flag assertion         | the seed test                                                  |
| Idempotency                | a second seed run reporting zero writes                        |
| Parity output              | the parity test's run log                                      |

## Architecture Integration

This story consumes every other story's output. It changes no production code; it exists so the next epic
reads one file instead of re-running the pipeline.

## Technical Challenges & Solutions

None of note — not yet implemented.

### Doc Truth-Check

- [ ] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim)
- [ ] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [ ] Data source (static JSON vs Postgres/API) matches the backing service/repository code
- [ ] All relative markdown links resolve
- [ ] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

No new tests. The gate reading is Tier 2 at epic close plus `backend-audit`; the artifact records the outputs
rather than re-running them at review time.
