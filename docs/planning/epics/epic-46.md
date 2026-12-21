---
purpose: "HSK Exam-Prep Mode"
status: ratified
last-verified: 2026-12-22
type: planning
epic-status: completed
dependencies: [27, 28, 30, 34, 44]
---

# Epic 46 — HSK Exam-Prep Mode _(N3)_ _(product lane)_

**Goal:** Ship HSK exam-prep on HSK levels (independent of the learning road — L7), split by exam parts, after the HSK 2025-rebase data lands.

**Boundary — IN:** HSK-prep mode (mock exams split by listening / reading / writing(+speaking where applicable) — each part independently repeatable, P9); score prediction + thin LLM summary; free for guests (deterministic content — P11 N/A), persisted scores for users; builds on the 27-M2 rebase data. **Syllabus source of truth (S-13, recorded 2026-12-16):** reads the per-learner `PhaseGate.syllabusPreference` (default and only selectable `"2025"`, Q3; via `GET /v1/progression/phase-gate`); the environment-only `HSK_SYLLABUS` flag has **no runtime consumer**.

**Boundary — NON-GOALS (OUT):** HSK "Bands 1–9" structure → deferred; learning-road phase coupling → none (L7); Pro gating → free-for-now (O1).

**Rough AC (4 exam-prep, plus 3 re-homed from Epic 44, see below):**

1. Data: HSK-prep consumes the rebased syllabus (L1–6 300/500/…/5400; char 3,088) from 27-M2 — no stale 2021-draft labels — selected from the per-learner `syllabusPreference` (`"2025"` only, Q3), not from the environment-only `HSK_SYLLABUS` flag.
2. BE: mock exams by exam part with deterministic scoring; scores persisted for users, session-local for guests.
3. FE: HSK-prep mode UI (part picker, timed mock, results + score prediction); story/e2e.
4. BE: LLM summary (thin; Guardian-validated if generated) under Epic 34's `IAIQuota` per-user daily budget (no Epic 46-local cap); guest = deterministic only (no generated cost).

**UI scope:** `UI: HSK exam-prep mode (part picker, timed mock, results + score prediction) — design spec TBD`.

**Dependencies:** needs 27 (the rebase data / 2025 count series), 28 (the HSK 1–2 dataset), 30 (the per-learner `syllabusPreference`), 34 (the `IAIQuota` contract — AC4's LLM summary runs under 34's per-user daily budget) and 44 (the Content-Guardian that validates the AC4 summary; added 2026-12-16 — edge legal, 44 closes before 46 on the DAG closing order — clauses 2, 4). L7 holds: exam prep is organized by HSK level, independent of the track weighting. **Blocks:** 48 (release gate). _(Blocks line added 2026-12-16; dependency line corrected 2026-12-15: formerly "needs 28 only", which contradicted AC1's 27-M2 rebase and the `Incoming from Epic 27` section; 34 added 2026-12-16 — AC4 consumes 34's `IAIQuota`.)_

**Re-homed scope (2026-12-22, owner: "Move into 46"):** Epic 44's three open gaps move here as stories 46-1 to 46-3 (nudge opt-in store and learner timezone; Settings "Practice nudges" control; Made-for-You "Start lesson" stepper). This is a re-home from Epic 44, not a new dependency: the `Dependencies:` line is unchanged (44 -> 46 stays). The guest `made_for_you` bucket is **not v1** (BM L1): a guest-keyed server study store breaks `business-model.md:63,144`; AC4 above already keeps guests deterministic. Pack: [`docs/epics/epic-46/README.md`](../../epics/epic-46/README.md).

**Re-homed AC (added 2026-12-22):**

5. BE: `NudgePreference` store (missing row = opted out) with store-backed nudge sources and `GET`/`PUT /v1/assistant/nudge-preference` (auth, IANA zone validated, 400 on invalid), making Epic 44 AC5 live (story 46-1).
6. FE: Settings "Practice nudges" Switch, default off, saves the browser timezone on toggle (story 46-2; Epic 44 AC4).
7. FE: "Start lesson" opens a session-local in-page stepper in `MadeForYouPanel`, no new route and no new event (story 46-3).

| Story | Title                                           | Status  |
| ----- | ----------------------------------------------- | ------- |
| 46-1  | Nudge preference store, timezone and route (BE) | planned |
| 46-2  | Settings "Practice nudges" Switch (FE)          | planned |
| 46-3  | Made-for-You "Start lesson" stepper (FE)        | planned |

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
  `HSK_SYLLABUS` flag. The `Dependencies` line now lists 27, 28 and 30 (updated 2026-12-15); 34 was
  added 2026-12-16 (`IAIQuota`) and 44 added 2026-12-16 (the Content-Guardian).
- **Q7 deferred settings surface — owner/consumer split (recorded 2026-12-15).** The deferred
  settings surface (Q7, approved 2026-12-15) is owned by **Epic 37** (the configurable
  `weeklyStudyHours` target + `syllabusPreference` settings entry); **Epic 46 is the consumer** of
  the per-learner preference.
- **No router guard.** `/learn/goal-router` is unguarded and has no `/learn/tone-gate` link (owner
  decision Q10 approved 2026-12-15 — UX sequencing only); Epic 46 is organized by HSK level (L7),
  independent of the track weighting.

## Closure notes (recorded 2026-12-16)

- **Guardian validation is Epic 44's contract (clauses 2, 4).** AC4's "Guardian-validated if
  generated" consumes the Content-Guardian owned and landed by Epic 44 (its first story). 44 is now on
  the `Dependencies:` line (added 2026-12-16); 44 closes before 46 on the DAG closing order, so the
  edge is legal. This moves 46 behind 44 — the roadmap row/DAG bullet must be updated.
- **AC1's 3,088 is the syllabus ceiling, not a corpus count (clause 1).** The 2025 count series
  (`packages/shared-constants/src/hsk-word-counts.js:9-13`) tops out at 3,088 recognition characters;
  the authored corpus is **2,971 labelled characters (117 short)** and **10,943 words (57 short)** —
  both gaps are post-v1 EXP-01 (`epic-28.md:108,112`). 46 must not close or block on either gap.
- **S-16 "settles the exam-prep counts" — no manifest change (clause 1).** The counts are measured:
  1,244 distinct / 1,261 junction rows of 11,042 words and grammar 16 of 21 (`epic-28.md:129`). The
  seed manifest stores per-file `{entries, sha256}` only, so 46 records the counts as its own locked
  fixtures; it does **not** edit `verify-pipeline.ts` (S-16 assigns that generator to Epic 36) and
  takes no edge to 36.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **Which levels?** The 6-band HSK 1–6 map is right; the 9-level structure is deferred (NON-GOALS) →
  `feature-validation-2026.md:58`. v1 authored data is HSK 1–2 (`epic-28.md:101`).
- **Exam parts?** Split by exam part (P9) → `feature-validation-2026.md:54`; speaking is HSKK and
  mandatory from L3 (same line); the part set for HSK 1–2 is Owner-only.
- **Archetypes?** `list` (part picker) / `detail` (timed mock) / `reports` (results) — A37; definitions
  `page-archetypes.md:134,175,460`; the HSK exam row says "most chrome-recessed; timer in top bar;
  dense scan" (`page-archetypes.md:56`).
- **The #10 dense contract?** The §1 #10 bullet — `tabular-nums`, status via roles, row-height tokens →
  `uiux-fundamentals.md:35,41`; do not write a new spec file (retired 2026-10-31).
- **Syllabus source?** `PhaseGate.syllabusPreference` (`"2025"` only, `schema.prisma:283`), read via
  `GET /v1/progression/phase-gate` (`ROUTE_PATTERNS.progressionPhaseGate`,
  `packages/shared-constants/src/index.js:19`); the env `HSK_SYLLABUS` has no runtime consumer. Count
  series constants: `hsk-word-counts.js:9-13` (300/500/1,000/2,000/3,600/5,400 words; 3,088 chars).
- **HSK 1–2 dataset counts?** 1,244 distinct / 1,261 junction rows of 11,042 words; grammar 16 of 21
  (`epic-28.md:129`); floor ≥500 over the 1,261 junction rows (D1, `epic-28.md:27`).
- **Guest vs user?** Guest: free, deterministic content, session-local scores; user: persisted scores
  → `business-model.md:64`; no vendor cost for guests (AC4).
- **LLM summary quota?** Registered users only, under 34's `IAIQuota` per-user daily budget, no local
  cap (`epic-34.md:16,28`); the 34 quota table lists no exam-prep row (`epic-34.md:21-26`) — default in
  Owner-only.
- **How is the summary validated?** By 44's Content-Guardian (its first story); the summary is
  generated under `IAIQuota`, so guest sessions stay deterministic.
- **Where do pages/routes register?** New pages need an entry in `.github/page-inventory.json`
  (archetype/mode/chrome/anatomy; checked by `scripts/check-page-inventory.mjs`); new API routes go in
  `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`).
- **L7 / tracking independence?** Exam prep is organized by HSK level and reads `syllabusPreference`,
  independent of `track` weighting and of the pivot → `business-model.md:150`.

**Owner-only decisions:**

- **Part set for HSK 1–2** — recommended default: listening + reading only; a part with no authored
  items is not shown (speaking is HSKK from L3, `feature-validation-2026.md:54`).
- **Timed-mock timer length** (not in research/docs) — recommended default: per-part timer from the
  published section time; until content is authored, 1 minute per item.
- **Score prediction** (not in research/docs) — recommended default: predicted scaled score = accuracy
  % on the latest completed mock of that part, shown with a pass/not-yet band; no model in v1.
- **Which quota bucket for the summary** — recommended default: the same AI-generation bucket as
  Explain/Made-for-You (add a row to 34's table).
- **S-16 counts settlement** — recommended default: record the measured counts as 46 fixtures, no
  manifest/generator change (see Closure notes).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md) | sequencing: [Sequencing Summary](../epics-25-49.md#sequencing-summary)
