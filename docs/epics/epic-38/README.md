---
purpose: "Epic 38 pack — Fast Casual Loop: goal, scope, seam contracts, story table, acceptance criteria, deferrals, edge cases, design note, decisions"
status: completed
last-verified: 2026-12-19
type: planning
---

# Epic 38: Fast Casual Loop

**Status:** completed — closed 2026-12-19; planned 2026-12-19 on the binding text [`docs/planning/epics/epic-38.md`](../../planning/epics/epic-38.md) (wins on conflict). Carries MVP-09, implements BM-4. Depends on 27, 28, 29, 30, 31, 35, 36 (all `completed`; `npm run epic:ready -- 38` is READY). Blocks 39, 40, 47, 48.

## Goal

A spoken-first track, 80/20/0: listening-speaking 75-85%, reading 15-25%, writing exactly 0, served by the existing review and quiz routes. Epic 40 owns the 65-70/30-35 post-pivot band.

## Scope

**In:**

- A `fast_casual` composer branch behind `GET /v1/study/queue`, replacing `emptyResponse(LEARNING_TRACKS.FAST_CASUAL)` at `StudyQueueComposer.ts:191-192`.
- Band contract and rank priority for `casualSpokenRank <= 200`.
- Writing closed on every write and read path (queue, quiz pool, `POST /v1/review/result`).
- The `fast_casual` preview adapter registered into the `fastCasual: null` slot of `createLoopPreviewProviderMap` (`loop-preview-provider-map.ts:20`).
- Audio-first session shape (5 s answer window, replay) and the dashboard audio-first rail.

**Out:** pivot and preview (40); reader render modes (39); any handwriting content; a Fast Casual home; a grammar block; tone-pair drills (shared gate in 29).

## Seam contracts

- `FAST_CASUAL_BAND_BOUNDS` — `packages/shared-constants/src/study.js` plus `.d.ts`; band min/max per block — queue composer, band test, dashboard rail.
- `FAST_CASUAL_RESPONSE_WINDOW_MS = 5000` — same file — composer, session UI.
- `StudyQueueItem.responseWindowMs?` and `replayAllowed?` — additive optional; `standard_hsk` responses unchanged — session UI.
- `fast_casual` queue response — `skillWeights.writing = {0, 0}`, blocks limited to `listening_speaking` and `reading_recognition`, no grammar items — dashboard rail, tests.

Reused, not owned: `HANDWRITING_SUPPRESSED`, `POST /v1/study/handwriting/rate`, `RequireToneGateGuard` (Epic 36 completed). 38 does not write `track`; `LearnerTrackService.setTrack` is the only writer.

## Premise corrections (re-measured from the tree, 2026-12-19)

- Epic 36 is completed. The handwriting route and error code exist at `handwriting-nest.controller.ts:72-95`, tested at `handwriting-rate.http.test.ts:115-120`.
- The binding text's claim that `review-nest.controller.ts:123-127` ignores `skillDimension` is stale: the controller forwards it (`:99`, `:188`, `:200-201`; Epic 35 / Story 35-3).
- The real gap: `POST /v1/review/result` with `skillDimension=handwriting` must be rejected for `fast_casual`. Story 38-3 closes it and starts by measuring `ReviewService.ts:402-460`.
- The tone-gate route-matrix queue half exists (`study-queue.http.test.ts:84`, Story 35-5); 38-2 adds only a `fast_casual` case.
- The preview slot is `fastCasual: null` in `loop-preview-provider-map.ts:20`; no `FastCasualLoopPreviewProvider` class exists yet, 38-5 creates it.

## Stories

| #    | Story                                                                                    | Status    | Commit             |
| ---- | ---------------------------------------------------------------------------------------- | --------- | ------------------ |
| 38-1 | [Band contract](story-38-1-band-contract.md)                                             | completed | 0edbf466           |
| 38-2 | [Fast casual queue composer](story-38-2-queue-composer.md)                               | completed | 874dc1c4           |
| 38-3 | [Write-path suppression and quiz pool](story-38-3-write-path-suppression.md)             | completed | 4ef6189d           |
| 38-4 | [Band test and track switch](story-38-4-band-test-track-switch.md)                       | completed | 2d6a50d3           |
| 38-5 | [Fast casual preview provider](story-38-5-preview-provider.md)                           | completed | 07d50f80           |
| 38-6 | [Audio-first queue shape and Top-200 audio check](story-38-6-audio-first-queue-shape.md) | completed | 0f9af11b           |
| 38-7 | [Audio-first session UI](story-38-7-audio-first-session-ui.md)                           | completed | 0ebdcf2f           |
| 38-8 | [Dashboard audio-first rail](story-38-8-dashboard-rail.md)                               | completed | bdf4a7ea, 400e2776 |
| 38-9 | [Close](story-38-9-close.md)                                                             | completed | this commit        |

## Acceptance criteria

- [x] For `fast_casual`, no queue response contains a handwriting item and no writing format is in the quiz pool (integration test over a generated learner). _Met: 38-2, 38-3; the quiz-pool half is exercised with a test format because no registered format writes handwriting (carry-forward e)._
- [x] Rating handwriting, via `POST /v1/study/handwriting/rate` or `POST /v1/review/result` with `skillDimension=handwriting`, returns `HANDWRITING_SUPPRESSED` for `fast_casual`. _Met: 38-3._
- [x] Over a simulated week the shares land in 75-85 / 15-25 / exactly 0. _Met: 38-4, measured 80.0 / 20.0 / 0._
- [x] Glue words with `casualSpokenRank <= 200` are reachable and ranked ahead of lower-ranked words. _Met: 38-2._
- [x] Switching to `standard_hsk` re-admits writing on the next request, no restart or logout. _Met: 38-4._
- [x] `fast_casual` preview adapter registered; dashboard rail shows server bands only. _Met: 38-5, 38-8._

## Edge cases

- Guest: `activeTrack` null, empty queue, ratings 401.
- Null track: empty, never defaulted.
- Empty or short pool: the band shrinks, writing stays 0, never back-filled.
- Error: retryable state. Loading: skeleton, not a spinner alone.
- Offline: replay cached audio only; ratings are not queued.
- Audio failure: text fallback; the answer window pauses.

## Deferrals

- Pre-generated two-speed audio (28 D4) -> not v1 (runtime synthesis via `POST /v1/tts`); no `EXP` id exists for it.
- Live-synthesis probe -> owner-run opt-in check recorded in the verification artifact, not CI.
- Measured spoken frequency replacing the rank order -> not v1.
- 65-70/30-35 band -> Epic 40.
- Reading render modes -> Epic 39.
- Vendor tone scorer (31 M2) -> Epic 31 M2, not a blocker.
- Spine `AudioPlayer` and a `Progress` time bar -> owner-scope follow-ups, not built here.

## Verification (at close)

Measured 2026-12-19 on branch `epic-38-fast-casual-loop` at HEAD `400e2776` (plus the close edits). Raw output: `logs/gate6-test-full-20261219.log`, `logs/gate7-storybook-20261219.log`. No unknown red; no known-failures entry (`docs/guides/testing/known-failures.md`) was needed for a red result. KF-005 matched as expected: `check:doc-links` 127 current = 127 baseline, 0 new, 0 stale.

| Gate | Command                                                                                                                                                | Result                                                                                                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `npm run format:check`                                                                                                                                 | pass                                                                                                                                                                                                                 |
| 2    | `npm run lint`                                                                                                                                         | pass (0 errors, 30 warnings, all frontend; Epic 30 recorded 29)                                                                                                                                                      |
| 3    | `npm run lint:css --workspace=@mandarin/frontend`                                                                                                      | pass (0 errors, 6 warnings)                                                                                                                                                                                          |
| 4    | `npm run build`                                                                                                                                        | pass                                                                                                                                                                                                                 |
| 5    | `npm test`                                                                                                                                             | pass (changed scope, run per story)                                                                                                                                                                                  |
| 21   | `npm run check:commit-message`                                                                                                                         | pass (every checked commit follows the template)                                                                                                                                                                     |
| 6    | `npm run test:full`                                                                                                                                    | pass, exit 0: 200 files / 2104 tests and 227 files / 1731 tests                                                                                                                                                      |
| 7    | `npm run test-storybook --workspace=@mandarin/frontend; npm run check:registry-stories; npm run check:module-boundaries; npm run check:page-inventory` | pass: storybook 48 files / 190 tests; the three ledgers exit 0                                                                                                                                                       |
| 8    | `npm run design:lint`                                                                                                                                  | pass (0 errors, 0 warnings)                                                                                                                                                                                          |
| 9    | parked 2026-12-13 (`tier2-notes.md`)                                                                                                                   | not a gate                                                                                                                                                                                                           |
| 10   | `npm run typecheck --workspace=@mandarin/backend`                                                                                                      | pass                                                                                                                                                                                                                 |
| 11   | `.claude/skills/frontend-audit/SKILL.md`                                                                                                               | frontend audit PASS, re-run read-only after fix commit 90ae857 (findings 1-4 verified fixed)                                                                                                                         |
| 12   | `.claude/skills/backend-audit/SKILL.md`                                                                                                                | backend audit PASS (0 high, 0 medium, 4 low: trackReader null default in QuizService and ReviewService; quiz.module deep import of LearnerTrackService; quiz 403 reuses the "rate" message; quiz-pool guard dormant) |
| 13   | `npm run check:system-map; npm run check:doc-links`                                                                                                    | check:system-map pass; check:doc-links 127 = baseline, KF-005                                                                                                                                                        |
| 14   | `npm run check:design-parity`                                                                                                                          | pass (45 token/var pairs)                                                                                                                                                                                            |
| 15   | `npm run check:spine-parity`                                                                                                                           | pass (91 canonical, 2 override, 48 domain)                                                                                                                                                                           |
| 16   | `npm run check:class-catalog`                                                                                                                          | pass (160 classes)                                                                                                                                                                                                   |
| 17   | `npm run check:load`                                                                                                                                   | pass (always-on 5,512 B, worst path 28,846 B)                                                                                                                                                                        |
| 18   | `npm run check:solar-parity`                                                                                                                           | pass                                                                                                                                                                                                                 |
| 19   | `npm run validate:radical-content; npm run validate:grammar-content; npm run validate:chengyu-content`                                                 | pass (148 grammar patterns, 55 idioms)                                                                                                                                                                               |
| 20   | `npm run check:closure`                                                                                                                                | pass (0 genuinely dangling)                                                                                                                                                                                          |

One finding fixed in this commit: gate 13's spine canary in `docs/guides/design/spine-usage.md` read 144 importing files and the script derives 147 (`check:doc-links` failed on it before the fix, passes after).

## Surface table

| Surface                                               | Outcome                                                                                                                                                                                                                 |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                | stale on two claims (`fast_casual` -> empty blocks; `fastCasual` slot `null` until Epic 38); fixed, dates bumped                                                                                                        |
| `README.md`                                           | goal-router line said the `fast_casual` preview slot was empty until Epic 38; fixed                                                                                                                                     |
| `apps/backend/README.md`                              | `GET /v1/goal-router/preview` and `GET /v1/study/queue` rows were stale; fixed against `ROUTE_PATTERNS.studyQueue` and the provider map                                                                                 |
| `apps/frontend/README.md`                             | Dashboard (`DailyPlanStrip` hidden for `fast_casual`), Goal Router (null slot) and Review sections were stale; fixed, `features/audio-first` described                                                                  |
| `apps/frontend/src/features/README.md`                | `audio-first` row added, date bumped; its pre-existing "8 of 18 features documented" count and missing rows for `speaking-guardrail` and `writing-practice` are not Epic 38 drift (21 feature dirs now) — open item     |
| `docs/knowledge-base/` and `docs/guides/`             | no Epic 38 practice extracted (no debugging over 1 h, no reusable pattern beyond the band contract, which is in `shared-constants`); `docs/guides/design/spine-usage.md` canary fixed. Verified current otherwise       |
| `docs/coverage.md` and the generated `docs/README.md` | regenerated by `npm run generate:system-map`                                                                                                                                                                            |
| epic and story docs                                   | stories 38-1..38-9 `completed` with commits, story ACs boxed, the epic ACs boxed; `docs/planning/epics-25-49.md` row 38 `completed`; `docs/planning/epics/epic-38.md` `epic-status: completed` (the one permitted flip) |
| `.claude/rules/` rules changed                        | none changed by this epic (`check:load` pass)                                                                                                                                                                           |

## Truth-check

- **Endpoints:** `POST /v1/review/result` (`ROUTE_PATTERNS.reviewResult`), `POST /v1/study/handwriting/rate` (`studyHandwritingRate`), `GET /v1/study/queue` (`studyQueue`) exist in `packages/shared-constants/src/index.js`; `GET /v1/goal-router/preview` unchanged.
- **Names:** `FastCasualLoopPreviewProvider` (`apps/backend/src/modules/goal-router/providers/`), `band-allocator.ts`, `StudyQueueComposer`, `HandwritingSuppressedError`, `features/audio-first` (`AudioWindowCue`, `ResponseWindowCueView`, `AudioFirstStateView`) all exist.
- **Counts:** measured now: 21 frontend feature directories, 11 epic-38 commits ahead of `main`, and the test counts in the gate table; none carried forward.
- **Data source:** the fast_casual composer reads the same candidate repository as `standard_hsk`; guests and a null track return an empty queue.
- **Links, dates, tooling:** `check:doc-links` 0 new; touched docs dated 2026-12-19; Vitest only.

## Carry-forward (not fixed in this epic)

Each item has a proposed owner; the owner confirms or reassigns. None blocks an acceptance criterion.

| #   | Item                                                                                                                                                                       | Owner                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| a   | `GET /v1/review/items` does not send `responseWindowMs` or `replayAllowed`; the review UI falls back to the shared 5 s constant on `fast_casual`                           | Proposed Epic 40 (pivot reads review items on both tracks); a contract change needs the owner               |
| b   | The quiz question still shows its own `AudioPlayer` beside the new replay button                                                                                           | Owner scope question, proposed Epic 39 (render modes)                                                       |
| c   | Spine has no `AudioPlayer` component                                                                                                                                       | Owner follow-up: a spine change or a scope decision (Decision 3)                                            |
| d   | The guest `Empty` state on the audio-first surfaces is unreachable (guests have no track)                                                                                  | Proposed Epic 40, remove or reroute with the pivot surface                                                  |
| e   | `QuizService`'s `skillDimension` gate cannot trigger today: no registered quiz format sets the handwriting dimension. Defence in depth only                                | No action now; keep the gate and its test format, revisit in the first epic that registers a writing format |
| f   | The track reader in `QuizService` and `ReviewService` defaults to `null`, so the gate fails open if a future wiring omits it; make the dependency required                 | Epic 40 (next backend change to both services)                                                              |
| g   | `useReview.revealAnswer` counts option-type items in `pinyinTotal` (cosmetic, session summary stats)                                                                       | Epic 40                                                                                                     |
| h   | `useDailyPlan` does not refetch on a mid-session track switch until reload or retry                                                                                        | Epic 40 (the pivot is the switch surface)                                                                   |
| i   | `AudioWindowCue` has an always-true `enabled` prop (dead); `QuizSessionPage` submits `submitAnswer("", 0)` on expiry, recording a wrong attempt — confirm this is intended | Owner confirmation, then proposed Epic 39                                                                   |
| j   | The live TTS probe (`apps/backend/scripts/verify/probe-top200-tts.ts`, `TTS_PROBE_LIVE=1`) was NOT run: billable                                                           | Owner-run opt-in check                                                                                      |
| k   | The gated-state description in `DailyPlanStripView` still says "standard plan"                                                                                             | Epic 40                                                                                                     |

The receiving epic files (`docs/planning/epics/epic-39.md`, `epic-40.md`) are binding text and are not edited here; the proposal is recorded in this README and the receiving epic picks it up at its own plan step.

## Design note (UI epics only)

Surfaces: `/practices/review` and `/practices/quiz` (`paths.ts:49-50`), plus `DailyPlanStripView` (`DashboardSections.tsx:71` hides it for `fast_casual` today). No new archetype.

| Need          | Component                                  |
| ------------- | ------------------------------------------ |
| Replay        | shared `Button` with `Icon` "audio"        |
| Answer window | spine `Chip` text: "5 s", then "Time's up" |
| Error         | spine `Alert` with retry                   |
| Empty         | spine `Empty`                              |
| Loading       | spine `Skeleton`                           |

States: default, hover, focus-visible, active, disabled (replay while synthesising), loading (skeleton), empty (no spoken pool), error (retryable), audio-failed (text fallback, window paused), expired ("Time's up", answer revealed).

Accessibility: native button; focus-visible 2px ring at 3:1; targets 24px minimum, 44px for the primary action; `role="status"` for window announcements; reduced-motion shows static text; `--duration-*` tokens only; no hardcoded colour, spacing or z-index.

## Decisions taken under delegation

Taken on the owner's delegation ("use the recommendation"), 2026-12-19. The binding epic text is unchanged.

1. **Response window:** 5 s after each prompt, replay allowed; the 15-minute timer is the only time control. (38-1, 38-6, 38-7)
2. **Band tolerance:** 75-85 / 15-25 / exactly 0. (38-1, 38-4)
3. **Spine audio gap (G1):** interim native `<audio>` via the existing hook plus shared `Button`; spine `AudioPlayer` is an owner-scope follow-up. (38-7)
4. **Countdown (G2):** `Chip` text only; no `Progress` time bar in v1. (38-7)
5. **Expiry (G3):** the window expires without auto-advance; the answer is revealed and the learner rates it; the 15-minute timer stays the only time control. (38-7)
