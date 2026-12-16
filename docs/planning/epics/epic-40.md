---
purpose: "Rolling lag and the digital-reading pivot — the readiness diagnostic and the data-threshold switch to clean hànzi plus Pinyin typing. Carries MVP-11, MVP-12 and supersedes epic 40."
status: ratified
last-verified: 2026-12-16
type: planning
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
- **Reveal-tap rate** is logged as the leading churn indicator (feeds 47).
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

**Dependencies:** needs 27 (the four-dimension state), 30 (`track`, goal state), 38 (the Fast Casual composition) and 39 (the reader modes). **Blocks:** the epics whose dependency lines declare this epic — 41 (its carryover accuracy assumes the pivot has happened) and 47; 48 follows transitively (`needs 31-47 complete`). _(Dependency line updated 2026-12-15: 30 added; Blocks reconciled with the dependency lines 2026-12-15: 47 added; the mastery seam (`isMastered`) is imported from Epic 35, which closes before 39 — recorded 2026-12-16.)_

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

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
