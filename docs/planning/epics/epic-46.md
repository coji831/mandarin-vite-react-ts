---
purpose: "HSK Exam-Prep Mode"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 46 — HSK Exam-Prep Mode _(N3)_ _(product lane)_

**Goal:** Ship HSK exam-prep on HSK levels (independent of the learning road — L7), split by exam parts, after the HSK 2025-rebase data lands.

**Boundary — IN:** HSK-prep mode (mock exams split by listening / reading / writing(+speaking where applicable) — each part independently repeatable, P9); score prediction + thin LLM summary; free for guests (deterministic content — P11 N/A), persisted scores for users; builds on the 27-M2 rebase data.

**Boundary — NON-GOALS (OUT):** HSK "Bands 1–9" structure → deferred; learning-road phase coupling → none (L7); Pro gating → free-for-now (O1).

**Rough AC (4):**

1. Data: HSK-prep consumes the rebased syllabus (L1–6 300/500/…/5400; char 3,088) from 27-M2 — no stale 2021-draft labels.
2. BE: mock exams by exam part with deterministic scoring; scores persisted for users, session-local for guests.
3. FE: HSK-prep mode UI (part picker, timed mock, results + score prediction); story/e2e.
4. BE: LLM summary (thin; Guardian-validated if generated) under daily cap; guest = deterministic only (no generated cost).

**UI scope:** `UI: HSK exam-prep mode (part picker, timed mock, results + score prediction) — design spec TBD`.

**Dependencies:** needs 27 (the rebase data / 2025 count series), 28 (the HSK 1–2 dataset) and 30 (the per-learner `syllabusPreference`). L7 holds: exam prep is organized by HSK level, independent of the track weighting. **Blocks:** 48 (release gate). _(Blocks line added 2026-12-16; dependency line corrected 2026-12-15: formerly "needs 28 only", which contradicted AC1's 27-M2 rebase and the `Incoming from Epic 27` section.)_

**Close criteria:** BR/impl + Storybook-first prep UI; Tier 1 + Tier 2; verification artifact confirming rebase-consistency (no stale labels).

---

## Incoming from Epic 27 (recorded 2026-12-13)

- Consume the 2025 count series (`getCumulativeWordCount`, `getCumulativeCharCount`,
  `getCumulativeWritingCharCount`, `getNew*`) and the resolved `HSK_SYLLABUS`; do not re-measure them.
- L1–6 word labels are 300 / 500 / 1,000 / 2,000 / 3,600 / 5,400; recognition characters end at 3,088.
  The primary syllabus PDF was never opened — the figures come from a recorded secondary table.
- **HSK flag consumer (27-5 AC7, recorded 2026-12-15):** the `HSK_SYLLABUS` flag is consumed here (Epic 27
  27-5 AC7 names Epic 46 as its consumer); the dependency line now lists 27 (corrected 2026-12-15).

---

## Incoming from Epic 30 (recorded 2026-12-15)

- **Per-learner `syllabusPreference` — Epic 46 is the consumer.** Epic 30's goal router writes
  `PhaseGate.syllabusPreference` (default and only selectable value `"2025"`, HSK 3.0, per
  `HSK_SYLLABUSES`; owner decision Q3 approved 2026-12-15) through
  `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER, goalProfile)`. Epic 46 consumes the
  per-learner preference (read via `GET /v1/progression/phase-gate`), not the environment-only
  `HSK_SYLLABUS` flag. The `Dependencies` line now lists 27, 28 and 30 (updated 2026-12-15).
- **Q7 deferred settings surface — owner/consumer split (recorded 2026-12-15).** The deferred
  settings surface (Q7, approved 2026-12-15) is owned by **Epic 37** (the configurable
  `weeklyStudyHours` target + `syllabusPreference` settings entry); **Epic 46 is the consumer** of
  the per-learner preference.
- **No router guard.** `/learn/goal-router` is unguarded and has no `/learn/tone-gate` link (owner
  decision Q10 approved 2026-12-15 — UX sequencing only); Epic 46 is organized by HSK level (L7),
  independent of the track weighting.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
