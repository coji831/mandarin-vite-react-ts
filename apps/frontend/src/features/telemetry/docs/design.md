---
purpose: "Design spec for the telemetry feature: the admin KPI reports page at /admin/telemetry, the KpiReport contract it renders, and its guard, state and export behaviour (Epic 47, Stories 47-9 and 47-10)"
status: active
last-verified: 2026-12-22
type: design
---

# Feature: Telemetry KPI reports — Design Spec

**Last Updated:** 2026-12-22 (story 47-G6: first feature design doc, written at the epic 47 close; the feature code is unchanged)

Binding context: [Epic 47 README](../../../../../../docs/epics/epic-47/README.md) and the epic 47 binding text. This folder is the frontend half of epic 47. The backend half is `apps/backend/src/modules/telemetry/`, covered by the backend design doc.

---

## Purpose

An internal reports page for signed-in admins. It shows the five headline KPIs and the twelve CR/PS compliance rows that the server computes from the activity log (Epic 32) on each request. The page reads; it writes nothing and adds no event. Learner-facing UI is out of scope.

## Route, guards and archetype

| Route              | Page component                                    | Guards                                                                     | Archetype                                           |
| ------------------ | ------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------- |
| `/admin/telemetry` | `TelemetryReportsPage` (`pages/admin/telemetry/`) | `ProtectedRoute` then `AdminRoute` (`apps/frontend/src/router/Router.tsx`) | `reports` (`docs/guides/design/page-archetypes.md`) |

- The route constant is `admin_telemetry_kpis = "/admin/telemetry"` (`apps/frontend/src/shared/constants/paths.ts`).
- The client guard only decides what the page shows. The enforcement is the API: `GET /v1/admin/telemetry/kpis` is guarded by `AuthGuard` then `AdminGuard` (`apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts`), so a non-admin token gets 403 whatever the page does.
- The page composes the shell chain `AppLayout` → `PageShell` → `PageHeader` → `PageStack` → `PageGrid`. No page-scoped max-width or grid is set in page CSS.

## Data contract

The page reads one endpoint, `GET /v1/admin/telemetry/kpis`, through `fetchTelemetryKpis` (`features/telemetry/services/telemetryKpiService.ts`), which takes the route from `ROUTE_PATTERNS.adminTelemetryKpis` in `packages/shared-constants/src/index.js`. The response is the `{ success, data }` envelope with `data: KpiReport` (`packages/shared-types/src/telemetry-kpi.ts`):

- `generatedAt`: ISO instant the report was computed.
- Five headline metrics, each a `KpiMetric` (`definitionId`, `value`, `numerator`, `denominator`, `cohortSize`, `insufficient`): `week2Retention`, `revealTapRate`, `cleanHanziAdoption`, `pivotChurnCohort`, `switchAdoption`.
- `complianceRows`: exactly twelve `KpiComplianceRow` entries in order CR-01 to CR-06, then PS-01 to PS-06.

`insufficient: true` means the denominator is zero, so `value` is not a measurement. The page shows the insufficient marker as text, never as colour alone.

## Components and state

Component set, as built in `features/telemetry/components/TelemetryReportView.tsx`, with spine exports imported at the call site (`@coji831/spine-react`):

| Surface                | Component                                    | Notes                                                                                                        |
| ---------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Headline KPI tiles     | `Card`, `Skeleton` while loading             | `Skeleton variant="card"` at the shared tile height                                                          |
| Headline metrics table | `DataTable` (caption "Headline metrics")     | Real table semantics; caption is required                                                                    |
| Compliance rows table  | `DataTable` (caption "Compliance rows")      | Twelve rows, one per CR/PS id                                                                                |
| Missing compliance row | `Alert` tone warn                            | Lists the missing ids; the export is blocked for an incomplete report                                        |
| Guest caption          | `Alert` tone info                            | "Registered learners only; guest activity is not counted", shown only when `isAdmin` is true                 |
| Empty report           | `Empty`                                      | "No telemetry yet"; shown when `isReportEmpty` is true                                                       |
| Offline                | `Alert` tone warn                            | No request is sent when offline (`useOnlineStatus`)                                                          |
| Error                  | `Alert` tone error with a "Try again" action | Message "Failed to load telemetry KPIs", the same text as the backend `LOAD_ERROR`; the action calls `retry` |
| Export action          | `Button` in the page header                  | Disabled while offline or before the report loads; the reason is linked by `aria-describedby`                |
| Export failure         | `Toast` tone error                           | "The report could not be exported. Try again."                                                               |

The hook `useTelemetryKpis` (`features/telemetry/hooks/useTelemetryKpis.ts`) returns `report`, `status` (`loading` | `ready` | `error`), `offline` and `retry`. Online, it fetches on mount; offline, it sends nothing and sets `offline`; `retry` reloads after an error. The page takes `isAdmin` from the auth user (`user.isAdmin`, received from `GET /me`).

State pattern: `useTelemetryKpis` keeps server state in `useState` and `useEffect`; `useTelemetryExport` keeps the export error and derives the disabled reason. The page holds no state; there is no Context or Zustand store in this feature.

## Display rules

- Metric labels come from `METRIC_LABEL` and the compliance order from `COMPLIANCE_IDS` (`features/telemetry/constants.ts`). Both are fixed, so the table order does not depend on the server response.
- `formatMetricValue` and `formatComplianceRatio` (`features/telemetry/logic.ts`) print an insufficient ratio as an em-dash, never 0%.
- `missingComplianceIds` finds any of the twelve ids absent from the report. The page warns and disables export for an incomplete report.
- Charts are out of v1. Spine has no chart primitive, so no colour-only encoding arises.

## Export

`downloadKpiExport` (`features/telemetry/logic.ts`) downloads the report as pretty-printed JSON built by `buildKpiExport`. The export is available only once the report has loaded, and only when it is complete and the browser is online.

## Edge cases

- **Guest:** the feature shows no guest data; the caption tells admins that guest activity is not counted.
- **Empty:** every denominator zero gives `isReportEmpty`, which shows the empty state with the copy above.
- **Error:** the `Alert` error state with its "Try again" action (calls `retry`).
- **Loading:** `Skeleton` tiles and the table's own spinner.
- **Offline:** the offline message, no request, export disabled with a reason.

## Tests

Unit and hook tests live beside the code: `features/telemetry/__tests__/logic.test.ts`, `hooks/__tests__/useTelemetryKpis.test.tsx`, `__tests__/useTelemetryExport.test.ts`, `services/__tests__/telemetryKpiService.test.ts`, and the page test `pages/admin/telemetry/__tests__/TelemetryReportsPage.test.tsx`. The component story is `components/TelemetryReportView.stories.tsx`.

## Open items

- None in the feature. The repo-wide `states[]` gap in `.github/page-inventory.json` is tracked as ENH-REPO-STATES-401 in the epic 47 README, not in this feature.
