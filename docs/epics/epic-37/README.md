---
purpose: "Epic 37 pack — Speaking Guardrail: goal, scope, seam contracts, story table, acceptance criteria, deferrals, edge cases, design note, decisions"
status: planned
last-verified: 2026-12-19
type: planning
---

# Epic 37: Speaking Guardrail

**Status:** planned — planned 2026-12-19 on the binding text
[`docs/planning/epics/epic-37.md`](../../planning/epics/epic-37.md) (wins on conflict). Carries MVP-08.
Depends on 27, 30, 32, 35 (all `completed`). Blocks 47 (reads the emitted events), 48 (release gate) and
49 (joins the settings surface).

## Goal

Stop the Standard track producing HSK passers who cannot speak. Track a weekly spoken-output target, offer
the cheapest way to hit it (a 15-minute prompt or a tutor link) and surface the gap before the exam rather
than after it. It never gates a tier or a route (L2).

## Scope

**In:** weekly minutes against a fixed 120-minute floor, summed from in-app 15-minute prompts and
self-logged external sessions; the 15-minute unscripted timed prompt with a topic and a self-assessed
completion; external tutor links (iTalki, Preply) as plain outbound links; the two-week zero-output
banner (primary CTA "Start 15-Min Guided Prompt Now", tutor links secondary) and the below-pace nudge
(from Wednesday UTC); guest parity (timer and prompts work, the log is session-local); the events
`speaking_session_logged` and `speaking_zero_output_flagged` through Epic 32's `ActivityService.record`; the
`/settings` rows (study budget read-only, target editor with a 120 floor, syllabus read-only `"2025"`).

**Out:** automated conversation scoring (Epic 31 owns scoring; this epic does not grade speech); peer
matching or tutor marketplace (post-v1); voice rooms and embedded video; calendar integration; streak
mechanics; a third event `speaking_guardrail_cleared` (Epic 32's call, not emitted here); any change to the
Epic 31 `POST /v1/speaking/attempts` route or the `/learn/speaking` page.

## Seam contracts

All new routes are siblings of Epic 31's; the module is `apps/backend/src/modules/speaking-guardrail/`.
Request and response JSON is camelCase.

- `GET /v1/speaking/status` — current ISO-week minutes, target, consecutive zero weeks, guardrail state, below-pace flag, tutor links — consumed by the dashboard rail (37-5) and the prompt page (37-6).
- `POST /v1/speaking/log` — `{ clientLogId, sessionType, durationMinutes, completedAt }`; `isoWeekKey` computed on the server; idempotent on `clientLogId` per user — consumed by the pending-log queue (37-4).
- `PUT /v1/speaking/target` — `{ targetMinutes }`, never below 120, at most 1200 — consumed by `/settings` (37-7).
- `ROUTE_PATTERNS` additions and `packages/shared-constants/src/speaking-guardrail.js` — `SPEAKING_TARGET_FLOOR_MINUTES = 120`, `SPEAKING_TARGET_MAX_MINUTES = 1200`, the 15-minute prompt length, topic prompts and tutor links (shared constants, not served by an endpoint) — consumed by backend and frontend.
- Prisma models `SpeakingLog` (`clientLogId` unique per user, `isoWeekKey` indexed), `SpeakingTarget` (`userId` unique), `SpeakingNudge` (`userId` + `kind` + `isoWeekKey` unique), one additive migration.
- Events `speaking_session_logged` and `speaking_zero_output_flagged` — already members of `ACTIVITY_EVENT_TYPES` (Epic 32); this epic is the emitter, consumed by Epic 47.
- Frontend route `/learn/speaking-prompt` (`paths.ts`, `.github/page-inventory.json`); `/learn/speaking` is untouched.

## Stories

| #    | Story                                                                                   | Status  | Commit |
| ---- | --------------------------------------------------------------------------------------- | ------- | ------ |
| 37-0 | Plan pack and AC5 reconciliation                                                        | planned | —      |
| 37-1 | Seam contracts: shared constants and types, route patterns, Prisma models and migration | planned | —      |
| 37-2 | Module: repository, service, log / target / status endpoints, openapi                   | planned | —      |
| 37-3 | Nudges: zero-output flag, below-pace, idempotent `SpeakingNudge`, event emission        | planned | —      |
| 37-4 | Frontend data layer: service, hooks, guest store, pending-log queue, MSW tests          | planned | —      |
| 37-5 | Dashboard gauge, two-week banner and below-pace nudge, guest parity                     | planned | —      |
| 37-6 | `/learn/speaking-prompt`: timer, external log form, tutor links, audio cue              | planned | —      |
| 37-7 | `/settings` rows: study budget, target editor, syllabus read-only                       | planned | —      |

## Acceptance criteria

- [ ] Minutes accumulate across in-app prompts and manual external logs; the weekly total is correct across a UTC ISO-week boundary (37-2, unit test with a pinned clock).
- [ ] Zero spoken output for two completed ISO weeks while SRS or reading activity exists raises the banner once per week, not repeatedly, and blocks no route (37-3, 37-5).
- [ ] A guest's log is session-local (`sessionStorage`); no server row is written for a guest session (37-4, MSW test asserts no request).
- [ ] The tutor links are plain outbound links labelled as external, with no tracking parameter (37-6).
- [ ] The target is the 120-minute floor; `weeklyStudyHours` is displayed as the study budget; an override is stored in `SpeakingTarget` and is never below 120 (cap 1200); a null `weeklyStudyHours` does not change the target (37-1, 37-2, 37-7).
- [ ] Events: a log emits `speaking_session_logged` and the zero-output flag emits `speaking_zero_output_flagged` through `ActivityService.record`; no feature-local event type is declared (37-3).
- [ ] `/settings` shows the syllabus preference read-only as `"2025"` and offers no other option (37-7).
- [ ] The banner's primary CTA is "Start 15-Min Guided Prompt Now", tutor links are secondary, and no tier or route is gated (asserted) (37-5).
- [ ] From Wednesday UTC, below-pace raises an informational nudge once per week for `standard_hsk` learners only; it blocks no route (37-3, 37-5).
- [ ] A replayed log with the same `clientLogId` creates one row (37-2, 37-4).
- [ ] Epic 31's `POST /v1/speaking/attempts` and `/learn/speaking` are unchanged (37-2, 37-6, diff check).

## Deferrals

- Automated scoring of the spoken prompt -> epic 31 (owns scoring; done) — not built here.
- Peer matching, tutor marketplace, voice rooms, streaks -> not v1.
- Embedded video and calendar integration for tutor sessions -> not v1.
- A `speaking_guardrail_cleared` event -> epic 32's call (not in its union).
- Compliance measurement from the events -> epic 47 (tests on fixture events).
- Radial gauge, dedicated timer and audio components -> not v1 (a spine gap is a spine change; the bar and a `role="timer"` text ship).
- Per-timezone week boundaries -> not v1 (see Decisions).

## Edge cases

- **Guest:** timer and prompts work; the log is `sessionStorage`; no server call; the settings target editor shows a `GuestUpsell`.
- **Empty:** zero minutes this week shows the gauge at 0 / 120 with the prompt CTA; no log history shows `Empty`.
- **Loading:** `Skeleton` for the gauge, `Spinner` on submit; the timer never waits on the network.
- **Error:** a failed status read shows `ErrorScreen`; a failed log keeps the form and shows `role="alert"`, and the entry stays in the pending queue.
- **Offline:** a log made offline is queued in `localStorage` with its `clientLogId` and replayed later; the replay is idempotent.
- **Boundary:** a log completed at Sunday 23:30 UTC lands in that ISO week; the learner's local week may differ (limitation).
- **Non-standard track:** nudges are not raised for `fast_casual`; the gauge may still show.
- **Timer:** timestamp-based, so a backgrounded tab does not drift; reduced motion removes the progress animation.

## Verification (at close)

| Gate   | Command              | Result                             |
| ------ | -------------------- | ---------------------------------- |
| Tier 2 | `quality-gates` 6-20 | not run in plan; recorded at close |

## Design note (UI epics only)

Surfaces and archetypes (closed set of 13, no hybrid): (a) dashboard gauge, two-week banner and below-pace
nudge on the `overview` archetype; (b) `/learn/speaking-prompt` timer, external log and tutor links on the
`detail` archetype (Focus); (c) `/settings` rows on the `settings` archetype.

**Components** (spine first, then this repo's barrel): `Progress` (bar, with the text readout "45 / 120
min"), `Card`, `Alert` (info for the nudge, warning for the banner, no dismiss), `Button`, `TextLink` or a
native `a` styled as a ghost `Button`, `CompletionSlot`, `Input`, `Dropdown` or `RadioGroup`, `Textarea`,
`Skeleton`, `Spinner`, `Empty`, `ErrorScreen`, `GuestUpsell` (settings), `Badge`, `Box`.

**Gaps, not built locally:** a timer / countdown component (default: styled text with `role="timer"`); an
audio component (use `shared/audio` `AudioManager`); a radial gauge (the bar ships). Verify at build that
`Alert` has no dismiss affordance and that `Progress` survives forced-colors.

**States** for each component: default, hover, focus-visible, active, disabled, loading, empty, error; plus
the guest and edge columns above.

**Accessibility:** `role="status"` for nudges and milestones; `role="alert"` for failures; no focus steal;
native controls only; reduced motion honoured at the token layer; a `@media (forced-colors: active)` block
for the gauge fill; targets at least 28 px, primary action 44 px; disabled text stepped to the quiet ink
tier, never faded.

## Decisions

- **Target (owner-delegated, recommendation taken, 2026-12-19):** the target is the fixed 120-minute floor
  (`SPEAKING_TARGET_FLOOR_MINUTES`); `weeklyStudyHours` is shown as the study budget only; a learner
  override is stored in `SpeakingTarget`, never below 120, capped at 1200 (`SPEAKING_TARGET_MAX_MINUTES`).
- **Limitation — UTC ISO weeks:** weeks are UTC ISO weeks from `completedAt`.
- **Limitation — Sunday-night boundary:** a learner's late Sunday-night local session may fall into the
  next UTC week (or the previous one, west of UTC); per-timezone weeks are not v1.
- **Limitation — GET has one side effect:** `GET /v1/speaking/status` may insert a `SpeakingNudge` row and
  emit an event; this is idempotent, guarded by the `SpeakingNudge` unique insert.
- **Limitation — camelCase JSON:** responses are camelCase, a departure from the snake_case research
  contract.
- **Limitation — prompts and links are constants:** topic prompts and tutor links live in shared constants,
  not behind an endpoint.
- **Sibling routes:** the new routes and the `/learn/speaking-prompt` page sit beside Epic 31's; neither
  existing surface is touched.
