---
purpose: "Story 34-12 — verification artifact, Tier 1 + Tier 2 gates, AC ticks and epic close of Epic 34"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 34-12: Verification Artifact & Close

**Status:** planned

## Requirement

**As a** backend engineer (epic owner), **I want** the close evidence recorded, **so that** the epic
closes on real gates.

Close criteria from the binding epic: BR/impl, Tier 1 + Tier 2 (backend type-check, full suite,
backend-audit) and a verification artifact with quota-table enforcement, circuit-breaker,
two-feature shared-counter and retention drop-job evidence.

### Acceptance criteria

- [ ] `docs/epics/epic-34/verification-artifact-34-12.md` committed with the Tier 1 + Tier 2 gate
      table, quota-table enforcement evidence, the circuit-breaker test, the two-feature
      shared-counter test and the retention drop-job evidence (scratch DB, never the shared dev DB).
      _Verify: artifact file + gate commands._
- [ ] This README's Verification table filled, status `completed`, story table statuses and
      AC1–AC6 ticked, and every story doc `completed`. _Verify: `npm run epic:close -- --check --epic 34` clean._
- [ ] Close gate sweep: Tier 1 (format, lint, build, `npm test`, `check:commit-message`) + Tier 2
      (`test:full`, backend type-check, backend-audit, `check:module-boundaries`, `check:doc-links`,
      `check:solar-parity`). _Verify: recorded in the artifact._
- [ ] `docs/epics/epic-34/README.md` front matter `status: completed` + planning epic
      `docs/planning/epics/epic-34.md` `epic-status: completed` + `epics-25-49.md` row 34 completed
      (the close skill's doc-truth pass). _Verify: `npm run epic:ready -- 35` reads the status._

### Rules

- Never run `prisma migrate reset`; the drop proof uses a separate `DATABASE_URL`.
- No doc claim in this commit without a code/gate measurement behind it (truth-check: endpoints,
  names, counts, data source, links, dates, tooling).
- The pack lands as one commit per story; the close commit carries the artifact + README ticks.

## Verification

| Command                                   | Result       |
| ----------------------------------------- | ------------ |
| `npm run epic:close -- --check --epic 34` | TBD at close |
| `npm run test:full`                       | TBD at close |
| `npm run check:doc-links`                 | TBD at close |
| `npm run check:solar-parity`              | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: none expected; any deferred item is listed in the README's Deferrals
  section with its receiver epics/satellite/`not v1`.
