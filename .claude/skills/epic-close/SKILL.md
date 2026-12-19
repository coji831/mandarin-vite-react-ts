---
name: epic-close
description: "Phase 3 of the lifecycle: closing an epic — the surface-by-surface truth-check, Tier 2 gates, the verification table, and the archive batch runbook."
user-invocable: true
---

# Phase 3 — Close an epic

## The surface table — re-open every surface by name

Open each surface and record its outcome: "verified current" is a result, silence is not.

- `docs/architecture.md`
- `README.md` and `apps/*/README.md`
- `docs/knowledge-base/` (the extracted practice) and `docs/guides/`
- `docs/coverage.md` and the generated `docs/README.md`
- the epic and story docs, close sections boxed
- any `.claude/rules/` rule the epic changed

## The truth-check

- **Endpoints** named in a doc exist, with the method and path the router declares (`ROUTE_PATTERNS` in
  `packages/shared-constants/src/index.js`).
- **Names** (components, hooks, services, scripts) exist in `src/`.
- **Counts** are measured now, never carried forward.
- **The data source** is what the code reads, guest fallback included.
- **Links** resolve, **dates** are current, and any tooling a doc names is the tooling installed.

## Steps

1. **Tier 2 gates** (`quality-gates`); a pre-existing red is matched against
   `docs/guides/testing/known-failures.md` first.
2. **Close metadata is derived from git, never hand-backfilled**: `npm run epic:close` checks the epic
   (`scripts/epic-close.mjs`: no mandatory-field `TBD`, no unticked AC on a completed story); a legacy
   doc is filled by `npm run epic:close:sweep -- --epic NN` (PR number, merge date, key commits). In
   the same commit set the epic file's front-matter to `epic-status: completed` — `npm run epic:ready
   -- NN` reads it to unlock the next epic.
3. **Regenerate the map** (`npm run generate:system-map`) and let `npm run check:system-map` confirm it.
4. **Write the close record** in the epic README — the verification table (gate -> command -> result)
   and the surface table; tick the met AC boxes (`- [x]`; an unmet AC stays `[ ]` beside its deferral
   reason); extract the practice to `docs/knowledge-base/` while it is still true.
5. **Carry-forward goes into the receiving epic's own file**, not only into the close-out.
6. Every count a doc asserts is measured. Raw output goes to `logs/` via `npm run logs:capture`.

## Archive — a batch runbook, not a phase

- Move the pair together: `docs/business-requirements/epic-NN-<slug>/` and its
  `docs/issue-implementation/` mirror both go under `archive/`.
- Archived docs are records: `**/archive/**` is prettier-ignored and exempt from the front-matter
  contract and freshness scan.
- Never delete an epic's record to tidy a listing.
- Regenerate the map after the move and let `check:system-map` pass.

## Exit gate

Tier 2 green (every row pass, or an owner-accepted exception named in the table; gates 11-12 included),
no mandatory-field `TBD`, the verification table and surface table recorded, the README AC boxes
matching the ACs.

Hand off to `ship-pr`.
