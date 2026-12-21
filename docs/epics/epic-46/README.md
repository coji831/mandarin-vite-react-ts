---
purpose: "Epic 46 pack: HSK Exam-Prep Mode, plus the scope re-homed from Epic 44 (nudge opt-in store and timezone, Settings nudge control, Made-for-You Start lesson stepper)."
status: planned
last-verified: 2026-12-22
type: planning
---

# Epic 46: HSK Exam-Prep Mode

**Status:** planned

Binding text: [`docs/planning/epics/epic-46.md`](../../planning/epics/epic-46.md) (wins on conflict). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md).

## Goal

Ship HSK exam-prep on HSK levels (mock exams by exam part, score prediction, thin LLM summary). The epic also takes over the three open gaps of Epic 44, so that Epic 44 can close as `completed` and 46 unblocks through the readiness gate. The re-home was decided by the owner on 2026-12-22 ("Move into 46").

## Scope

**In:**

- Exam-prep scope of the binding text (AC1 to AC4). Its stories are planned when the exam-prep build starts; this pack lists the re-homed stories (46-1 to 46-3) only.
- Re-homed from Epic 44, 2026-12-22: nudge opt-in store and learner timezone (46-1), the Settings "Practice nudges" control (46-2), the Made-for-You "Start lesson" destination (46-3).

**Out:**

- Guest `made_for_you` bucket (Epic 44 AC3): not v1 (BM L1), see Deferrals.
- Epic 44's M2 agent contract and machine tokens: deferred (A33, M2), not moved here.

**Edge cases (named for the stories that own them):**

- Guest: no nudge preference route access (401), the Settings control is hidden; the stepper works for any viewer of a populated panel (46-1, 46-2, 46-3).
- Empty: no `NudgePreference` row means opted out with no timezone (46-1); a lesson with no items shows no stepper (46-3).
- Error: invalid IANA zone returns 400; a failed save reverts the Switch with an inline message (46-1, 46-2).
- Loading: Switch disabled with "Saving..." while the PUT is in flight (46-2).
- Offline: Switch disabled with an Alert tone `warn`, no request sent (46-2); the stepper is session-local and needs no network (46-3).

## Seam contracts

- `NudgePreference` Prisma model `{userId @id FK User (cascade), optedIn Boolean @default(false), timeZone String?, updatedAt}`; a missing row means opted out. Owner: 46-1. Consumer: the assistant nudge service.
- `GET` and `PUT /v1/assistant/nudge-preference` (new `ROUTE_PATTERNS` entry, auth required, `{success, data}` envelope, OpenAPI contract test, IANA zone validated server-side). Owner: 46-1. Consumer: 46-2.
- Store-backed `NudgeOptInSource` and `LearnerTimeZoneSource` replace `FailClosedNudgeOptInSource` and `NoLearnerTimeZoneSource` in `apps/backend/src/modules/assistant/services/nudge-sources.ts`; the nudge rule and service are unchanged. Owner: 46-1.
- No new event and no new route for 46-3 (clause 7); the stepper is session-local inside `MadeForYouPanel` at `/learn/made-for-you`.

## Stories

| #    | Story                                              | Status  | Commit |
| ---- | -------------------------------------------------- | ------- | ------ |
| 46-1 | Nudge preference store, timezone and route (BE)    | planned | —      |
| 46-2 | Settings "Practice nudges" Switch (FE; needs 46-1) | planned | —      |
| 46-3 | Made-for-You "Start lesson" in-page stepper (FE)   | planned | —      |

## Acceptance criteria

AC1 to AC4 are the binding exam-prep criteria (stories planned later). AC5 to AC7 are the re-homed scope.

- [ ] 5. BE: `NudgePreference` store plus `GET`/`PUT /v1/assistant/nudge-preference` replace the fail-closed sources, so Epic 44 AC5 is live. Verify: 46-1 integration and OpenAPI contract tests.
- [ ] 6. FE: Settings shows a "Practice nudges" Switch, default off, that saves the opt-in with the browser timezone (Epic 44 AC4). Verify: 46-2 component tests and story.
- [ ] 7. FE: "Start lesson" opens an in-page stepper (Back, Next, Done), session-local, with no new route and no new event. Verify: 46-3 component tests and story.

## Deferrals

- Guest `made_for_you` bucket (Epic 44 AC3): not v1 (BM L1). A guest-keyed server study store breaks `docs/business/business-model.md:63,144` (guests are session-local); 46's AC4 already keeps guests deterministic (`epic-46.md:23`).
- Fallback for 46-3 if the owner declines the stepper: relabel the button.

## Verification (at close)

| Gate   | Command              | Result  |
| ------ | -------------------- | ------- |
| Tier 2 | `quality-gates` 6-20 | pending |

## Design note (UI epics only)

Components resolve to `@coji831/spine-react` exports (`Switch`, `Button`, `Alert`, `Spinner`) imported at the call site, and tokens only.

- **Settings "Practice nudges"** (46-2, in `SettingsPage`): explicit `Switch`, default off. States: default, focus-visible, disabled (offline, with Alert tone `warn`), loading ("Saving...", Switch disabled), error (toggle reverts, inline text message). Guest: hidden. Quiet hours as text: "Quiet hours 21:00 to 08:00, your time".
- **Start lesson stepper** (46-3, inside `MadeForYouPanel`): one step per lesson item; Back (ghost, disabled on the first step), Next (secondary), Done (the single primary Button, last step only). States: default, focus-visible, disabled; focus moves to the step heading on change. Empty (no items): no stepper.

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md) | Binding epic: [epic-46](../../planning/epics/epic-46.md)
