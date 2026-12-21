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

- Exam-prep scope of the binding text (AC1 to AC4): stories 46-4 to 46-8, with the Epic 44 gate 12 fixes 46-9 and 46-10 (see Carried from Epic 44 gate 12).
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

| #     | Story                                                 | Status    | Commit |
| ----- | ----------------------------------------------------- | --------- | ------ |
| 46-1  | Nudge preference store, timezone and route (BE)       | planned   | —      |
| 46-2  | Settings "Practice nudges" Switch (FE; needs 46-1)    | planned   | —      |
| 46-3  | Made-for-You "Start lesson" in-page stepper (FE)      | completed | —      |
| 46-4  | Mock exams by part, deterministic scoring (BE)        | planned   | —      |
| 46-5  | Persisted scores for users, session-local guests (BE) | planned   | —      |
| 46-6  | Score prediction per part (BE)                        | planned   | —      |
| 46-7  | Exam-prep UI: picker, timed mock, results (FE)        | planned   | —      |
| 46-8  | LLM summary under IAIQuota, Guardian-validated (BE)   | planned   | —      |
| 46-9  | Fix: assistant imports study via the barrel (BE)      | planned   | —      |
| 46-10 | Fix: Guardian studied-set, targetCount, focus (BE)    | planned   | —      |

## Acceptance criteria

AC1 to AC4 are the binding exam-prep criteria. AC5 to AC7 are the re-homed scope.

- [ ] 1. Data: HSK-prep consumes the rebased 2025 syllabus via `syllabusPreference`, no stale labels. Verify: 46-4 fixture test.
- [ ] 2. BE: mock exams by part, deterministic scoring, persisted for users, session-local for guests, score prediction. Verify: 46-4, 46-5, 46-6 tests.
- [ ] 3. FE: part picker, timed mock, results plus prediction; story and e2e. Verify: 46-7.
- [ ] 4. BE: thin LLM summary under `IAIQuota`, Guardian-validated, guests deterministic. Verify: 46-8 (after 46-9, 46-10).

- [ ] 5. BE: `NudgePreference` store plus `GET`/`PUT /v1/assistant/nudge-preference` replace the fail-closed sources, so Epic 44 AC5 is live. Verify: 46-1 integration and OpenAPI contract tests.
- [ ] 6. FE: Settings shows a "Practice nudges" Switch, default off, that saves the opt-in with the browser timezone (Epic 44 AC4). Verify: 46-2 component tests and story.
- [ ] 7. FE: "Start lesson" opens an in-page stepper (Back, Next, Done), session-local, with no new route and no new event. Verify: 46-3 component tests and story.

## Carried from Epic 44 gate 12

| Severity | Finding                                                                                                                     | Where                                                            | Story         |
| -------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------- |
| MEDIUM   | Deep import of `StudyQueueRepository` instead of the study module barrel                                                    | `apps/backend/src/modules/assistant/nest/assistant.module.ts:38` | 46-9          |
| MEDIUM   | Guardian does not check item text vocab against the studied set; nothing enforces `targetCount` or `focus` after generation | `GenerateContentService.ts:174-177`, `types/guardian.ts:179-234` | 46-10         |
| LOW      | Quota check and charge are separate around the model call                                                                   | `GenerateContentService.ts:114-126`                              | noted in 46-8 |

## Deferrals

- Guest `made_for_you` bucket (Epic 44 AC3): not v1 (BM L1). A guest-keyed server study store breaks `docs/business/business-model.md:63,144` (guests are session-local); 46's AC4 already keeps guests deterministic (`epic-46.md:23`).
- Fallback for 46-3 if the owner declines the stepper: relabel the button.

## Verification (at close)

| Gate   | Command              | Result  |
| ------ | -------------------- | ------- |
| Tier 2 | `quality-gates` 6-20 | pending |

## Design note (UI epics only)

Exam-prep surfaces (46-7) follow A37: part picker `list`, timed mock `detail` (timer in top bar), results `reports`. Components resolve to `@coji831/spine-react` exports (`Switch`, `Button`, `Alert`, `Spinner`, `Card`, `Badge`, `Empty`, `Skeleton`, `RadioGroup`, `Progress`, `DataTable`) imported at the call site, and tokens only.

- **Settings "Practice nudges"** (46-2, in `SettingsPage`): explicit `Switch`, default off. States: default, focus-visible, disabled (offline, with Alert tone `warn`), loading ("Saving...", Switch disabled), error (toggle reverts, inline text message). Guest: hidden. Quiet hours as text: "Quiet hours 21:00 to 08:00, your time".
- **Start lesson stepper** (46-3, inside `MadeForYouPanel`): one step per lesson item; Back (ghost, disabled on the first step), Next (secondary), Done (the single primary Button, last step only). States: default, focus-visible, disabled; focus moves to the step heading on change. Empty (no items): no stepper.
- **Exam prep** (46-7, three pages under `/learn/exam-prep`, each `AppLayout`/`LearnLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`, no page CSS):
  - Picker (`list`): `PageHeader` with the one primary Button "Start mock"; a `Card` per authored part with a level `Badge` and the open action; no list toolbar. States: default, focus-visible, loading (`Skeleton`), empty (`Empty`), error (`Alert` error with retry), offline (`Alert` warn, Start disabled).
  - Timed mock (`detail`, Focus): `RadioGroup` choices, primary Button Next (Submit on the last item or at time-up), ghost Back, Play audio for listening. A polite live region announces time-up and the autosubmit (4.1.3); time-up is an explicit state that locks the choices. States: default, focus-visible, selected, last item, listening, time up, offline (Submit disabled, answers kept), submit error with retry.
  - Results (`reports`): headline `Progress` plus a `Badge` with a text band ("Pass range" or "Not yet"), a per-part prediction list, and a spine `DataTable` of history for a signed-in learner. Guest: the session score and an info `Alert` with a sign-in action, no history block. States: user, guest, not yet, loading, error, empty history, offline.
  - Timer decision taken: **generalise the quiz Timer.** `CountdownTimer` (`shared/components`, registry entry, stories) is props-driven (seconds in, M:SS plus a state word out); the quiz `Timer` renders it, quiz behaviour and tests unchanged. No local ExamTimer was needed.

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md) | Binding epic: [epic-46](../../planning/epics/epic-46.md)
