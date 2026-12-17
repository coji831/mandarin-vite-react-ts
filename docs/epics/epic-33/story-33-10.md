---
purpose: "Story 33-10 — Epic 33 verification artifact (evidence by AC/story), README close record, planning epic epic-status: completed, epic:close --check"
status: planned
last-verified: 2026-12-17
type: story
---

# Story 33-10: Verification Artifact & Close

**Status:** planned

## Requirement

**As a** maintainer, **I want** one measured verification artifact recording the log, health,
ErrorBoundary, metrics and alerting evidence, **so that** Epic 33 closes on facts.

### Acceptance criteria

- [ ] `docs/epics/epic-33/verification-artifact-33-10.md` records measured evidence by AC/story:
      AC1 (logger JSON/level/redaction, ALS -> access log, access-log fields + exclusions, no
      `console.*` scan); AC2 (`/live` 200 no-deps, `/ready` 200/503 matrix, Gemini monitor
      fake-timer + no Gemini on any probe, legacy parity, `railway.toml`, `pr-smoke`); AC3
      (ErrorBoundary fallback + `headingLevel`, consent default-deny, payload scrub/no-stack,
      endpoint 202 + one `client_error` line, 400 strict, rate-limit, `X-Request-Id`); AC4
      (`/metrics` auth matrix 404/401/200, shape, cache counters + `cacheMiss` log, alert
      transition tests, `alerts` block). _Verify: artifact tables._
- [ ] Epic README status -> completed and the Verification table filled from measured runs; Tier 1 + Tier 2 recorded; `npm run epic:close -- --check --epic 33` passes (0 findings). _Verify:
      command output._
- [ ] `docs/planning/epics/epic-33.md` front-matter `epic-status: completed`; `docs/planning/epics-25-49.md`
      row 33 updated — in the close commit only. _Verify: `npm run epic:close -- --check --epic 33`._
- [ ] Limitations recorded: in-process metrics reset on restart, no Prometheus text, aborted
      requests not access-logged, frontend console untouched. _Verify: artifact notes._

### Rules

- Evidence is measured, not narrative — no `TBD` and no unticked AC on completed stories at close.
- Close follows the `epic-close` skill; no fabricated gate results.
- Do not edit binding consumer epics in this pack; stale lines are recorded as truth-check notes.

## Verification

| Command                                                                         | Result       |
| ------------------------------------------------------------------------------- | ------------ |
| Tier 1 (`format:check`, `lint`, `build`, `test`, `check:commit-message`)        | TBD at close |
| Tier 2 (`test:full`, `test-storybook`, `check:doc-links`, `epic:close --check`) | TBD at close |

## Status

- Commits: — (planned — commit lands with the story)
- Not done / limitations: deferred items are listed in the README Deferrals, each with its receiver.
