---
purpose: "Story 47-10: reports page at /admin/telemetry (archetype reports) composing PageShell, PageHeader, PageStack and PageGrid, with a page-inventory entry."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-10: Reports page at /admin/telemetry

**Status:** completed

## Requirement

**As an** admin, **I want** an internal metrics page with tables and tiles, **so that** I can read the KPIs without a console.

Route `/admin/telemetry`, constant `admin_telemetry_kpis` in `apps/frontend/src/shared/constants/paths.ts` (added here). Archetype `reports`. Composes `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`. Components per the epic README design note: `DataTable` (spine), `Skeleton` for tiles, `Empty`, `Alert`, `Badge`. Guest caption "Registered learners only; guest activity is not counted", shown only to signed-in admins.

### Acceptance criteria

- [x] Page renders at `/admin/telemetry` using the archetype chain above.
- [x] Each table uses `DataTable` with a caption; loading shows its spinner; KPI tiles show `Skeleton`.
- [x] Error, empty and insufficient states render per the design note.
- [x] `.github/page-inventory.json` entry added in this story.

### Rules

- No hardcoded colour, spacing, font size or `z-index`; every value reads `var(--token)`.
- Spine components are imported from `@coji831/spine-react` at the call site, not re-exported.
- No page-scoped `max-width` or page grid in page CSS.
- No chart in v1.

## Verification

| Command                                                 | Result                                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npx tsc -b` (apps/frontend)                            | pass, no diagnostics                                                                                    |
| `npx vitest run src/features/telemetry src/pages/admin` | pass, 4 files, 23 tests (service, logic, hook, page states)                                             |
| `npm run format:check`                                  | pass, all matched files Prettier-clean                                                                  |
| `npm run lint`                                          | pass, 0 errors; 32 warnings, none in the telemetry or admin files                                       |
| `npm run lint:css --workspace=@mandarin/frontend`       | pass, 0 errors; 6 warnings in pre-existing stylesheets (no CSS authored in this story)                  |
| `npm run build`                                         | pass                                                                                                    |
| `npm test`                                              | pass, 10 + 3 + 1 files, 204 tests                                                                       |
| `npm run test:full`                                     | pass, 322 + 288 + 1 files, 5562 tests (route change)                                                    |
| `npm run check:page-inventory`                          | pass, 32 entries (30 conforms, 2 diverges unchanged)                                                    |
| `npm run design-audit:foundation`                       | pass, 0 page-anatomy, mode/chrome or session findings                                                   |
| `npm run design-audit`                                  | exit 1, 277 errors in 686 findings, none in the telemetry or admin files (pre-existing, not introduced) |
| `npm run check:commit-message`                          | run after the commit (gate 21)                                                                          |

Not run in this story: an axe sweep of the rendered page (a11y floor is covered by the component states and the spine components' own contracts, not by a browser run).

## Status

- Commits: the single story commit (see `git log`).
- Landed: route constant `admin_telemetry_kpis` (`/admin/telemetry`) in `paths.ts`; `GET /v1/admin/telemetry/kpis` service and hook in `features/telemetry`; the presentational `TelemetryReportView` (spine Card, Badge, Skeleton, Alert, Empty, DataTable; PageGrid for the tile family); the `TelemetryReportsPage` route container (`reports` archetype, PageShell -> PageHeader -> PageStack); route wired behind `ProtectedRoute`; page-inventory entry.
- Export: JSON download of the loaded report, disabled while offline or before load (reason linked by `aria-describedby`), refused with an error toast when a CR/PS row is missing.
- Deviations: (1) the frontend user carries `isAdmin?: boolean` (commit `c8263f3d`), `GET /auth/me` returns it (commit `03e13aa1`), and `AdminRoute` guards `/admin/telemetry` on `user.isAdmin`; the guest caption is shown only when `isAdmin` is true (the backend admin guard remains the data authority); (2) no CSS file is authored, so `lint:css` is unaffected by this story; (3) no story file was added for `TelemetryReportView`, which is a feature component with a page-level test instead.
- Not done / limitations: no chart (v1 scope); the backend `LOAD_ERROR` contract and the admin guard are owned by Story 47-9; `ProtectedRoute` was not previously wired on any route, so this is its first use in the router.
