---
purpose: "Rolling lag and the digital-reading pivot — the readiness diagnostic and the data-threshold switch to clean hànzi plus Pinyin typing. Carries MVP-11, MVP-12 and supersedes epic 40."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed-with-gaps
dependencies: [27, 30, 32, 35, 38, 39]
---

# Epic 40 — Rolling Lag & the Pivot _(Sprint 6-7, Differentiator)_

**Goal:** get a Pinyin-first learner to character literacy without a wall and without a calendar. The
pivot fires on **200-300 mastered spoken words**, because that is the only trigger that fits a learner who
studies faster or slower than an hour a day.

**Carries:** MVP-11, MVP-12. **Supersedes:** epic 40 (`LearnerProfile` + "Next for you"). There is no
adaptive sequencer: the track's weighting composes the queue, and this diagnostic is the only thing that
changes it.

**Boundary — IN:**

- **Readiness diagnostic:** rolling 7-day dependency on Pinyin reveals and a homophone-confusion cluster
  count, surfaced as a readiness indicator — not a score to chase.
- **Preview before the switch:** the learner sees the clean-hànzi mode before it becomes default, so the
  change does not break a streak without warning.
- **The pivot trigger is data:** `audio_spoken` mastered (Epic 35's `isMastered` predicate, imported
  from `packages/shared-constants` — no local mastered rule) ≥ `PIVOT_MASTERED_SPOKEN_MIN`, a
  `GATE_THRESHOLDS` constant **clamped to [200, 300] and test-asserted** (S-11/S-12, recorded
  2026-12-16). **No calendar date may enter the scheduler** — "Month 4" is authoring language.
- **At the threshold:** the reader's default mode becomes `clean_hanzi`, tap-to-reveal stays per token,
  and the Fast Casual composition re-weights to roughly 65-70 listening and speaking / 30-35 digital
  reading / 0 writing.
- **Pinyin-IME drills:** choose the right character from Pinyin candidates — the skill WeChat and search
  actually need. No handwriting, ever, on this track.
- **Reveal-tap rate** is logged as the leading churn indicator (feeds 47). _(Clause 7, recorded
  2026-12-16: the signal is emitted as **`pinyin_reveal_logged`**, a member of Epic 32's `ActivityEvent`
  union (32 closes earlier in the topological order), written through 32's single write path; 47 reads
  it on fixture events. The research mandates it — MVP-12 "logs Pinyin-reveal tap rate as
  churn-leading indicator" — so it is not a deferral.)_
- **Pinned 0% Handwriting badge (UI-FIX-04 (part: pinned 0% Handwriting badge), recorded 2026-12-16 —
  the second part of the same UI-FIX-04 from the Stage 3 usability audit as Epic 39's first-visit
  coachmark):** the Fast Casual surfaces show a pinned "0% Handwriting" badge alongside the reader
  coachmark (Epic 39) — 0% writing is a promise the interface states, not only a server rule
  (definition source: Stage 3 usability audit, hub archive
  `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`).

**Boundary — NON-GOALS (OUT):** a calendar-based pivot; diagnostic placement tests; adaptive difficulty;
anything that removes tap-to-reveal.

**Rough AC (6):**

1. The pivot fires at the configured mastered-word threshold in both directions of the boundary (just
   below, just at), and never on elapsed time — asserted with a learner whose state is unchanged across
   120 simulated days; `PIVOT_MASTERED_SPOKEN_MIN` is test-asserted inside **[200, 300]**, and the
   mastered predicate is Epic 35's `isMastered` (owned by Epic 35, imported, not redeclared).
2. After the pivot, the reader's default is clean hànzi and tap-to-reveal still works per token.
3. Composition shifts into the 65-70 / 30-35 / 0 bands and writing stays at zero.
4. IME drills present a Pinyin prompt and accept only the correct candidate; a wrong candidate is
   recorded against `digital_recognition`.
5. The readiness indicator explains itself in one sentence naming the measured signals, and never blocks
   the pivot.
6. **UI-FIX-04 (part: pinned 0% Handwriting badge, recorded 2026-12-16):** the pinned "0% Handwriting"
   badge renders on the Fast Casual surfaces and a component test asserts it.

**UI scope:** `UI: reports archetype for the readiness diagnostic; the pivot is a state change in the
existing reader, not a new page.`

**Dependencies:** needs 27 (the four-dimension state), 30 (`track`, goal state), 32 (`ActivityEvent` union — the reveal-tap/pivot events 47 reads), 35 (`isMastered`/`getStudiedSet` — the mastery seam this epic imports), 38 (the Fast Casual composition) and 39 (the reader modes). **Blocks:** the epics whose dependency lines declare this epic — 41 (its carryover accuracy assumes the pivot has happened) and 47; 48 follows transitively (`needs 31-47 complete`). _(Dependency line updated 2026-12-16: 35 added — 40 imports its `isMastered` seam directly (transitive via 39 before; clause 8); 32 added — 40 emits the pivot/reveal-tap events through 32's single write path (clause 7). Previously 2026-12-15: 30 added; Blocks reconciled with the dependency lines: 47 added; the mastery seam (`isMastered`) is imported from Epic 35, which closes before 39 — recorded 2026-12-16.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the threshold boundary
test and the calendar-independence test.

## Incoming from Epic 30 (recorded 2026-12-15)

- **Track and goal state are in the tree.** `PhaseGate.track` (nullable) plus the five goal-router
  columns (`weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon`,
  `handwritingTolerance`; `apps/backend/prisma/schema.prisma:279,282-286`, migration
  `20261215120000_add_goal_router_fields`, applied to the Neon dev branch 2026-12-15) are written only
  through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` (one
  `prisma.$transaction`; append-only `LearnerTrackHistory` with `source = "goal_router"`).
  `GET /v1/progression/phase-gate` returns the full row (documented via the `PhaseGate` OpenAPI
  schema).
- **Re-run direction (owner decision Q6, approved 2026-12-15; clarified 2026-12-16).** A goal-profile
  edit that writes `track` is a record-level change only — **`track` is written, with no reverse
  credit, no state rewrite and no history backfill**. Fast Casual → Standard routes through Epic 41's
  bridge when available; the reverse bridge remains post-v1 EXP-02.
- **Preview seam is Epic 30's, not this epic's.** Epic 30's `useLoopPreviews`
  (`apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts`) returns both previews as `null`
  in M1 (honest `EmptyState`); the loop preview providers belong to Epics 35/38. This epic's
  "preview before the switch" (the clean-hànzi mode) is a separate reader-mode preview.
- **Router guard.** Epic 30's router is not guarded and has no `/learn/tone-gate` link (owner decision
  Q10 approved 2026-12-15 — UX sequencing only).
  - **Cross-reference gap — closed 2026-12-15.** The `Dependencies` line now lists 30 (updated
    2026-12-15 from `needs 27 (the mastery query), 38 (the Fast Casual composition) and 39 (the reader
modes)`); this section remains the incoming record.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research refs are the hub-archive pack, `_archive/pinyinpal-vision/research/`.

- **What counts toward the threshold?** → `UserItemState` rows with `audio_spoken_status == 'mastered'`,
  counted through Epic 35's `isMastered`; the adoption reduced `LearnerTrackConfig` to `track` +
  derived weights and made the pivot a computed threshold, not a stored flag
  (`_archive/pinyinpal-vision/dual-path-amendment-2026-12-12.md:67`). (Stage 4 Unified Schema,
  "Month-4 Digital Reading Pivot Trigger".)
- **Does the pivot apply to Standard HSK?** → No: the check runs only on the `fast_casual` track;
  Standard HSK reading is already clean hànzi (Stage 4 Unified Schema; Stage 3 Design System §2.2).
- **What do "Month 4" and "Week 4" mean?** → Authoring language only: the trigger is the mastered
  spoken-word count; the pack's month/week numbers are guidance, and no calendar date enters the
  scheduler (CR spec §4.2; `_archive/pinyinpal-vision/dual-path-deviation-2026-12-12.md` C8).
- **What does the post-pivot mix become?** → 65–70% listening & speaking / 30–35% digital reading &
  typing / 0% handwriting (CR spec §4.2; MVP-12).
- **What is the readiness indicator's raw signal?** → "rolling 7-day Pinyin dependency ratio and
  homophone error clusters", surfaced as a readiness indicator, not a score (tracker `MVP-11`). The
  formula is not in research/docs — see Owner-only.
- **How is the clean-hànzi preview delivered?** → Research asks only for a preview of the Month-4
  clean-hànzi mode "without abruptly breaking active streaks" (MVP-11); the epic's separate reader-mode
  preview is in scope, not Epic 30's loop previews (Epic 30 M1 returns `null`:
  `apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts`).
- **UI-FIX-04 badge?** → Pin the "0% Handwriting" badge in the S-10 header beside the coachmark (Stage 3
  audit UI-FIX-04; S-10 wireframe "0% Handwriting reassurance badge"; Stage 4–5 addendum: UI-FIX-04 →
  MVP-12 / S-10).
- **Where does `PIVOT_MASTERED_SPOKEN_MIN` live?** → `GATE_THRESHOLDS` is
  `apps/backend/src/config/gate-thresholds.ts:8` (`as const`, backend-only; already holds
  `TONE_GATE_MIN_CORRECT_PAIRS`); the render mode is a server decision, so add the pivot constant
  there — `packages/shared-constants` has no `GATE_THRESHOLDS` export today.
- **IME drill mechanics?** → Pinyin prompt, candidate selection; the verify endpoint returns
  `is_correct` and updates `digital_recognition_status` / `digital_recognition_srs_due_at`; a wrong
  candidate is recorded against `digital_recognition` (Stage 4 API Contracts §4,
  `POST /v1/study/typing/verify`; CR spec §4.2).
- **Does the pivot write `track`?** → No: it shifts the Fast Casual reader default and composition;
  routing stays Epic 30's goal router or Epic 41's bridge, and a goal-profile edit writes `track` with
  no reverse credit (Q6 ruling, this epic's Incoming from Epic 30; BM-4).
- **What state does the pivot read?** → `PhaseGate.track` plus the four-dimension state; the five
  goal-router columns are read-only here (`apps/backend/prisma/schema.prisma:279,282-286`, migration
  `20261215120000_add_goal_router_fields`).
- **What is the reveal-tap event's home?** → Epic 32's `ActivityEvent` union, emitted here through 32's
  single write path; 47 reads it on fixtures (clause 7; tracker MVP-12 logs "Pinyin-reveal tap rate as
  a leading indicator of Month 3–4 churn risk").

Owner-only decisions:

- **The exact pivot threshold inside [200, 300].** Research gives the band only (CR-05; tracker
  MVP-11/MVP-12) and PS-01 simulates a 300-word profile. Recommended default:
  `PIVOT_MASTERED_SPOKEN_MIN = 300` (band ceiling, matches the bridge profile), clamped to [200, 300]
  with a load-time test.
- **The readiness diagnostic's two metrics.** Definitions are absent from research/docs (names only,
  tracker `MVP-11`). Recommended default: dependency ratio = trailing-7-day Pinyin-reveal taps ÷ reader
  tokens opened; homophone-cluster count = trailing-7-day wrong IME candidates grouped by Pinyin
  syllable; both diagnostic, never blocking (AC5).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
