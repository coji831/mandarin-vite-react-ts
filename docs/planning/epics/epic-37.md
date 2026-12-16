---
purpose: "Speaking guardrail — weekly minutes, 15-minute prompts, external tutor links and the two-week nudge that prevents Mute Chinese. Carries MVP-08. Net-new UI."
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 37 — Speaking Guardrail _(Sprint 3-5, Core Loop)_

**Goal:** stop the Standard track producing HSK passers who cannot speak. Track a weekly spoken-output
target, offer the cheapest way to hit it, and surface the gap before the exam rather than after it.

**Carries:** MVP-08. **Net-new:** no speaking-time surface exists today.

**Boundary — IN:**

- **Weekly target and timer:** cumulative minutes against 2 h/week, composed of in-app 15-minute prompts
  and self-logged external sessions.
- **15-minute structured prompts** — unscripted, timed, with a topic and a self-assessed completion; the
  prompt is the task and the timer is the only control.
- **External tutor links** (iTalki, Preply) surfaced inside the guardrail, with the session logged
  manually afterwards. No embedded video, no calendar integration.
- **Two-week nudge:** if SRS and reading progress while spoken output stays at zero for two consecutive
  weeks, the rail **surfaces the 15-minute prompt** — a non-dismissible banner whose primary CTA is
  **"Start 15-Min Guided Prompt Now"** (UI-FIX-03, recorded 2026-12-16; definition source: Stage 3
  usability audit, hub archive
  `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`)
  with the external tutor links as secondary actions. It **never gates the next tier** (L2 — a prompt,
  not a wall; F-10).
- **Below-pace nudge (MVP-08; F-10, recorded 2026-12-16):** when the current week's spoken minutes fall
  below the pace of the 2 h/week (120 min) target, the rail surfaces a proactive, informational nudge —
  never a lock and never a route block.
- **Guest parity:** guests get the timer and prompts; only the log is session-local.
- **Guardrail events:** every speaking-minute log emits `speaking_session_logged` and the two-week
  zero-output flag emits `speaking_zero_output_flagged` — both are members of Epic 32's `ActivityEvent`
  taxonomy (the names are owned by 32; this epic is the emitter), written through 32's single write
  path so Epic 47 can measure compliance from fixture events.
- **Syllabus-preference setting (S-13, recorded 2026-12-16):** the settings surface shows the
  syllabus preference as a **read-only `"2025"`** entry (Q3 — only `"2025"` is modelled and selectable;
  no `2021-draft` or "HSK 2.0" option is offered). Epic 46 is the consumer of the per-learner
  `syllabusPreference`.

**Boundary — NON-GOALS (OUT):** automated conversation scoring (31 owns scoring — corrected 2026-12-16:
"36" was old numbering; 36 is the Writing Practice Surface — this epic does not grade speech); peer
matching or tutor marketplace (post-v1, pack Deferred); voice rooms; streak mechanics.

**Rough AC (9):**

1. Minutes accumulate across in-app prompts and manual external logs, and the weekly total is correct
   across a week boundary (unit test with time travel).
2. Zero spoken output for two weeks raises the rail once, not repeatedly, and does not block any route.
3. A guest's log is session-local — no server row is written for a guest session.
4. The tutor links are plain outbound links labelled as external; no tracking parameter is required for
   them to work.
5. The target is configurable per learner (`weeklyStudyHours` from 30), and the default is 2 h.
6. Events: speaking-minute logs and the two-week zero-output flag are emitted through 32's single write
   path as `speaking_session_logged` and `speaking_zero_output_flagged` (32's taxonomy members); no
   feature-local event type is declared.
7. The settings surface shows the syllabus preference read-only as `"2025"` (Q3) — no other option is
   offered (S-13).
8. **UI-FIX-03 + wording (F-10, recorded 2026-12-16):** the two-week banner's primary CTA is "Start
   15-Min Guided Prompt Now", the external tutor links are secondary, and the banner surfaces the
   15-minute prompt without gating the next tier (asserted) — the CR-03 wording "next tier unlocks
   once a 15-minute session is logged" is not implemented.
9. **Below-pace nudge (F-10, recorded 2026-12-16):** when the week's spoken minutes fall below the pace
   of the 120-minute target, the rail raises the proactive nudge once per week and blocks no route.

**UI scope:** `UI: settings-and-reports hybrid — the weekly gauge is a dashboard signal, the timer is a
detail surface. Resolves at BR against spine.` Needs `AudioTransport` for the timer's audio cue.
_(Premise corrected 2026-12-15, re-measured 2026-12-16: `@coji831/spine-react` 0.10.0 does not export
`AudioTransport` and it is not in `.github/component-registry.json` — spine is imported directly since the
barrel stopped re-exporting it, so the package's export list is the criterion; resolve the timer's audio
cue via the spine registry / design gate at BR time. Scope unchanged.)_

**Dependencies:** needs 27, 30 (`weeklyStudyHours`), 32 (the `ActivityEvent` taxonomy that owns the guardrail event names) and 35 (the loop that surfaces the rail). Independent of 31 — this epic tracks minutes, it does not grade audio. **Blocks:** 47 (guardrail compliance reads the emitted events; 47 tests on fixture events) and 48 (release gate). _(Updated 2026-12-16: 32 and the Blocks line added — S-03: the guardrail event names are owned by 32's taxonomy, 37 emits them, 47 reads fixtures and lists 37.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the week-boundary test
and the guest-session evidence.

## Incoming from Epic 30 (recorded 2026-12-15)

- **`weeklyStudyHours` is landed and nullable.** `PhaseGate.weeklyStudyHours Int?`
  (`apps/backend/prisma/schema.prisma:282`) is written by the goal router from the timeline answer —
  `within_3m` 7 / `3_to_6m` 5 / `6_to_12m` 3 / `open` 2 (`GOAL_STUDY_HOURS` in
  `packages/shared-constants/src/goal-router.js`; owner decision Q2 approved 2026-12-15) — through
  `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER, goalProfile)`. The same row carries
  `track`, `syllabusPreference`, `goalObjective`, `goalHorizon` and `handwritingTolerance`
  (`schema.prisma:279,282-286`); `GET /v1/progression/phase-gate` returns the full row (frontend
  `usePhaseGate`).
- **Null means the router has not run.** The migration `20261215120000_add_goal_router_fields` is
  additive and the 6 existing `PhaseGate` rows were null on every new field (Neon dev-branch check
  2026-12-15). This epic's AC5 ("configurable per learner, default 2 h") must handle
  `weeklyStudyHours === null` (the router stores `open` as 2 when it does run).
- **Settings surface deferred (owner decision Q7, approved 2026-12-15) — explicit owner recorded
  2026-12-15.** Epic 30 ships the router at `/learn/goal-router` only; a separate settings card for
  `weeklyStudyHours` / syllabus preference is deferred. **Epic 37 owns the deferred settings surface**
  (this epic's settings-and-reports hybrid: the configurable `weeklyStudyHours` target and the
  `syllabusPreference` settings entry); **Epic 46 is the consumer** of the per-learner
  `syllabusPreference`. A configurable target beyond re-running the router belongs to this epic's own
  BR.
- **No router guard.** `/learn/goal-router` is not guarded and has no `/learn/tone-gate` link (owner
  decision Q10 approved 2026-12-15 — UX sequencing only).
- **Incoming link exists.** Unlike Epics 35/38/40/41, this epic's `Dependencies` line already lists
  30 (`weeklyStudyHours`).

## Decision record — CR-03 resolution (recorded 2026-12-16, F-10)

CR-03's literal wording — "next HSK tier unlocks once a 15-minute session is logged" — was written
before BM-3 and L2, which prohibit any level or tier lock (BM-3 is the single permitted prerequisite
and it is not a tier lock). **Owner decision:** the guardrail surfaces the 15-minute prompt and
**never gates the next tier**; the tier is never locked on a speaking session. CR-03 is carried as
the recommendation it is — the weekly minutes target and the below-pace / two-week nudges.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
