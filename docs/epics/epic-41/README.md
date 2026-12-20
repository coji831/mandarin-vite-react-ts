---
purpose: "Epic 41 pack — Path-Switch Bridge: carryover summary, four-tier gap queue, recognition-before-handwriting lock, daily cap, one-way Fast Casual to Standard HSK bridge"
status: completed
last-verified: 2026-12-20
type: planning
---

# Epic 41: Path-Switch Bridge

**Status:** completed — nine stories completed on `epic-41-path-switch-bridge`; all 11 acceptance criteria met (AC11 / PS-02 proven by a test, see the close record). The binding text is [`docs/planning/epics/epic-41.md`](../../planning/epics/epic-41.md), which wins on conflict. Readiness at plan time: `npm run epic:ready -- 41` READY (dependencies 27, 30, 35, 36, 39, 40 all completed). Carries MVP-13. Unidirectional in v1 (Fast Casual to Standard HSK). Blocks 47; 48 is the release gate.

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

| #    | Story                                | Status    | Commit                                                                 |
| ---- | ------------------------------------ | --------- | ---------------------------------------------------------------------- |
| 41-1 | Schema migration (backend)           | completed | db0c4210                                                               |
| 41-2 | Carryover calculator (pure)          | completed | ffc60558                                                               |
| 41-3 | Gap queue builder (pure)             | completed | 23bbce50                                                               |
| 41-4 | Confirm transaction                  | completed | 6180c4d4                                                               |
| 41-5 | Complete route and tier lock         | completed | e57164bf                                                               |
| 41-6 | SRS carry and maintenance            | completed | 32ac1b31                                                               |
| 41-7 | Carryover summary and degradation UI | completed | 023472b7                                                               |
| 41-8 | Transition wizard and gap queue UI   | completed | d8bfec96 (wizard); c5801700 (client wiring: GapQueue, complete action) |
| 41-9 | Verification artifact                | completed | 9fea1f9e (suite); 2363f135, 8ad6f453 (evidence and deferral records)   |

Order: 41-1 first (migration, via the Prisma protocol: `db:generate`, then `db:migrate`; no hand-edited migration SQL). 41-2 and 41-3 are pure and independent of 41-1. 41-4 needs 41-1 through 41-3. 41-5 needs 41-4. 41-6 needs 41-4. 41-7 and 41-8 need the API contracts (41-4, 41-5). 41-9 runs last.

## Acceptance criteria

Mapped one-to-one to the binding epic's rough AC (`docs/planning/epics/epic-41.md`); the binding text is not reworded.

- [x] AC1 — a simulated Month-4 profile (300 mastered `audio_spoken` words) switches with zero duplicate lexical rows and 100% of `audio_spoken` retained. (41-9)
- [x] AC2 — the carryover summary's counts equal the state they were computed from (property test on a generated learner). (41-2)
- [x] AC3 — no writing item appears before its character's recognition passes, on a queue built from a zero-recognition profile. (41-3)
- [x] AC4 — the daily cap holds across a simulated week; the queue never exceeds the cap on day one. (41-3, 41-6)
- [x] AC5 — existing SRS intervals survive the switch unchanged (timestamp equality). (41-6)
- [x] AC6 — the unreconcilable path lands on manual placement and says so in the UI. (41-7, 41-9)
- [x] AC7 (UI-FIX-06) — Tier 2 rows show the "Unlocks after Tier 1 Recognition" badge and the daily cap carries the Daily Bridge Cap tooltip (UI test). (41-8)
- [x] AC8 (`BRIDGE_TIER_LOCKED`) — a bridge request for a Tier 2 item whose recognition is not passing returns 409 `BRIDGE_TIER_LOCKED` (API contract test). (41-5, 41-9)
- [x] AC9 (persistence) — the switch writes `BridgeQueueItem` rows and one `PathTransitionEvent`; the Month-4 simulation asserts both. (41-4, 41-9)
- [x] AC10 (idempotency) — a retried confirm with the same `Idempotency-Key` returns the existing transition and writes no second `PathTransitionEvent` and no duplicate `BridgeQueueItem` rows. (41-4, 41-9)
- [x] AC11 (PS-02) — a mastered-audio carried-over word is excluded from beginner Pinyin and isolated audio-intro drills. (41-6; proof: test "carryover keeps the audio_spoken row unchanged (41-6), so a mastered row carried from the bridge is suppressed from audio_intro (PS-02, AC11)" in `apps/backend/src/modules/study/services/__tests__/StudyQueueCandidateProvider.test.ts`, commit abae86ae; control case passes. Receiver: Epic 35's composer, unchanged.)

## Deferrals

- Bidirectional switching and the reverse Q6 credit -> EXP-02 (post-v1 reverse bridge).
- Phrase-level and chunk-level matching -> not v1.
- Exam readiness score -> not v1.
- Analytics dashboards -> not v1.

**Carry-forwards (review fixes, 2026-12-20):**

| Item                                                                                                                                     | Receiver                                                                                                                                                                                                                                                                                                                                                                       | Reason and evidence                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 41-6 AC11 PS-02 bridge-side filter (`filterPs02Drills`) has no production caller                                                         | **Resolved (commit abae86ae)**: receiver is Epic 35's composer `StudyQueueCandidateProvider` (`apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts`), whose behavior is proven by the AC11 test in `apps/backend/src/modules/study/services/__tests__/StudyQueueCandidateProvider.test.ts`. The Epic 35 Incoming entry stays as the record of the receiver. | The bridge has no drill composer and no item-list read route; the study module cannot be imported from the bridge module. The Standard-track suppression is applied there by `isMastered` over `audio_spoken`, and the carryover leaves the `audio_spoken` row unchanged, so the drill is suppressed. |
| Client wiring: the complete route (`POST /v1/bridge/items/:id/complete`) and the per-item Tier 2 badge and queue rows (41-8 AC7 partial) | **Resolved 2026-12-20**, no receiver needed. `GET /v1/bridge/queue` (commit 439590f4) returns the queue items; `GapQueue` is wired in wizard step 2 with `completeBridgeItem` and 409 `BRIDGE_TIER_LOCKED` handled inline (commit c5801700).                                                                                                                                   | Was: the carryover read returns per-tier counts only, so no item ids reached the client. The item-list read route and the client wiring now exist; the Storybook story gap for `GapQueue` is a recorded open item in story 41-8 (not blocking).                                                       |

## Edge cases

- **Guest:** nothing is shown on the carryover summary or the gap queue; the surface renders null, not a wall (41-7, 41-8).
- **Empty:** zero carried counts render as zeros; an empty queue renders the Empty state (41-2, 41-7, 41-8).
- **Error:** manual level placement, with a stated reason in an Alert, never silent (41-7).
- **Loading:** a Skeleton at final dimensions blocks the dashboard until the carryover summary resolves (41-7).
- **Offline:** confirm is never auto-retried without its stored `Idempotency-Key`; the learner is told the confirm is pending (41-8).

## Verification (at close)

Recorded by `epic-close` on 2026-12-20 against HEAD `c5801700` plus the close commit.

| Gate    | Command                                                                                                                              | Result                                                                                                                                                                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6       | `npm run test:full`                                                                                                                  | PASS: 1968 tests passed                                                                                                                                                                                                                           |
| 7       | `npm run test-storybook --workspace=@mandarin/frontend`; `check:registry-stories`; `check:module-boundaries`; `check:page-inventory` | PASS: 211 story tests; registry, module boundaries (0 shared-direction violations) and page inventory (24 conforms, 2 diverges, pre-existing) pass                                                                                                |
| 8       | `npm run design:lint`                                                                                                                | PASS                                                                                                                                                                                                                                              |
| 10      | `npm run typecheck --workspace=@mandarin/backend`                                                                                    | PASS                                                                                                                                                                                                                                              |
| 11      | frontend-audit skill, bridge UI scope (`features/bridge`)                                                                            | PASS: foundation gate (`design-audit:foundation`) 0 findings; no literal colour or px in bridge UI; spine imported at the call site; no `apiClient` call in a component. Bounded scope. Open item: no Storybook story for `GapQueue` (story 41-8) |
| 12      | backend-audit skill, bridge module scope                                                                                             | PASS: error messages follow `Failed to {action} {resource}`; four bridge routes match `ROUTE_PATTERNS`; each route is on `OptionalAuthGuard` with a guest branch returning `null`                                                                 |
| 13      | `npm run check:system-map`; `npm run check:doc-links`; truth-check (below)                                                           | PASS after fix: spine canary in `docs/guides/design/spine-usage.md` restated 152 to 156 (derived count; epic 41 added spine imports); map regenerated                                                                                             |
| 14      | `npm run check:design-parity`                                                                                                        | PASS                                                                                                                                                                                                                                              |
| 15      | `npm run check:spine-parity`                                                                                                         | PASS                                                                                                                                                                                                                                              |
| 16      | `npm run check:class-catalog`                                                                                                        | PASS (160 classes)                                                                                                                                                                                                                                |
| 17      | `npm run check:load`                                                                                                                 | PASS                                                                                                                                                                                                                                              |
| 18      | `npm run check:solar-parity`                                                                                                         | PASS (25/25)                                                                                                                                                                                                                                      |
| 19      | `validate:radical-content`; `validate:grammar-content`; `validate:chengyu-content`                                                   | PASS                                                                                                                                                                                                                                              |
| 20      | `npm run check:closure`                                                                                                              | PASS                                                                                                                                                                                                                                              |
| 1-5, 21 | `npm run check:commit-message`; `npm run format:check`; `npm run build`; `npm run lint`                                              | commit-message PASS; format and lint run on the close commit's files                                                                                                                                                                              |

Tier 2 gate 9 is parked per `quality-gates`. Truth-check against code:

- Endpoints: `bridgeConfirm`, `bridgeCarryover`, `bridgeQueue`, `bridgeItemComplete` in `packages/shared-constants/src/index.js` match the controller routes in `apps/backend/src/modules/bridge/nest/bridge-nest.controller.ts`.
- Names: `apps/backend/src/modules/bridge/` and `apps/frontend/src/features/bridge/` exist; `CarryoverSummary`, `GapQueue` and `TransitionWizard` exist under `apps/frontend/src/features/bridge/components/`.
- Data source: the bridge services read Prisma through `BridgeRepository`; `BridgeQueueItem` and `PathTransitionEvent` are in `apps/backend/prisma/schema.prisma`.
- Links: `check:doc-links` reports 127 current, 127 baseline, 0 new, 0 stale.

## Surface table

| Surface                                                          | Result                                                                                |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                           | verified current; no bridge claim to correct                                          |
| `README.md`, `apps/backend/README.md`, `apps/frontend/README.md` | verified current; no epic 41 claim                                                    |
| `docs/knowledge-base/`, `docs/guides/`                           | verified current; `spine-usage.md` canary fixed (152 to 156)                          |
| `docs/coverage.md`, `docs/README.md` (generated)                 | regenerated by `generate:system-map`; `check:system-map` PASS                         |
| epic and story docs (41-1 to 41-9)                               | status completed, commit cited; story 41-3 and 41-6 "none yet" commit lines corrected |
| `.claude/rules/`                                                 | no rule changed by this epic (`git diff` empty)                                       |

## Close record

- **Status:** `completed`. All 11 AC met (AC1 to AC11 ticked).
- **AC11 proof:** test "carryover keeps the audio_spoken row unchanged (41-6), so a mastered row carried from the bridge is suppressed from audio_intro (PS-02, AC11)" in `apps/backend/src/modules/study/services/__tests__/StudyQueueCandidateProvider.test.ts`, commit abae86ae. Its control case passes. The production code is unchanged; Epic 35's `StudyQueueCandidateProvider` already suppresses the drill.
- **Epic-status:** flipped in `docs/planning/epics/epic-41.md` to `completed`; the binding text is otherwise unchanged.
- **Open items (not blocking):** no Storybook story for `GapQueue` (story 41-8). This is not an AC and is not claimed as done. `epic:close` also flags Epic 40 for a missing gate-11 PASS row; that predates this close and is outside its scope.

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
