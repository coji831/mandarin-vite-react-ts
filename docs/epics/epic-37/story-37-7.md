---
purpose: "Story 37-7 — /settings rows: study budget, target editor, syllabus"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-7: /settings rows: study budget, target editor, syllabus

**Status:** planned

## Requirement

**As a** learner, **I want** to see my study budget and set my speaking target, **so that** the guardrail fits my week.

Archetype `settings`.

### Acceptance criteria

- [ ] Study budget (`weeklyStudyHours`) is read-only. _Verify: test._
- [ ] The target editor rejects below 120 and above 1200 and saves via `PUT /v1/speaking/target`. _Verify: test._
- [ ] The syllabus preference is read-only `"2025"` with no other option. _Verify: test._
- [ ] Guests see a `GuestUpsell` instead of the editor. _Verify: guest test._

### Rules

- Epic 46 is the consumer of `syllabusPreference`.

## Verification

| Command        | Result  |
| -------------- | ------- |
| `npm test`     | pending |
| `npm run lint` | pending |

## Status

- Commits: 70
- Not done / limitations: none
