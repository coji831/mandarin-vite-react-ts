---
purpose: "HSK Exam-Prep Mode"
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 46 — HSK Exam-Prep Mode _(N3)_ _(product lane)_

**Goal:** Ship HSK exam-prep on HSK levels (independent of the learning road — L7), split by exam parts, after the HSK 2025-rebase data lands.

**Boundary — IN:** HSK-prep mode (mock exams split by listening / reading / writing(+speaking where applicable) — each part independently repeatable, P9); score prediction + thin LLM summary; free for guests (deterministic content — P11 N/A), persisted scores for users; builds on the 27-M2 rebase data. **Syllabus source of truth (S-13, recorded 2026-12-16):** reads the per-learner `PhaseGate.syllabusPreference` (default and only selectable `"2025"`, Q3; via `GET /v1/progression/phase-gate`); the environment-only `HSK_SYLLABUS` flag has **no runtime consumer**.

**Boundary — NON-GOALS (OUT):** HSK "Bands 1–9" structure → deferred; learning-road phase coupling → none (L7); Pro gating → free-for-now (O1).

**Rough AC (4):**

1. Data: HSK-prep consumes the rebased syllabus (L1–6 300/500/…/5400; char 3,088) from 27-M2 — no stale 2021-draft labels — selected from the per-learner `syllabusPreference` (`"2025"` only, Q3), not from the environment-only `HSK_SYLLABUS` flag.
2. BE: mock exams by exam part with deterministic scoring; scores persisted for users, session-local for guests.
3. FE: HSK-prep mode UI (part picker, timed mock, results + score prediction); story/e2e.
4. BE: LLM summary (thin; Guardian-validated if generated) under Epic 34's `IAIQuota` per-user daily budget (no Epic 46-local cap); guest = deterministic only (no generated cost).

**UI scope:** `UI: HSK exam-prep mode (part picker, timed mock, results + score prediction) — design spec TBD`.

**Dependencies:** needs 27 (the rebase data / 2025 count series), 28 (the HSK 1–2 dataset), 30 (the per-learner `syllabusPreference`) and 34 (the `IAIQuota` contract — AC4's LLM summary runs under 34's per-user daily budget). L7 holds: exam prep is organized by HSK level, independent of the track weighting. **Blocks:** 48 (release gate). _(Blocks line added 2026-12-16; dependency line corrected 2026-12-15: formerly "needs 28 only", which contradicted AC1's 27-M2 rebase and the `Incoming from Epic 27` section; 34 added 2026-12-16 — AC4 consumes 34's `IAIQuota`.)_

**Close criteria:** BR/impl + Storybook-first prep UI; Tier 1 + Tier 2; verification artifact confirming rebase-consistency (no stale labels).

---

## Incoming from Epic 27 (recorded 2026-12-13)

- Consume the 2025 count series (`getCumulativeWordCount`, `getCumulativeCharCount`,
  `getCumulativeWritingCharCount`, `getNew*`); do not re-measure them.
- L1–6 word labels are 300 / 500 / 1,000 / 2,000 / 3,600 / 5,400; recognition characters end at 3,088.
  The primary syllabus PDF was never opened — the figures come from a recorded secondary table.
- **HSK flag consumer — corrected 2026-12-16 (S-13).** The environment-only `HSK_SYLLABUS` flag has
  **no runtime consumer** (the 2026-12-15 note that "the flag is consumed here" is superseded). Epic 46
  reads the per-learner `PhaseGate.syllabusPreference` (`"2025"` only, Q3) — the 27-5 AC7 closure is
  satisfied by naming 46 as the consumer of the per-learner preference (premise note recorded in the
  27-5 story). The dependency line lists 27 (corrected 2026-12-15).

## Incoming from Epic 28 (recorded 2026-12-16)

- **HSK exam-prep counts — filtered-counts manifest question (S-16 owner assignment).** Epic 28's
  unowned manifest question was assigned here: HSK 1–2 coverage measures 1,244 distinct / 1,261
  junction rows of 11,042 and grammar 16 of 21, and the manifest stores per-file `{entries, sha256}`
  only (recorded in the Epic 28 implementation README `### Carry-forward`, 2026-12-15). This epic
  settles the exam-prep counts against the rebased dataset.

## Amendments in force (BR)

- **A37 — name the archetypes + resolve the #10 dense contract ahead** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`):
  the exam-prep mode is `list` (part picker) / `detail` (timed mock) / `reports` (results); `reports` is
  currently an unused closed-set archetype. Resolve the #10 data-density contract at BR time, before the
  timed-mock surface, so the dense scan pattern is designed once, not invented per page: it is the §1 #10
  bullet of [`docs/guides/design/uiux-fundamentals.md`](../../guides/design/uiux-fundamentals.md)
  (`tabular-nums`, status via roles, row-height tokens). Do not write a new spec file — the former
  `data-density-spec.md` was retired 2026-10-31 (`uiux-fundamentals.md:41`). Applied at BR time; the
  amendment wins where it conflicts with the body. _(Premise corrected 2026-12-16: the original wording
  said "write the #10 data-density spec"; the contract lives in that bullet, not in a separate document.)_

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
