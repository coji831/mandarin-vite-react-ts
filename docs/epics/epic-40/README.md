---
purpose: "Epic 40 pack — Rolling Lag & the Pivot: readiness diagnostic, data-threshold pivot to clean hànzi, Pinyin-IME drill, pinned 0% Handwriting badge"
status: planned
last-verified: 2026-12-20
type: planning
---

# Epic 40: Rolling Lag & the Pivot

**Status:** planned — planned 2026-12-20 on the binding text [`docs/planning/epics/epic-40.md`](../../planning/epics/epic-40.md), which wins on conflict. `npm run epic:ready -- 40` is READY (dependencies 27, 30, 32, 35, 38, 39 all `completed`). Carries MVP-11, MVP-12. Blocks 41 and 47; 48 follows transitively.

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
| 40-1 | Pivot threshold and predicate            | planned   | —      |
| 40-2 | Post-pivot band profile                  | planned   | —      |
| 40-3 | Typing verify endpoint                   | planned   | —      |
| 40-4 | Reveal event through the activity writer | planned   | —      |
| 40-5 | Pivot status and readiness               | planned   | —      |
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

- [ ] The pivot fires at the configured mastered-word threshold in both directions of the boundary (199/200, 299/300),
      never on elapsed time: a learner whose state is unchanged across 120 simulated days keeps the same result.
      `PIVOT_MASTERED_SPOKEN_MIN` is test-asserted inside [200, 300]. The predicate is `isMastered`, imported from Epic 35, not redeclared. (S1)
- [ ] After the pivot, the reader's default is clean hànzi, and tap-to-reveal still works per token. (S6)
- [ ] Composition shifts into the 65-70 / 30-35 / 0 bands, and writing stays at zero. (S2)
- [ ] IME drills present a Pinyin prompt and accept only the correct candidate; a wrong candidate is recorded against
      `digital_recognition`. (S3, S7)
- [ ] The readiness indicator explains itself in one sentence naming the measured signals, and never blocks the pivot. (S5, S7)
- [ ] UI-FIX-04 (part: pinned 0% Handwriting badge): the badge renders on the Fast Casual surfaces, and a component
      test asserts it. (S7)

## Deferrals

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

| Gate   | Command              | Result                               |
| ------ | -------------------- | ------------------------------------ |
| Tier 2 | `quality-gates` 6-20 | not run (planned; run at epic close) |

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
