---
purpose: "Epic 40 pack — Rolling Lag & the Pivot: readiness diagnostic, data-threshold pivot to clean hànzi, Pinyin-IME drill, pinned 0% Handwriting badge"
status: completed
last-verified: 2026-12-20
type: planning
---

# Epic 40: Rolling Lag & the Pivot

**Status:** completed — closed 2026-12-20 on the binding text [`docs/planning/epics/epic-40.md`](../../planning/epics/epic-40.md), which wins on conflict. Six of seven stories are completed; story 40-5 is deferred (see the close record below). AC5 (readiness values) is deferred to Epic 47 with the reason recorded under Deferrals. Carries MVP-11, MVP-12. Blocks 41 and 47 until they are planned; 48 follows transitively. Update 2026-12-25: story 40-5 is completed; both readiness values are now recorded (see its story doc).

## Goal

Get a Pinyin-first learner to character literacy without a wall and without a calendar. The pivot fires on the
count of mastered spoken words (`audio_spoken`), not on elapsed time, so it fits a learner who studies faster or
slower than an hour a day. At the threshold the reader defaults to clean hànzi, the Fast Casual composition
re-weights to 65-70 / 30-35 / 0, and a Pinyin-IME drill replaces handwriting on this track.

## Scope

**In:**

- **Readiness diagnostic:** trailing-7-day Pinyin-reveal dependency ratio and homophone-confusion clusters, surfaced
  as a one-sentence readiness indicator on the reports archetype. Diagnostic only; never a score, never blocks the pivot.
- **Pivot predicate (backend):** `track === 'fast_casual' && masteredSpoken >= PIVOT_MASTERED_SPOKEN_MIN`, with
  `isMastered` imported from `packages/shared-constants` (no local mastery rule). The threshold lives in
  `GATE_THRESHOLDS` and is clamped to [200, 300] by a load-time test.
- **Post-pivot composition:** a second band profile 65-70 / 30-35 / 0, selected only when pivoted.
- **Reader pivot:** preview of clean-hànzi mode before the switch; default becomes `clean_hanzi` after pivot;
  per-token tap-to-reveal preserved; the reader renders pre-pivot while the status loads.
- **Pinyin-IME drill:** Pinyin prompt, candidate selection, verify endpoint returns `is_correct`; a wrong candidate is
  recorded against `digital_recognition`. No handwriting on this track.
- **Reveal-tap logging:** `pinyin_reveal_logged` emitted through Epic 32's single writer (the leading churn indicator, read by 47).
- **Pinned 0% Handwriting badge:** on Fast Casual reader surfaces, beside the Epic 39 coachmark (UI-FIX-04, part 2).

**Out:** a calendar-based pivot; diagnostic placement tests; adaptive difficulty; anything that removes tap-to-reveal;
an adaptive sequencer (there is none in v1: the track's weighting composes the queue). Each deferral is closed under
**Deferrals** below.

**Edge cases** (named here, tested in the story that owns each):

- **Guest / no PhaseGate:** `pivoted` is false, the 0% Handwriting badge is hidden, the reader stays pre-pivot (S5, S7).
- **Track null or not `fast_casual`:** `pivoted` is false whatever the mastered count (S1).
- **Empty:** zero mastered spoken words gives `masteredSpoken: 0`; a zero-denominator readiness ratio is `null` and the
  indicator shows its empty state (S5).
- **Loading, error, offline:** the reader renders pre-pivot; the client never switches mode on its own (S6).
- **Calendar independence:** a learner whose state is unchanged across 120 simulated days keeps the same `pivoted`
  value (S1, AC1).
- **Threshold clamp:** a `PIVOT_MASTERED_SPOKEN_MIN` outside [200, 300] fails the load-time test (S1).

**BR pre-answers** (resolved from research/docs and the binding epic's `## BR pre-answers`, recorded 2026-12-20):

- _What counts toward the threshold?_ — `audio_spoken` rows whose mastery is `isMastered`. The storage is
  `SrsCardState` (`apps/backend/prisma/schema.prisma`, `model SrsCardState`), keyed `userId, itemType, itemId, skillDimension`,
  with the mastery columns `stabilityDays`, `productionSuccessCount`, `productionSessionCount` (`mastery.js:27`).
  **Correction to the binding text's storage names:** the BR pre-answer mentions `UserItemState`, `audio_spoken_status`
  and `digital_recognition_status`. None exists in `schema.prisma`; the same facts live as `skillDimension` values on
  `SrsCardState`. The binding epic text is not edited for this (it is not an AC change); the correction is recorded here.
- _Does the pivot apply to Standard HSK?_ — No. The check runs only when `track === 'fast_casual'`.
- _"Month 4" / "Week 4"?_ — Authoring language. No calendar date enters the scheduler.
- _Post-pivot mix?_ — 65-70% listening & speaking / 30-35% reading & typing / 0% writing. **Finding:** the Fast Casual
  bounds (`packages/shared-constants/src/study.js:33`, `FAST_CASUAL_BAND_BOUNDS`: 0.75-0.85 / 0.15-0.25 / 0) cannot
  hold this profile. S2 adds a separate post-pivot bounds constant; the existing bounds are unchanged.
- _Readiness raw signal?_ — Recommended default (owner delegated 2026-12-20): dependency ratio = trailing-7-day
  reveal taps / reader tokens opened; homophone-cluster count = trailing-7-day wrong IME candidates grouped by
  Pinyin syllable. Both diagnostic, never blocking.
- _Exact threshold inside [200, 300]?_ — Recommended default: `PIVOT_MASTERED_SPOKEN_MIN = 300` (band ceiling,
  matches the bridge profile), clamped to [200, 300].
- _Clean-hànzi preview?_ — A reader-mode preview inside the reader (S6), not Epic 30's loop previews
  (`apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts` returns `null` in M1).
- _Does the pivot write `track`?_ — No. Routing stays with Epic 30's goal router or Epic 41's bridge.
- _Reveal-tap event home?_ — Epic 32's `ActivityEvent` union, emitted through 32's single write path (S4).
- _IME drill mechanics?_ — Pinyin prompt, candidate selection; verify endpoint `POST /v1/study/typing/verify`.

## Seam contracts

The types, routes and events this epic owns. A consumer reads these, never this epic's code.

- `GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN` — `apps/backend/src/config/gate-thresholds.ts` (new key; value 300,
  clamped [200, 300]) — consumed by S1's predicate and S5's status.
- `pivoted` predicate — `track === 'fast_casual' && masteredSpoken >= threshold`, mastery via `isMastered`
  (`packages/shared-constants/src/mastery.js:27`) — consumed by S2 (profile selection) and S5 (status).
- `GET /v1/progression/pivot-status` — response `{ pivoted, track, masteredSpoken, threshold, readiness: { dependencyRatio, homophoneClusters } }` —
  consumed by S6 (reader) and S7 (badge, readiness sentence). **Not in `ROUTE_PATTERNS` today**
  (`packages/shared-constants/src/index.js`, progression block lines 21-27); S5 adds `progressionPivotStatus`.
- `POST /v1/study/typing/verify` — body `{ itemId, candidate }`, response `{ is_correct }` — consumed by S7 (IME drill).
  **Not in `ROUTE_PATTERNS` today**; S3 adds `studyTypingVerify`.
- `pinyin_reveal_logged` — `ActivityEvent` member — payload already in `packages/shared-types/src/index.ts` (`PinyinRevealLoggedPayload`,
  lines 505-511; union member line 440/551) and in `apps/backend/src/modules/activity/schemas/activity-event.schema.ts:234`.
  Emitted via `apps/backend/src/modules/activity/services/ActivityService.ts` — consumed by Epic 47 (fixtures).
- `PIVOT_SIGNAL` — `apps/backend/src/modules/readers/services/pivotSignal.ts` — the injection token stays; S5 replaces
  the always-false `PIVOT_SIGNAL_FIXTURE` (lines 20-23) with the real provider.

## Stories

| #    | Story                                    | Status    | Commit |
| ---- | ---------------------------------------- | --------- | ------ |
| 40-1 | Pivot threshold and predicate            | completed | —      |
| 40-2 | Post-pivot band profile                  | completed | —      |
| 40-3 | Typing verify endpoint                   | completed | —      |
| 40-4 | Reveal event through the activity writer | completed | —      |
| 40-5 | Pivot status and readiness               | completed | —      |
| 40-6 | Reader pivot wiring                      | completed | —      |
| 40-7 | IME drill and 0% Handwriting badge       | completed | —      |

Story docs: [story-40-1-pivot-threshold.md](story-40-1-pivot-threshold.md),
[story-40-2-post-pivot-profile.md](story-40-2-post-pivot-profile.md),
[story-40-3-typing-verify.md](story-40-3-typing-verify.md),
[story-40-4-reveal-event.md](story-40-4-reveal-event.md),
[story-40-5-pivot-status-readiness.md](story-40-5-pivot-status-readiness.md),
[story-40-6-reader-pivot-wiring.md](story-40-6-reader-pivot-wiring.md),
[story-40-7-ime-drill-badge.md](story-40-7-ime-drill-badge.md).

Build order: 40-1 and 40-4 first (no UI); 40-2 and 40-3 after 40-1; 40-5 after 40-1 and 40-4; 40-6 and 40-7 last.

## Acceptance criteria

- [x] The pivot fires at the configured mastered-word threshold in both directions of the boundary (199/200, 299/300),
      never on elapsed time: a learner whose state is unchanged across 120 simulated days keeps the same result.
      `PIVOT_MASTERED_SPOKEN_MIN` is test-asserted inside [200, 300]. The predicate is `isMastered`, imported from Epic 35, not redeclared. (S1)
- [x] After the pivot, the reader's default is clean hànzi, and tap-to-reveal still works per token. (S6)
- [x] Composition shifts into the 65-70 / 30-35 / 0 bands, and writing stays at zero. (S2)
- [x] IME drills present a Pinyin prompt and accept only the correct candidate; a wrong candidate is recorded against
      `digital_recognition`. (S3, S7)
- [x] UI-FIX-04 (part: pinned 0% Handwriting badge): the badge renders on the Fast Casual surfaces, and a component
      test asserts it. (S7)

## Deferrals

- **AC5 readiness values -> Epic 47.** The readiness explanation and the non-blocking behaviour are delivered (S5, S7),
  but the measured values are not recorded: `dependencyRatio` is always `null` and `homophoneClusters` is always `0`,
  because reader token opens and typing wrong-candidate events are not recorded yet. The inputs are reader token opens
  and typing candidate events (see `docs/planning/epics/epic-47.md`, "Incoming from Epic 40"). Owner approved closing this
  epic as `completed` with AC5 deferred to Epic 47 (2026-12-20).
- Calendar-based pivot -> not v1 (binding non-goal; AC1 forbids a calendar input).
- Diagnostic placement tests -> not v1 (binding non-goal).
- Adaptive difficulty and adaptive sequencer -> not v1 (binding non-goal; the track weighting composes the queue).
- Anything that removes tap-to-reveal -> not v1 (binding non-goal; AC2 requires it kept).
- Handwriting on the Fast Casual track -> not v1, excluded permanently by the track (the 0% writing rule).
- Reverse bridge Fast Casual -> Standard -> EXP-02 (post-v1; the Q6 ruling in the binding text).
- Fast Casual -> Standard routing -> Epic 41 (the bridge), per the binding text.
- Proper candidate-list component (replaces the `Chip` stopgap) -> spine change request (named satellite: spine).
- Tokenized hànzi component, if spine lacks one -> spine change request (named satellite: spine); the reader stays Epic 39's.
- Readiness as a score or a progress bar -> not v1 (binding: "never a score").

## Verification (at close)

Tier 2 measured at close on HEAD `10d8b45b` (run 2026-12-20; logs under `logs/`). Gates 11 and 12 re-measured at HEAD `4444f461`,
which adds the audit-fix commits `16c4ff7d`, `3ae48bee`, `42bcc3a4` and `4444f461` on top of the review fixes `db63479a` and
`10d8b45b`. Gate numbers follow `quality-gates`.

| Gate | Command                                                                                                                                                                                             | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 6    | `npm run test:full`                                                                                                                                                                                 | pass: exit 0, 225 files / 2385 tests passed (`logs/gate6-test-full-epic40-close.log`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 7    | `npm run test-storybook --workspace=@mandarin/frontend`; `check:registry-stories`; `check:module-boundaries`; `check:page-inventory`                                                                | pass: storybook exit 0 (`logs/gate7-storybook-epic40-close.log`); 42 shared components PASS; direction rule clean; page inventory 25 entries (23 conforms, 2 diverges)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 8    | `npm run design:lint`                                                                                                                                                                               | pass: 0 errors, 0 warnings, 0 infos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 10   | `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                                   | pass: `tsc --noEmit` exit 0 (`logs/gate10-typecheck-backend-epic40-close.log`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 11   | `.claude/skills/frontend-audit/SKILL.md` (`check:registry-stories`; `check:page-inventory`; `design-audit:foundation`; `typecheck`; `lint`; vitest on `src/features/readers` and `src/pages/learn`) | pass at HEAD `4444f461` (includes `42bcc3a4`): registry-stories PASS (42 components); page-inventory PASS (25 entries; `/learn` and `/learn/basic` DIVERGE, not in this epic's diff); design-audit:foundation PASS (0 page-anatomy findings); typecheck PASS; lint 0 errors, 30 warnings (pre-existing, outside epic files); vitest 388 tests PASS. **Results:** test-storybook axe hard gate: PASS (`npm run test-storybook --workspace=@mandarin/frontend`, 52 files, 211 tests, 0 failures). Elevation-ladder visual review (Part 1): PASS (computed-style scan of the rendered DOM on the readers and foundations stories and the /learn/readers and /learn/foundations routes: no non-none box-shadow on resting surfaces; PivotReadiness and PivotPreviewPanel cards use the hairline (1px solid, equal to --hairline) per the DESIGN.md Elevation Usage Ladder. Caveat: the reader cards were not rendered on the app route (backend not running), so that route showed loading skeletons only). Chromatic: BLOCKED (the `chromatic` script exists and `.github/workflows/chromatic.yml` reads the CHROMATIC_PROJECT_TOKEN repo secret; the token is not set in the local environment, so the upload did not run; not claimed as a pass; unblock by exporting the token locally or running the chromatic workflow in CI). Lint 0 errors, 30 warnings (pre-existing); typecheck via `npm run build --workspace=@mandarin/frontend` exit 0. |
| 12   | `.claude/skills/backend-audit/SKILL.md`                                                                                                                                                             | pass at HEAD `4444f461`: 0 HIGH, 0 MEDIUM, 1 LOW. LOW: `readers.module.ts:36` and `progression.module.ts:36` import `ActivityModule` from the internal path, not the activity barrel (`apps/backend/src/modules/activity/index.ts`). Same pattern in about 8 other modules; recorded as a repo-wide cleanup item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 13   | `npm run check:system-map`; `npm run check:doc-links`                                                                                                                                               | pass: system map PASS; doc links 127 current = 127 pinned baseline, 0 new, 0 stale; spine canary matches (152 files). Canary line in `spine-usage.md` corrected 149 -> 152 in the first close; registry entries 49 -> 52 at the audit-fix close (`check:doc-links` exit 0; `generate:system-map` re-run, `check:system-map` PASS)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 14   | `npm run check:design-parity`                                                                                                                                                                       | pass: 45 token/var pairs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 15   | `npm run check:spine-parity`                                                                                                                                                                        | pass: 92 canonical, 2 override, 48 domain, 0 generic, 0 deprecated                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 16   | `npm run check:class-catalog`                                                                                                                                                                       | pass: 160 classes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 17   | `npm run check:load`                                                                                                                                                                                | pass: always-on 5,512 B (13,488 B headroom)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 18   | `npm run check:solar-parity`                                                                                                                                                                        | pass: every gate resolves and is runnable by solar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 19   | `npm run validate:radical-content`; `validate:grammar-content`; `validate:chengyu-content`                                                                                                          | pass: all three exit 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 20   | `npm run check:closure`                                                                                                                                                                             | pass: 0 genuinely dangling                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

No red was matched to `known-failures.md`, and no unknown red blocks the close. Gates 11 and 12 pass at `4444f461`
(see the table); the 1 LOW finding from gate 12 is a follow-up, not a blocker. Gate 9 is parked in `quality-gates`.

**Audit-fix commits (recorded at the final close).** The audit fixes were: pivot status moved to a neutral pivot module
(`16c4ff7d`, `3ae48bee`); error-format fixes; a shared-types contract for `PivotStatusResponse`; the typing route length cap
at 64; Storybook component stories and registry entries; Edge stories (`42bcc3a4`); the foundations import cycle removed;
offline copy corrected; and the pivot-activity imports routed through the activity barrel (`4444f461`). The review fixes
are `db63479a` and `10d8b45b`, both already recorded in the review-fixes section below.

**Surface table (epic-close).** Each surface was opened or searched for Epic 40 terms and checked:

| Surface                                           | Outcome                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                            | verified current: no pivot, typing-verify or reveal claim; not edited                                                                                                                                                                                                                         |
| `README.md` (root)                                | verified current: no Epic 40 reference; not edited                                                                                                                                                                                                                                            |
| `apps/backend/README.md`                          | verified current: rows for `GET /api/v1/progression/pivot-status` and `POST /api/v1/progression/pivot-preview/acknowledge` match `ROUTE_PATTERNS` under the global `api` prefix (`apps/backend/src/nest/configure-app.ts`), and `pivoted = eligible && acknowledged` matches `pivotStatus.ts` |
| `apps/frontend/README.md`                         | verified current: no Epic 40 reference                                                                                                                                                                                                                                                        |
| `docs/knowledge-base/` and `docs/guides/`         | verified current: no pivot or Epic 40 claim; no article extracted at this close (see follow-ups)                                                                                                                                                                                              |
| `docs/coverage.md` and generated `docs/README.md` | verified current: `check:system-map` PASS; the map row reads the epic front matter (`status: completed-with-gaps`) after regeneration                                                                                                                                                         |
| epic and story docs                               | close sections updated; story 40-5 deferred, other stories completed                                                                                                                                                                                                                          |
| `.claude/rules/` rules                            | none changed at this close                                                                                                                                                                                                                                                                    |

**Truth-check (code, measured now).** Routes present in `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`):
`progressionPivotStatus` (`/v1/progression/pivot-status`), `progressionPivotPreviewAcknowledge`
(`/v1/progression/pivot-preview/acknowledge`), `studyTypingVerify` (`/v1/study/typing/verify`), `readersWordReveal`
(`/v1/readers/words/:wordId/reveal`). Controllers declare the same verbs and paths (`progression-nest.controller.ts`,
`typing-nest.controller.ts`, `readers-nest.controller.ts`). Named symbols all exist: `PIVOT_MASTERED_SPOKEN_MIN`
(`apps/backend/src/config/gate-thresholds.ts`, value 300, load-time guard [200, 300]), `isPivotReached`
(`apps/backend/src/modules/progression/services/pivotPredicate.ts`), `FAST_CASUAL_POST_PIVOT_BAND_BOUNDS`
(`packages/shared-constants/src/study.js`), `PivotPreviewPanel`, `ImeDrill`, `PivotReadiness`, `usePivotStatus`,
`useRecordReveal` (all under `apps/frontend/src/features/readers/`). Module and feature folders named in the README
exist (`apps/backend/src/modules/progression`, `readers`, `study`; `apps/frontend/src/features/readers`). Counts
above are measured now. Data source: pivot mastery reads `audio_spoken` `SrsCardState` rows via `isMastered`.

**AC tick summary.** AC1 ticked (threshold, predicate, calendar independence, boundary via the threshold argument).
AC2 ticked (clean-hanzi default after the preview acknowledgment; tap-to-reveal kept). AC3 ticked (composition bands
server-side). AC4 ticked (IME drill accepts only the correct candidate; wrong candidate recorded via typing verify).
AC5 **unticked**: the explanation and the non-blocking behaviour are delivered, but `dependencyRatio` is always `null`
and `homophoneClusters` is always `0`, because reader token opens and typing wrong-candidate events are not recorded.
Deferral: the Epic 32 taxonomy decision carried to Epic 47. AC6 ticked (pinned 0% Handwriting badge, component test).
The binding text is not edited, and no AC is reworded to make the close pass.

**Owner-delegated decisions and deviations (recorded at close).**

1. Pivot effective only after the preview acknowledgment (option 1). `pivoted = eligible && acknowledged`; `eligible` is the
   predicate alone, `acknowledged` is the learner's preview acknowledgment (Story 40-6).
2. Typing verify is one atomic SRS upsert, without an explicit `prisma.$transaction` (Story 40-3).
3. AC wording change for 40-6: the client never computes the mode; the server resolves it. The story's AC was reworded,
   the binding text was not.
4. Optional threshold argument on `isPivotReached`, so the boundary tests can pass the threshold explicitly.
5. Readiness carry-forward: `dependencyRatio` null and `homophoneClusters` 0 until the sources exist. The metric
   sources are carried forward to the Epic 32 taxonomy decision (reader token opens and typing candidate events as
   `ActivityEvent` members through 32's single write path, the same route as `pinyin_reveal_logged`). The decision is
   recorded in `docs/planning/epics/epic-47.md` ("Incoming from Epic 40"), the epic that owns the readiness read.
   Owner decision, recommendation taken: the recommended default above.

**Resolved: epic status and dependents.** The owner approved closing Epic 40 as `completed` on 2026-12-20, with AC5
(readiness values) deferred to Epic 47 (see Deferrals). The epic-ready rule reads `completed` as closed, so this
unblocks Epic 41. Epic 47 still depends on Epic 41 and stays blocked by that.

**Recorded follow-ups (not fixed in this close).**

- (a) `useRecordReveal` may double-log on an auth flicker while the popover stays open on the same word.
- (b) The `acknowledge-error` panel has no dismiss action.
- (c) Import grouping in `readers-word-reveal.http.test.ts`: not fixed here. The close run is documentation-only and
  does not edit test files.
- (d) The `recordReveal` JSDoc "never throws" wording (`readers-nest.controller.ts`, and the same claim in
  `ActivityService.ts`): not fixed here. It sits in production source, and the close run does not edit code.
- Architecture: the pivot status service lives in `progression`, but `readers` and `study` consume it (module
  inversion). Three wirings. Follow-up refactor.
- (e) Backend audit, LOW (gate 12, `4444f461`): `readers.module.ts:36` and `progression.module.ts:36` import `ActivityModule`
  from the internal path instead of the activity barrel. About 8 other modules share the pattern. Recorded as a repo-wide
  cleanup item; not fixed in this close.
- (f) Review fixes for story 40-6 (see the "Review fixes" section below): reveal gating on auth, the separate
  `acknowledge-error` state, and `buildImeDrillItem` removed from the hooks barrel. Recorded here so the carry-forward is
  visible from the follow-ups list.

**Update 2026-12-25:** story 40-5 is completed and AC5's readiness values are measured. The close statements below that say `dependencyRatio` is always `null` and `homophoneClusters` is always `0` record the 2026-12-20 state.

**Deferred stories.** Story 40-5 is `deferred`: the route, status service, provider and clock test are complete; the
two readiness-metric ACs have no recorded source (see its Status section).

## Design note (UI epics only)

**Surfaces and archetypes** (`docs/guides/design/page-archetypes.md`):

- **Readiness diagnostic:** reports archetype (1200px), rendered inside `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`.
  Owner recommendation: readiness is a Badge plus one sentence, not a Progress bar (never a score).
- **Pivot state change in the reader:** no new page. The reader's existing surface, with the pivot preview as a peek tier.
- **IME drill:** detail tier, inside the reader or study surface.
- **Pinned 0% Handwriting badge:** the reader header, beside the Epic 39 coachmark (`apps/frontend/src/features/readers/components/ReaderCoachmark.tsx`).

**Component set** (every component is a `@coji831/spine-react` export, imported at the call site; the repo barrel
`apps/frontend/src/shared/components/index.tsx` is not extended). Exports verified in
`apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`: `Alert`, `Badge`, `Button`, `Card`, `Chip`,
`Empty`, `Progress`, `RadioGroup`, `SearchField`, `Spinner`, `Switch`.

| Surface              | Component                                                                            | Role                                | Owner decision (recorded)                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Readiness diagnostic | `Card`                                                                               | container for the indicator         | spine export                                                                                                   |
| Readiness diagnostic | `Badge`                                                                              | readiness state label               | spine export; replaces Progress (never a score)                                                                |
| Readiness diagnostic | `Empty`                                                                              | zero-data state                     | spine export                                                                                                   |
| Readiness diagnostic | `Alert`                                                                              | error state                         | spine export                                                                                                   |
| 0% Handwriting badge | `Badge`                                                                              | pinned "0% Handwriting"             | spine export, beside `ReaderCoachmark`                                                                         |
| Pivot preview (peek) | `RadioGroup`                                                                         | keep current / preview clean hànzi  | spine export                                                                                                   |
| Pivot preview (peek) | `Switch`                                                                             | make clean hànzi the default        | spine export                                                                                                   |
| Pivot preview (peek) | `Card`                                                                               | preview container                   | spine export                                                                                                   |
| Pivot preview (peek) | `Button` primary / ghost                                                             | "Switch to clean hànzi" / "Not yet" | spine export                                                                                                   |
| IME drill (detail)   | `Chip` (interactive, `active` -> `aria-pressed`)                                     | candidate picker                    | **stopgap**: spine `Chip` now; a proper candidate-list component is a spine change request, no local component |
| IME drill (detail)   | `Button` primary                                                                     | "Check"                             | spine export                                                                                                   |
| IME drill (detail)   | text region with `aria-live="polite"`                                                | feedback, text not colour alone     | local markup; no component                                                                                     |
| Tokenized hànzi      | existing Epic 39 reader components (`ReadingView`, `SentenceDisplay`, `WordPopover`) | per-token reveal                    | owner decision: stays with Epic 39's reader; spine change request only if a gap is found                       |

**State list** (default, hover, focus-visible, active, disabled, loading, empty, error), per surface:

- Readiness indicator: default (Badge + sentence), hover n/a (no action), focus-visible n/a, active n/a, disabled n/a,
  loading (`Spinner`), empty (`Empty`: "No reveal or IME data yet"), error (`Alert`). Hidden for guest / no PhaseGate.
- 0% Handwriting badge: default (visible, Fast Casual only), loading (hidden until status hydrated), empty and error
  (hidden), disabled n/a. Hidden for guest / no PhaseGate.
- Pivot preview: default (`RadioGroup` on keep / preview), hover (`Button` ghost), focus-visible (spine ring), active
  (pressed `Button`), disabled (`Button` and `Switch` use `var(--ink-quiet)` for text, not opacity), loading
  (`Spinner`; reader stays pre-pivot), empty n/a, error (`Alert`; reader stays pre-pivot).
- IME candidate (`Chip`): default, hover, focus-visible, active (`aria-pressed`), disabled (`aria-disabled`,
  `var(--ink-quiet)`), loading (while verify is in flight), empty n/a, error (text feedback, live region).

**Rules:** every visual value reads `var(--token)`; no hardcoded colour, spacing, font-size, duration or z-index.
Disabled states use `var(--ink-quiet)`, not opacity. Feedback uses text in addition to colour, announced in a live region.
No page `max-width` or page grid in page CSS: the page-anatomy law owns the measure.

**Spine gaps and open design items:**

- Candidate list: spine change request (stopgap `Chip`, see table).
- Tokenized hànzi: stays with Epic 39; spine change only if a gap is found during S6.
- Token name: `--ink-quiet` is present in the built spine CSS (`apps/frontend/node_modules/@coji831/spine-react/dist/index.css`
  and the spine tokens); the built output also carries `--sp-ink-quiet`. Confirm the canonical form against `spine://tokens` in S7.
- Designer note: the Stage 3 designer note is not in this tree. The decisions above are the owner's delegated
  recommendations (2026-12-20), recorded here as the design source of record.

---

**Review fixes (Epic 40 review, `fix(epic-40)`):**

- Reveal is gated on auth: `useRecordReveal(wordId, enabled)` is called from `WordPopover` with the signed-in state, so a
  guest makes no `POST /reveal` request (no 401 into the auth-refresh interceptor). Signed-in tap sends one request.
- Acknowledgment failure is separate from status-load failure: `usePivotStatus` exposes `acknowledgeFailed`; the page shows
  its own `acknowledge-error` panel ("Could not switch to clean hànzi") whose retry re-sends the acknowledgment. The status
  error panel and its retry are unchanged.
- `buildImeDrillItem` is no longer exported from the readers hooks barrel; it stays in `useImeDrill.ts` for its tests.

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md) · [Epic packs](../README.md)
