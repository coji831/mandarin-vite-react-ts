---
description: "Minimum testing requirements per tier: what must be tested, at what level, before a story closes. Read when adding logic, writing tests, or completing a story."
paths:
  - "apps/frontend/src/**/*.ts"
  - "apps/frontend/src/**/*.tsx"
  - "apps/backend/src/**/*.ts"
---

# Testing standards

The shape is a trophy, not a pyramid: static checks and integration tests carry the weight, unit tests
stay narrow, and end-to-end covers a few critical journeys.

| Tier | What it is | When it runs |
| --- | --- | --- |
| Static | `tsc`, eslint, stylelint, `design-audit:foundation` | every change |
| Unit | one pure function or hook in isolation | logic worth isolating |
| Integration | a component or service with real collaborators, MSW for HTTP | the largest slice |
| End-to-end | a critical journey through the real app | few, and only critical |

## Minimum per tier

- **New logic** gets one test at the level a user would notice (integration); add a unit test only for a
  branch that is hard to reach from there.
- **A new component** gets a story (the component contract) plus an integration test for its states.
- **A frontend service** gets an integration test against MSW handlers, not against a live backend.
- **A repository or a pass-through controller** is tested against the database, not a faked Prisma client
  or a test that only checks which method was called.
- **A bug fix** gets a test that fails before the fix. A fix without one is a fix that can regress
  silently.
- **A backend endpoint** gets a service test and, where it carries a contract, an api-spec entry.

## Keep the suite small

A change that adds a test looks for one it replaces: merge cases that fail together, and delete a test
that only repeats a type or a mock's own setup. To judge whether tests catch faults, run mutation testing on
the module (StrykerJS, `inPlace`); do not count cases.

## Never ship untested

- A new branch in a pure function with no unit test.
- A component state that no test or story reaches.
- A migration or schema change with no test of the new shape.
- Logic copied from elsewhere: the copy needs its own test, because it will drift from the original.
- A test that reads the wall clock against a fixed date or timestamp. Pin time (`vi.useFakeTimers()` +
  `vi.setSystemTime(...)`) or inject a `now` clock; a hardcoded `2026-12-18` key expires the moment the
  real clock passes its reset epoch.

## Gates

Tiers 1 and 2 live in the `quality-gates` skill, the only gate list. `npm run story:check` picks the layers
from the files changed, leaving database tests and the screen check for epic close unless the schema or contract moved; the full suite runs once, at epic close (`npm run verify:pr`).
A failure that already exists belongs in `docs/guides/testing/known-failures.md`: match it there first
rather than re-triaging from scratch.

## The reasoning lives in the guide

Why the trophy and not the pyramid, what each tier catches that the one below misses, and the
cost/confidence curve: `docs/guides/testing/frontend.md` and `docs/guides/testing/backend.md`.
