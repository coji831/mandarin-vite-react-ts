---
purpose: "Story 47-9: admin-guarded KPI endpoint GET /v1/admin/telemetry/kpis and the KpiReport type in packages/shared-types."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-9: KPI endpoint and KpiReport type

**Status:** planned

## Requirement

**As an** admin, **I want** one endpoint that returns every KPI report section, **so that** the reports page reads one contract.

Route: `GET /v1/admin/telemetry/kpis`, admin-guarded (owner default). New `ROUTE_PATTERNS` entry in `packages/shared-constants/src/index.js`; no such route exists yet. Error code `LOAD_ERROR`, message "Failed to load telemetry KPIs".

### Acceptance criteria

- [ ] `KpiReport` type exported from `packages/shared-types`.
- [ ] Route returns the `{success, data}` envelope with `KpiReport`.
- [ ] Non-admin request is refused by the admin guard.
- [ ] Failure returns `LOAD_ERROR` with the message above.

### Rules

- 48 owns the `/v1/admin/*` guard matrix over this route.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
