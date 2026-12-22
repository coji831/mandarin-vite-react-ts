---
purpose: "Story 47-10: reports page at /admin/telemetry (archetype reports) composing PageShell, PageHeader, PageStack and PageGrid, with a page-inventory entry."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-10: Reports page at /admin/telemetry

**Status:** planned

## Requirement

**As an** admin, **I want** an internal metrics page with tables and tiles, **so that** I can read the KPIs without a console.

Route `/admin/telemetry`, constant `admin_telemetry_kpis` in `apps/frontend/src/shared/constants/paths.ts` (added here). Archetype `reports`. Composes `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`. Components per the epic README design note: `DataTable` (spine), `Skeleton` for tiles, `Empty`, `Alert`, `Badge`. Guest caption "Registered learners only; guest activity is not counted", shown only to signed-in admins.

### Acceptance criteria

- [ ] Page renders at `/admin/telemetry` using the archetype chain above.
- [ ] Each table uses `DataTable` with a caption; loading shows its spinner; KPI tiles show `Skeleton`.
- [ ] Error, empty and insufficient states render per the design note.
- [ ] `.github/page-inventory.json` entry added in this story.

### Rules

- No hardcoded colour, spacing, font size or `z-index`; every value reads `var(--token)`.
- Spine components are imported from `@coji831/spine-react` at the call site, not re-exported.
- No page-scoped `max-width` or page grid in page CSS.
- No chart in v1.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run check:page-inventory` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
