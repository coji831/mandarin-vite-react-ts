---
purpose: "Epic 38 pack — Fast Casual Loop: goal, scope, seam contracts, story table, acceptance criteria, deferrals, edge cases, design note, decisions"
status: planned
last-verified: 2026-12-19
type: planning
---

# Epic 38: Fast Casual Loop

**Status:** planned

Planned 2026-12-19 on the binding text [`docs/planning/epics/epic-38.md`](../../planning/epics/epic-38.md) (wins on conflict). Carries MVP-09, implements BM-4. Depends on 27, 28, 29, 30, 31, 35, 36 (all `completed`; `npm run epic:ready -- 38` is READY). Blocks 39, 40, 47, 48.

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

| #    | Story                                                                                           | Status  | Commit |
| ---- | ----------------------------------------------------------------------------------------------- | ------- | ------ |
| 38-1 | [Band contract](story-38-1-band-contract.md)                                                    | planned | —      |
| 38-2 | [Fast casual queue composer](story-38-2-queue-composer.md)                                      | planned | —      |
| 38-3 | [Write-path suppression and quiz pool](story-38-3-write-path-suppression.md)                    | planned | —      |
| 38-4 | [Band test and track switch](story-38-4-band-test-track-switch.md)                              | planned | —      |
| 38-5 | [Fast casual preview provider](story-38-5-preview-provider.md)                                  | planned | —      |
| 38-6 | [Audio-first queue shape and Top-200 audio check](story-38-6-audio-first-queue-shape.md)        | planned | —      |
| 38-7 | [Audio-first session UI](story-38-7-audio-first-session-ui.md)                                  | planned | —      |
| 38-8 | [Dashboard audio-first rail](story-38-8-dashboard-rail.md)                                      | planned | —      |
| 38-9 | [Close](story-38-9-close.md)                                                                    | planned | —      |

## Acceptance criteria

- [ ] For `fast_casual`, no queue response contains a handwriting item and no writing format is in the quiz pool (integration test over a generated learner).
- [ ] Rating handwriting, via `POST /v1/study/handwriting/rate` or `POST /v1/review/result` with `skillDimension=handwriting`, returns `HANDWRITING_SUPPRESSED` for `fast_casual`.
- [ ] Over a simulated week the shares land in 75-85 / 15-25 / exactly 0.
- [ ] Glue words with `casualSpokenRank <= 200` are reachable and ranked ahead of lower-ranked words.
- [ ] Switching to `standard_hsk` re-admits writing on the next request, no restart or logout.
- [ ] `fast_casual` preview adapter registered; dashboard rail shows server bands only.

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

| Gate   | Command              | Result |
| ------ | -------------------- | ------ |
| Tier 2 | `quality-gates` 6-20 | —      |

## Design note (UI epics only)

Surfaces: `/practices/review` and `/practices/quiz` (`paths.ts:49-50`), plus `DailyPlanStripView` (`DashboardSections.tsx:71` hides it for `fast_casual` today). No new archetype.

| Need              | Component                                                      |
| ----------------- | -------------------------------------------------------------- |
| Replay            | shared `Button` with `Icon` "audio"                            |
| Answer window     | spine `Chip` text: "5 s", then "Time's up"                     |
| Error             | spine `Alert` with retry                                       |
| Empty             | spine `Empty`                                                  |
| Loading           | spine `Skeleton`                                               |

States: default, hover, focus-visible, active, disabled (replay while synthesising), loading (skeleton), empty (no spoken pool), error (retryable), audio-failed (text fallback, window paused), expired ("Time's up", answer revealed).

Accessibility: native button; focus-visible 2px ring at 3:1; targets 24px minimum, 44px for the primary action; `role="status"` for window announcements; reduced-motion shows static text; `--duration-*` tokens only; no hardcoded colour, spacing or z-index.

## Decisions taken under delegation

Taken on the owner's delegation ("use the recommendation"), 2026-12-19. The binding epic text is unchanged.

1. **Response window:** 5 s after each prompt, replay allowed; the 15-minute timer is the only time control. (38-1, 38-6, 38-7)
2. **Band tolerance:** 75-85 / 15-25 / exactly 0. (38-1, 38-4)
3. **Spine audio gap (G1):** interim native `<audio>` via the existing hook plus shared `Button`; spine `AudioPlayer` is an owner-scope follow-up. (38-7)
4. **Countdown (G2):** `Chip` text only; no `Progress` time bar in v1. (38-7)
5. **Expiry (G3):** the window expires without auto-advance; the answer is revealed and the learner rates it; the 15-minute timer stays the only time control. (38-7)
