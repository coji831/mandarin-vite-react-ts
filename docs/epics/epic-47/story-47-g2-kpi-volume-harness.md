---
purpose: "Story 47-G2 - whole-log KPI volume harness: 10^6 ActivityEvent rows, p95 at or under 1 s (carry-forward b, owner threshold)"
status: planned
last-verified: 2026-12-22
type: story
---

# Story 47-G2: KPI read volume harness

**Status:** planned

## Requirement

**As a** platform owner, **I want** the KPI aggregate measured at production volume, **so that** the release gate knows the report is fast enough before the 10% step.

`TelemetryReadRepository.listActivityEvents` (`apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts:167`) reads the whole activity log for each KPI request. The owner threshold is p95 at or under 1 s at 10^6 rows (recorded 2026-12-22). The index is epic 32's: no index is added in 47.

### Acceptance criteria

- [ ] A harness seeds 10^6 `ActivityEvent` rows on the disposable database.
- [ ] The KPI report p95 is measured and recorded against the 1 s threshold.
- [ ] If the threshold fails, the fix is an index request to epic 32, recorded here; 47 does not add an index.

### Rules

- The harness is a verification step. It is not a production path.
- Any runner the harness needs is declared through `add-a-gate`, not added silently.

## Verification

| Command                                            | Result                  |
| -------------------------------------------------- | ----------------------- |
| volume harness run (runner declared in this story) | planned (disposable DB) |

## Status

- Commits: none yet.
- Not done / limitations: planned. The harness runner is not in `package.json` yet.
