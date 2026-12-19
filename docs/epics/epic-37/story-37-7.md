---
purpose: "Story 37-7 — /settings rows: study budget, target editor, syllabus"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 37-7: /settings rows: study budget, target editor, syllabus

**Status:** completed

## Requirement

**As a** learner, **I want** to see my study budget and set my speaking target, **so that** the guardrail fits my week.

Archetype `settings`.

### Acceptance criteria

- [x] Study budget (`weeklyStudyHours`) is read-only. _Verify: test._
- [x] The target editor rejects below 120 and above 1200 and saves via `PUT /v1/speaking/target`. _Verify: test._
- [x] The syllabus preference is read-only `"2025"` with no other option. _Verify: test._
- [x] Guests see a `GuestUpsell` instead of the editor. _Verify: guest test._

### Rules

- Epic 46 is the consumer of `syllabusPreference`.

## Verification

| Command                                               | Result                              |
| ----------------------------------------------------- | ----------------------------------- |
| `npm run format:check`                                | pass                                |
| `npm run lint`                                        | 0 errors (30 pre-existing warnings) |
| `npm run lint:css --workspace=@mandarin/frontend`     | 0 errors (6 pre-existing warnings)  |
| `npm run build`                                       | pass                                |
| `npm test` + speaking-guardrail, pages, router vitest | pass (34 files, 194 tests)          |
| `npm run check:module-boundaries`                     | pass                                |
| `npm run check:page-inventory`                        | pass (25 entries)                   |

## Status

- Commits: 8d520e3f, 42e99ee1 (gate 11 settings error state)
- Not done / limitations: none (landed: `/settings` study budget, speaking target editor, syllabus `"2025"` rows)
- Fixed after gate 11: a failed speaking-status fetch now shows an error `Alert` with Retry and a blank, disabled target editor, so the 120 default is never shown as saved and no write can come from it. The study budget shows "Unavailable" with a reload note when `usePhaseGate` yields no gate (it swallows errors to null, so a settled null means failure, while an unset budget is a gate with a null `weeklyStudyHours`). Limitation: the budget has no in-place Retry, because `usePhaseGate` exposes no refetch and shared hooks stay unchanged.
