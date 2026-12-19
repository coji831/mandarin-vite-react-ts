---
purpose: "Epic 37 pack — Speaking Guardrail: goal, scope, seam contracts, story table, acceptance criteria, deferrals, edge cases, design note, decisions"
status: completed-with-gaps
last-verified: 2026-12-19
type: planning
---

# Epic 37: Speaking Guardrail

**Status:** completed-with-gaps — closed 2026-12-19; planned 2026-12-19 on the binding text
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

| #    | Story                                                                                   | Status    | Commit             |
| ---- | --------------------------------------------------------------------------------------- | --------- | ------------------ |
| 37-0 | Plan pack and AC5 reconciliation                                                        | completed | b8d31a93           |
| 37-1 | Seam contracts: shared constants and types, route patterns, Prisma models and migration | completed | 326ac477           |
| 37-2 | Module: repository, service, log / target / status endpoints, openapi                   | completed | ac475b5a, e93de9d8 |
| 37-3 | Nudges: zero-output flag, below-pace, idempotent `SpeakingNudge`, event emission        | completed | eab28b90           |
| 37-4 | Frontend data layer: service, hooks, guest store, pending-log queue, MSW tests          | completed | 721dca45, ae89ecb4 |
| 37-5 | Dashboard gauge, two-week banner and below-pace nudge, guest parity                     | completed | fc3400df           |
| 37-6 | `/learn/speaking-prompt`: timer, external log form, tutor links, audio cue              | completed | bc6bcba3           |
| 37-7 | `/settings` rows: study budget, target editor, syllabus read-only                       | completed | 8d520e3f           |

## Acceptance criteria

- [x] Minutes accumulate across in-app prompts and manual external logs; the weekly total is correct across a UTC ISO-week boundary (37-2, unit test with a pinned clock).
- [ ] Zero spoken output for two completed ISO weeks while SRS or reading activity exists raises the banner once per week, not repeatedly, and blocks no route (37-3, 37-5). _Partly met: the flag, event and `SpeakingNudge` row are once per week and no route is blocked, but the banner shows on every load while the guardrail is active (Decisions); left unticked._
- [x] A guest's log is session-local (`sessionStorage`); no server row is written for a guest session (37-4, MSW test asserts no request).
- [x] The tutor links are plain outbound links labelled as external, with no tracking parameter (37-6).
- [ ] The target (binding AC5 names `weeklyStudyHours`): delivered as the 120-minute floor by recommendation, with `weeklyStudyHours` shown as the study budget and a learner override never below 120 (37-1, 37-2, 37-7). **Owner decision open:** accept the floor, or keep `weeklyStudyHours` as the target (then only the null case needs pinning). The binding text is unchanged by this epic.
- [x] Events: a log emits `speaking_session_logged` and the zero-output flag emits `speaking_zero_output_flagged` through `ActivityService.record`; no feature-local event type is declared (37-3).
- [x] `/settings` shows the syllabus preference read-only as `"2025"` and offers no other option (37-7).
- [x] The banner's primary CTA is "Start 15-Min Guided Prompt Now", tutor links are secondary, and no tier or route is gated (asserted) (37-5).
- [x] From Wednesday UTC, below-pace raises an informational nudge once per week for `standard_hsk` learners only; it blocks no route (37-3, 37-5).
- [x] A replayed log with the same `clientLogId` creates one row (37-2, 37-4).
- [x] Epic 31's `POST /v1/speaking/attempts` and `/learn/speaking` are unchanged (37-2, 37-6, diff check).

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

Measured 2026-12-19 on branch `epic-37-speaking-guardrail`, re-run at HEAD `b22b42e0` after the settings error
state (42e99ee1) and the completion chime (b22b42e0) landed on top of the first close (4b27675a). Full raw
output is not stored; the commands are rerunnable. Gate 6 at re-close: 194 files / 2067 tests (backend and
frontend projects) plus 222 files / 1695 tests (second suite), all pass; no known red (KF-003, KF-005,
KF-006 do not apply: `check:doc-links` reports 127 unresolved links, all pinned: 127 current = 127 baseline, 0 new; the spine canary counts 144 files importing `@coji831/spine-react`, a separate number).

| Gate                  | Command                                                                                       | Result                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6 Full tests          | `npm run test:full`                                                                           | pass, re-run at b22b42e0 (194 files / 2067 tests; 222 files / 1695 tests)                                                                                           |
| 7 Stories + ledgers   | `test-storybook`, `check:registry-stories`, `check:module-boundaries`, `check:page-inventory` | pass (46 story files / 181 tests; ledgers pass)                                                                                                                     |
| 8 Design lint         | `npm run design:lint`                                                                         | pass                                                                                                                                                                |
| 10 Backend type-check | `npm run typecheck --workspace=@mandarin/backend`                                             | pass                                                                                                                                                                |
| 11 Frontend audit     | `frontend-audit`                                                                              | pass, re-run 2026-12-19 after 42e99ee1 and b22b42e0: 0 important; nits recorded in Decisions                                                                        |
| 12 Backend audit      | `backend-audit`                                                                               | pass, re-run 2026-12-19: 0 important; nits recorded in Decisions                                                                                                    |
| 13 Docs + truth-check | `check:doc-links`                                                                             | pass after updating the spine canary count (138 -> 144 files import `@coji831/spine-react`, as the script derives it)                                               |
| 13 System map         | `check:system-map`                                                                            | pass after `npm run generate:system-map` (the regenerated blocks carry the speaking-guardrail module and the 23 pages); the 2026-12-13 known-red was staleness only |
| 14 Design parity      | `npm run check:design-parity`                                                                 | pass                                                                                                                                                                |
| 15 Name discipline    | `npm run check:spine-parity`                                                                  | pass                                                                                                                                                                |
| 16 Class catalog      | `npm run check:class-catalog`                                                                 | pass                                                                                                                                                                |
| 17 Rule budget        | `npm run check:load`                                                                          | pass                                                                                                                                                                |
| 18 Solar parity       | `npm run check:solar-parity`                                                                  | pass                                                                                                                                                                |
| 19 Content            | `validate:radical-content`, `validate:grammar-content`, `validate:chengyu-content`            | pass                                                                                                                                                                |
| 20 Closure            | `npm run check:closure`                                                                       | pass                                                                                                                                                                |
| 21 Commit message     | `npm run check:commit-message`                                                                | pass                                                                                                                                                                |
| Close check           | `npm run epic:close -- --check`                                                               | pass after ticking the met AC (see Decisions for the unbuilt items)                                                                                                 |

**Surface table**

| Surface                                            | Outcome                                                                                             |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `docs/README.md`, `docs/coverage.md`               | regenerated; `check:system-map` passes (A1 20, A2 23, A4 23 active)                                 |
| `docs/guides/design/spine-usage.md`                | spine canary updated to 144                                                                         |
| `docs/architecture.md`, `README.md`, guides        | not edited in this close; the backend counts were aligned in e93de9d8                               |
| epic and story docs                                | statuses, commits and AC boxes set in this close                                                    |
| `docs/planning/epics/epic-37.md`, `epics-25-49.md` | `epic-status: completed`; roadmap and sequencing rows set to completed                              |
| `.github/` rules                                   | `.github/page-inventory.json` gained the `/learn/speaking-prompt` row in 37-6; no rule file changed |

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
- **Audio cue (built):** completion plays a short two-note chime generated locally (880 Hz then 660 Hz,
  about 0.64 s, 16-bit mono 44.1 kHz WAV, 56 KB, no third-party file) at `public/audio/speaking-chime.wav`.
  `useCompletionChime` loads it as a `PlayableItem` and plays it once through the shared `AudioManager`;
  the manager's autoplay and muted policy applies, and a blocked or rejected play is silent and non-fatal
  (the `role="status"` message is the primary signal). The shared audio module carries no user mute setting.
- **Deferral — log form note and session type:** the log form carries minutes only. The log request has no
  note or subtype field; adding them needs a log-request schema change in a later epic.
- **Gate 11 nits (frontend audit PASS, 0 important):** the completion chime is not stopped on unmount;
  Retry on the settings speaking section swaps it to the skeleton and loses focus; the settings page uses a
  raw `h2` (and a raw `h1`). Earlier open nits: two primary fills on the dashboard, tutor-link duplication,
  barrel exports, no `PromptTimer` story. None changes an AC.
- **Gate 12 nits (backend audit PASS, 0 important):** `completedAt` can backdate into any past week, which can
  clear the zero-output flag; `GET /v1/speaking/status` has a nudge write side effect, so a failed
  `createNudge` fails the read; the two new count methods have no direct repository test; `promptId` is dead
  schema.
- **Note — chime length:** the plan said about 0.8 s; the built chime is 0.64 s. The 0.8 s figure was an
  estimate and is not matched; 0.64 s is the measured build.
- **Open — tutor URLs:** the iTalki and Preply URLs returned HTTP 200 on 2026-12-19; the owner confirms they
  are the intended landing pages.
- **Timer is a text node:** spine has no timer component, so the timer is a styled `role="timer"` text.
- **Zero-output rule as built:** consecutive zero weeks are counted back at most 8 weeks, the guardrail
  flags at 2 or more, and the "SRS or reading activity" condition is read across the whole streak.
- **Banner behaviour:** the zero-output banner shows on every load while the guardrail is active, not once per
  week (the flag event and `SpeakingNudge` row are once per week). Roles: the `warn` banner is `role="alert"`,
  the info below-pace nudge is `role="status"`.
- **`SpeakingStatus` fields as built:** `weekMinutes`, `paceMinutes`, `consecutiveZeroWeeks`,
  `guardrailActive`, `belowPace`, `isoWeekKey` (plus `targetMinutes` and `tutorLinks`).
- **Queue fixes in place (ae89ecb4):** a queued log rejected with a non-retryable 4xx (not 408 or 429) is
  dropped; network errors, 5xx, 408 and 429 stay queued. The queue is per user
  (`speakingGuardrail.pendingLogs.<userId>`).
- **Limitation — below-pace nudge is per device:** the once-per-week below-pace nudge is remembered in
  `localStorage`, so it repeats on another device or browser.
