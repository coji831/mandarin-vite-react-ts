---
purpose: "Story 47-G6 - telemetry feature design doc (open item I) and the backend design doc module count 23 of 29 (open item F)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 47-G6: Telemetry design doc and module count

**Status:** planned

## Requirement

**As a** platform owner, **I want** the telemetry feature documented and the backend design doc's module list true, **so that** the docs match the 29 modules and features in the tree.

- The backend design doc `apps/backend/docs/design.md` declares 23 of 29 modules. The generator flags this (`docs/coverage.md:346`): missing assistant, bridge, exam-prep, pivot, retrieval, telemetry. The count of directories under `apps/backend/src/modules` is 29 (checked 2026-12-22).
- `apps/frontend/src/features/telemetry/` exists and has no `docs/design.md`. The telemetry module `apps/backend/src/modules/telemetry/` has no `docs` folder.
- The 47 close record said there was no telemetry feature folder. That is stale: the frontend feature folder exists.

### Acceptance criteria

- [ ] `apps/frontend/src/features/telemetry/docs/design.md` is written (the frontend features convention in `apps/frontend/src/features/README.md`), covering the reports page and the KPI report.
- [ ] `apps/backend/docs/design.md` lists the 29 backend modules, copied from the directory listing.
- [ ] `npm run check:system-map` passes after the edit. The generator reports drift and does not rewrite `apps/backend/docs/design.md`, so the module list is edited by hand, not generated.

### Rules

- Do not hand-edit the generated map (`docs/README.md`, `docs/coverage.md`). Regenerate with `npm run generate:system-map`.

## Verification

| Command                       | Result  |
| ----------------------------- | ------- |
| `npm run generate:system-map` | planned |
| `npm run check:system-map`    | planned |
| `npm run check:doc-links`     | planned |

## Status

- Commits: none yet.
- Not done / limitations: planned.
