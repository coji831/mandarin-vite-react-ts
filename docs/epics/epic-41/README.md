---
purpose: "Epic 41 pack — Path-Switch Bridge: carryover summary, four-tier gap queue, recognition-before-handwriting lock, daily cap, one-way Fast Casual to Standard HSK bridge"
status: planned
last-verified: 2026-12-20
type: planning
---

# Epic 41: Path-Switch Bridge

**Status:** planned — the binding text is [`docs/planning/epics/epic-41.md`](../../planning/epics/epic-41.md), which wins on conflict. Readiness: `npm run epic:ready -- 41` READY (dependencies 27, 30, 35, 36, 39, 40 all completed). Carries MVP-13. Unidirectional in v1 (Fast Casual to Standard HSK). Blocks 47; 48 is the release gate.

## Goal

A Fast Casual learner becomes a Standard HSK learner without losing a word they already speak. Credit is transferred from four-dimensional state, not re-earned, and the missing work is sequenced as a queue rather than a wall.

## Scope

**In:**

- **Carryover summary:** an explicit count of what transferred (spoken words credited as audio-and-meaning mastered, recognition credit from the pivot) and the exact residual by tier, rendered before the HSK dashboard loads. Mastery reads Epic 35's `isMastered` and `getStudiedSet` from `packages/shared-constants` (`src/mastery.js`); no Epic 41-local mastery rule.
- **Four-tier gap queue** in the technical spec's order: Tier 1 recognition of HSK 1-2 characters the learner cannot read, Tier 2 the HSK 1-2 handwriting subset, Tier 3 grammar on already-known words, Tier 4 unseen HSK vocabulary. Cap of 10 queue items per build.
- **Recognition-before-handwriting lock:** a Tier 2 writing item stays `locked_pending_recognition` until its `digital_recognition` row has `studyCount > 0`. A bridge request for a locked item returns `BRIDGE_TIER_LOCKED` (409). UI badge "Unlocks after Tier 1 Recognition" (UI-FIX-06); the daily cap carries a "Daily Bridge Cap" tooltip.
- **Daily bridge cap:** 10 new bridge items per day, metered alongside spoken reviews; stored on `PathTransitionEvent.daily_bridge_cap`, not learner-editable in v1.
- **Persistence (F-08):** `BridgeQueueItem` (per-learner queued item and tier) and `PathTransitionEvent` (append-only transition record). Both ride this epic's migration, which is story 41-1. Epic 47 reads them as a consumer.
- **Idempotency (F-08):** `POST /v1/bridge/confirm` takes an `Idempotency-Key`; a replay returns the existing transition and writes no second `PathTransitionEvent`, no duplicate `BridgeQueueItem` rows and no second credit run.
- **Beginner audio suppression (PS-02):** a carried-over item marked audio-and-meaning mastered is excluded from beginner Pinyin and isolated audio-intro drills on the Standard track.
- **Partial mastery preserves intervals:** in-progress SRS timestamps carry across the switch unchanged.
- **Spoken retention maintenance:** carried-over words stay in low-frequency review so oral speed does not decay.
- **Degradation path:** if a learner's state cannot be reconciled, the bridge falls back to explicit manual level placement (the PoC-3 fallback) and says so in the UI.

**Out:** bidirectional switching and the reverse Q6 credit (post-v1, EXP-02); phrase-level or chunk-level matching (not v1); an exam readiness score (not v1); analytics dashboards (not v1). Q6 ruling (owner-approved 2026-12-15): a goal-profile edit that writes `track` is record-level only, with no reverse credit, no state rewrite and no history backfill.

**Decisions (owner delegated; the recommendation was taken, 2026-12-20):**

- _Daily bridge cap_ = 10 new items per day, stored on `PathTransitionEvent.daily_bridge_cap`, not learner-editable. Owned by 41-3 (cap in the builder) and 41-1 (column).
- _Tier 2 unlock_ = a `digital_recognition` row with `studyCount > 0`, read via `getStudiedSet(rows, { skillDimension: "digital_recognition" })` (`packages/shared-constants/src/mastery.js:57`). This is a passing-familiarity signal, not mastery. `isMastered` is not used on `digital_recognition`: it only accepts `audio_spoken` (`mastery.js:28`). A stricter threshold would change Epic 35's locked predicate, which this epic does not do. Owned by 41-3 and 41-5.
- _`TRACK_SOURCES` addition_ = a new `BRIDGE: "bridge"` member on `TRACK_SOURCES` in `packages/shared-constants/src/learning-tracks.js:21-25`, an additive edit to Epic 30's seam (existing members `GOAL_ROUTER`, `MANUAL`, `MIGRATION` unchanged). Owned by 41-4.
- _Wizard step names_ (proposed): review carryover, review residual by tier, confirm daily cap, result. Owned by 41-8.
- _Tooltip import_: spine `Tooltip` is named in the design note but is absent from `.github/component-registry.json` (no match), and `@coji831/spine-react` is not installed in this checkout. The import is confirmed at build time in 41-8 and the result is recorded there.
- _Tier 3 grammar linkage_: `GrammarPattern.required_item_ids` is not in `apps/backend/prisma/schema.prisma` (no match). Recommended default: resolve a pattern's items through `GrammarExample.segments[].entityId` (`schema.prisma`, `model GrammarExample`, `segments Json`) and add no column. 41-3 records which path it took.

## Seam contracts

The types, routes and events this epic owns. A consumer reads these, never this epic's code.

- `PathTransitionEvent` — Prisma model (new, 41-1). Fields: `transition_id`, `user_id`, `from_track`, `to_track`, `target_hsk_level`, `carried_audio_count`, `carried_recognition_count`, `daily_bridge_cap`, `triggered_at`, `confirmed_at`. Append-only. Consumed by 41-4 (writer), 41-9 (evidence), Epic 47 (switch instrument).
- `BridgeQueueItem` — Prisma model (new, 41-1). Fields: `bridge_item_id`, `transition_id`, `user_id`, `tier` enum `tier_1_recognition | tier_2_handwriting | tier_3_grammar | tier_4_unseen_hsk`, nullable `language_item_id` and `grammar_pattern_id`, `unlock_status` `active | locked_pending_recognition | completed`, `scheduled_day_offset`. Consumed by 41-3, 41-4, 41-5, 41-8.
- `POST /v1/bridge/confirm` — new route (not in `ROUTE_PATTERNS` today; 41-4 adds `bridgeConfirm`). Header `Idempotency-Key`. Writes `PathTransitionEvent`, `BridgeQueueItem` rows and the track change in one transaction. Consumed by 41-8.
- `POST /v1/bridge/items/{bridge_item_id}/complete` — new route (41-5 adds `bridgeItemComplete`). 409 `BRIDGE_TIER_LOCKED` while `unlock_status == 'locked_pending_recognition'`. Consumed by 41-8.
- Error `BRIDGE_TIER_LOCKED` — API error contract (F-08). 409. Registered in the error catalogue `ERROR_MESSAGES` and `BRIDGE_ERROR_STATUS` (`packages/shared-constants/src/index.js`, typed in `index.d.ts`).
- Error `BRIDGE_NOT_FAST_CASUAL` — 409 on `POST /v1/bridge/confirm` for a learner not on `fast_casual`. Registered in the same catalogue (`ERROR_MESSAGES`, `BRIDGE_ERROR_STATUS`).
- `TRACK_SOURCES.BRIDGE` — additive member of Epic 30's `TRACK_SOURCES`. Track write goes through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.BRIDGE)` (`apps/backend/src/modules/progression/services/LearnerTrackService.ts`), which appends a `LearnerTrackHistory` row with `source = "bridge"`.

## Stories

| #    | Story                                | Status  | Commit |
| ---- | ------------------------------------ | ------- | ------ |
| 41-1 | Schema migration (backend)           | planned | —      |
| 41-2 | Carryover calculator (pure)          | planned | —      |
| 41-3 | Gap queue builder (pure)             | planned | —      |
| 41-4 | Confirm transaction                  | planned | —      |
| 41-5 | Complete route and tier lock         | planned | —      |
| 41-6 | SRS carry and maintenance            | planned | —      |
| 41-7 | Carryover summary and degradation UI | planned | —      |
| 41-8 | Transition wizard and gap queue UI   | planned | —      |
| 41-9 | Verification artifact                | planned | —      |

Order: 41-1 first (migration, via the Prisma protocol: `db:generate`, then `db:migrate`; no hand-edited migration SQL). 41-2 and 41-3 are pure and independent of 41-1. 41-4 needs 41-1 through 41-3. 41-5 needs 41-4. 41-6 needs 41-4. 41-7 and 41-8 need the API contracts (41-4, 41-5). 41-9 runs last.

## Acceptance criteria

Mapped one-to-one to the binding epic's rough AC (`docs/planning/epics/epic-41.md`); the binding text is not reworded.

- [ ] AC1 — a simulated Month-4 profile (300 mastered `audio_spoken` words) switches with zero duplicate lexical rows and 100% of `audio_spoken` retained. (41-9)
- [ ] AC2 — the carryover summary's counts equal the state they were computed from (property test on a generated learner). (41-2)
- [ ] AC3 — no writing item appears before its character's recognition passes, on a queue built from a zero-recognition profile. (41-3)
- [ ] AC4 — the daily cap holds across a simulated week; the queue never exceeds the cap on day one. (41-3, 41-6)
- [ ] AC5 — existing SRS intervals survive the switch unchanged (timestamp equality). (41-6)
- [ ] AC6 — the unreconcilable path lands on manual placement and says so in the UI. (41-7, 41-9)
- [ ] AC7 (UI-FIX-06) — Tier 2 rows show the "Unlocks after Tier 1 Recognition" badge and the daily cap carries the Daily Bridge Cap tooltip (UI test). (41-8)
- [ ] AC8 (`BRIDGE_TIER_LOCKED`) — a bridge request for a Tier 2 item whose recognition is not passing returns 409 `BRIDGE_TIER_LOCKED` (API contract test). (41-5, 41-9)
- [ ] AC9 (persistence) — the switch writes `BridgeQueueItem` rows and one `PathTransitionEvent`; the Month-4 simulation asserts both. (41-4, 41-9)
- [ ] AC10 (idempotency) — a retried confirm with the same `Idempotency-Key` returns the existing transition and writes no second `PathTransitionEvent` and no duplicate `BridgeQueueItem` rows. (41-4, 41-9)
- [ ] AC11 (PS-02) — a mastered-audio carried-over word is excluded from beginner Pinyin and isolated audio-intro drills. (41-6)

## Deferrals

- Bidirectional switching and the reverse Q6 credit -> EXP-02 (post-v1 reverse bridge).
- Phrase-level and chunk-level matching -> not v1.
- Exam readiness score -> not v1.
- Analytics dashboards -> not v1.

**Carry-forwards (review fixes, 2026-12-20):**

| Item                                                                                                                                                                                             | Receiver                                                                                                                                                                                            | Reason and evidence                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 41-6 AC11 PS-02 bridge-side filter (`filterPs02Drills`) has no production caller                                                                                                                 | Epic 35 composer: `StudyQueueCandidateProvider` (`apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts`)                                                                          | The bridge has no drill composer and no item-list read route; the study module cannot be imported from the bridge module. The Standard-track suppression is already applied there by `isMastered` over `audio_spoken`. |
| Client wiring: the complete route (`POST /v1/bridge/items/:id/complete`) is not called from the client; per-item Tier 2 badge and queue item rows are not reachable in the UI (41-8 AC7 partial) | Unassigned, owner decision needed. Not 47 (telemetry only) and not 48 (names only the bridge flags and the `/bridge/*` API boundary). Not marked "not v1" because the gap queue is in scope (S-12A) | The carryover read returns per-tier counts only, so no item ids reach the client. Needs an item-list read route.                                                                                                       |

## Edge cases

- **Guest:** nothing is shown on the carryover summary or the gap queue; the surface renders null, not a wall (41-7, 41-8).
- **Empty:** zero carried counts render as zeros; an empty queue renders the Empty state (41-2, 41-7, 41-8).
- **Error:** manual level placement, with a stated reason in an Alert, never silent (41-7).
- **Loading:** a Skeleton at final dimensions blocks the dashboard until the carryover summary resolves (41-7).
- **Offline:** confirm is never auto-retried without its stored `Idempotency-Key`; the learner is told the confirm is pending (41-8).

## Verification (at close)

Filled at close. The verification table (gate, command, result) and the surface table are recorded here by `epic-close`.

| Gate   | Command              | Result                         |
| ------ | -------------------- | ------------------------------ |
| Tier 2 | `quality-gates` 6-20 | pending (epic not yet started) |

## Design note (UI epics only)

Archetypes (`docs/guides/design/page-archetypes.md`):

- 41-7 carryover summary: `reports` archetype (1200 px, browse).
- 41-8 transition flow: `wizard` archetype (720 px, focus; section 13). Progress plus "Step N of 4" text; no spine `Stepper`.
- 41-8 gap queue: `list` archetype (1200 px, browse).

Component set (`@coji831/spine-react` imported directly at the call site, or repo-owned):

- Repo: `PageShell`, `PageHeader`, `PageStack`, `PageGrid`, `Button`.
- Spine: `Badge`, `Progress`, `Alert`, `Tooltip`, `RadioGroup`, `Input`, `Box`, `Empty`.

Rules:

- Every visual value reads `var(--token)`; no page `max-width`, no centring wrapper, no page CSS grid (the page-anatomy law).
- Badge "Unlocks after Tier 1 Recognition" only; no lock icon and no Card `locked` prop.
- Tooltip copy: "Daily Bridge Cap: new bridge items are added at 10 per day, alongside your spoken reviews."
- Manual-placement banner is an `Alert`, never silent.
- Guest renders `null` on both surfaces.
- Loading is a Skeleton at final dimensions.
- Wizard focus moves to the new step heading; step changes are announced in a live region.

States per surface (each surface lists all eight): default, hover, focus-visible, active, disabled, loading, empty, error.
