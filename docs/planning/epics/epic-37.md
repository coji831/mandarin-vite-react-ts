---
purpose: "Speaking guardrail — weekly minutes, 15-minute prompts, external tutor links and the two-week nudge that prevents Mute Chinese. Carries MVP-08. Net-new UI."
status: ratified
last-verified: 2026-12-19
type: planning
epic-status: completed
dependencies: [27, 30, 32, 35]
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
   _(Corrected 2026-12-16: `weeklyStudyHours` is the goal router's total weekly study-hours target from
   the horizon — 7 / 5 / 3 / 2 (`GOAL_STUDY_HOURS`, `apps/backend/prisma/schema.prisma:282`) — while the
   research fixes the spoken-output floor at 2 h/week independent of total study time (CR spec §2.2;
   Standard HSK blueprint §5.2). Default target = the research 120 min/week floor; a null
   `weeklyStudyHours` maps to 120 min. Whether the target scales with `weeklyStudyHours` is the
   owner-only decision in the BR pre-answers.)_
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
_(Answered 2026-12-16: spine exports no audio component, and the tree's audio cue is the existing shared
audio module `apps/frontend/src/shared/audio/index.ts` (`AudioManager`, `AudioEngine`). One route carries
one closed-set archetype — there is no "settings-and-reports hybrid" in `page-archetypes.md`; see the
BR pre-answers for the default split.)_

**Dependencies:** needs 27, 30 (`weeklyStudyHours`), 32 (the `ActivityEvent` taxonomy that owns the guardrail event names) and 35 (the loop that surfaces the rail). Independent of 31 — this epic tracks minutes, it does not grade audio. **Blocks:** 47 (guardrail compliance reads the emitted events; 47 tests on fixture events), 49 (deferred — the settings surface it joins, recorded 2026-12-16) and 48 (release gate). _(Updated 2026-12-16: 32 and the Blocks line added — S-03: the guardrail event names are owned by 32's taxonomy, 37 emits them, 47 reads fixtures and lists 37.)_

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

## Incoming from Epic 31 (recorded 2026-12-17)

- **The #10 data-density contract stays deferred to this epic.** Epic 31 (A36 Option A, adopted
  2026-12-16) accepted the live bullet at `docs/guides/design/uiux-fundamentals.md:35,41` as the
  contract in force; no separate dense-data spec exists (`data-density-spec.md` was retired
  2026-10-31; no spec invented in Epic 31). (Corrected 2026-12-17: the goal router now links to
  `/learn/tone-gate` when the gate is unpassed — Story 31-9, link-only, still unguarded.)

## Decision record — CR-03 resolution (recorded 2026-12-16, F-10)

CR-03's literal wording — "next HSK tier unlocks once a 15-minute session is logged" — was written
before BM-3 and L2, which prohibit any level or tier lock (BM-3 is the single permitted prerequisite
and it is not a tier lock). **Owner decision:** the guardrail surfaces the 15-minute prompt and
**never gates the next tier**; the tier is never locked on a speaking session. CR-03 is carried as
the recommendation it is — the weekly minutes target and the below-pace / two-week nudges.

---

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research pack = `_archive/pinyinpal-vision/research/` in the owner's hub archive (Resume repo).

- **The target number.** 2 h/week = 120 min unscripted speaking, a floor: CR spec §2.2 ("a 2-hour
  minimum unscripted speaking target"), MVP-08 ("2+ hrs/week"), Standard HSK blueprint §5.2 ("at least
  two hours per week of unscripted iTalki conversation").
- **The prompt length.** 15 minutes: MVP-08 ("15-minute structured oral prompts"), CR spec §2.2.
- **UI-FIX-03 CTA.** `Start 15-Min Guided Prompt Now` is the banner's primary CTA, tutor links
  secondary (`Stage 3 ... Usability Testing & Heuristic Audit Report.docx`, UI-FIX-03 row).
- **The nudges.** Two consecutive zero-speaking weeks while SRS and reading progress → guardrail
  prompt (CR spec §2.2; CR-03; MVP-08); below-pace nudge = the tracker's "proactive nudge when below
  pace" (MVP-08 AC), never a lock (L2, `docs/business/business-model.md:145`).
- **Which events exist?** `speaking_session_logged` and `speaking_zero_output_flagged` are members of
  Epic 32's taxonomy and 37 is the emitter (`docs/planning/epics/epic-32.md:16,22`; clause 7). The
  research's `speaking_guardrail_cleared` (Stage 4 API contracts §5) is not in 32's union — emit the
  two 32 owns; adding a third is Epic 32's call.
- **The API shape.** `GET /v1/speaking/status` (`current_week_minutes`, `target_minutes`,
  `consecutive_zero_weeks`, `guardrail_active`, `active_15m_prompts`, tutor links) and
  `POST /v1/speaking/log` (`session_type`, `duration_minutes`, `completed_at`, server-computed
  `iso_week_key`) — Stage 4 API contracts §5; `ROUTE_PATTERNS` has no `/v1/speaking/*` today
  (`packages/shared-constants/src/index.js:7-68`).
- **What writes a per-learner target?** `LearnerTrackService.setTrack` is the only writer and accepts
  `goalProfile` only when `source = goal_router`
  (`apps/backend/src/modules/progression/services/LearnerTrackService.ts:42-61`); `weeklyStudyHours` is
  nullable (`apps/backend/prisma/schema.prisma:282`), set from the horizon 7/5/3/2 (`GOAL_STUDY_HOURS`,
  `packages/shared-constants/src/goal-router.js`). 37's BR adds its own writer for a speaking target;
  null → 120 min. Read via `GET /v1/progression/phase-gate` (`ROUTE_PATTERNS.progressionPhaseGate`,
  `packages/shared-constants/src/index.js:19`).
- **Where does the settings entry live?** The existing `/settings` page (`settings` archetype,
  `docs/guides/design/page-archetypes.md:223`; `.github/page-inventory.json` route `/settings`); the
  syllabus row is read-only `"2025"` — only `HSK_2025` is modelled (`GOAL_ROUTER_SYLLABUSES`,
  `packages/shared-constants/src/goal-router.js`; `apps/backend/prisma/schema.prisma:283`).
- **One archetype per route.** No "settings-and-reports hybrid" exists in the closed 13
  (`docs/guides/design/page-archetypes.md:78` "The 13 Archetypes"; `settings` 1000, `detail` 620,
  `reports` 1200). Default: gauge on the dashboard rail (`overview`), settings row on `/settings`,
  prompt/timer as a Focus `detail` route.
- **The timer's audio cue.** Spine exports no audio component (`dist/index.d.ts`); the tree's shared
  audio module is `apps/frontend/src/shared/audio/index.ts` (`AudioManager`, `AudioEngine`).
- **Tutor links.** Plain outbound links to iTalki / Preply: Fast Casual blueprint §4.1, MVP-08,
  ADR-05, and `GET /v1/speaking/status` returns them (Stage 4 API contracts §5). No tracking param.
- **Guest parity.** L1: guests demo every feature, session-local
  (`docs/business/business-model.md:144`); no guest server rows (T12 / Q-C, Epic 32).

**Owner-only decisions:**

- **Is the speaking target the fixed 120 min/week floor, or `weeklyStudyHours` (7 / 5 / 3 / 2 by
  horizon)?** AC5 names `weeklyStudyHours`; the research fixes a 2 h/week speaking floor independent
  of total study time. **Recommended default:** the target is the 120 min/week floor and
  `weeklyStudyHours` is the study budget (shown, not the speaking target); a learner override may
  raise it, never below 120. If the owner keeps `weeklyStudyHours` as the target, AC5 stands as
  written and only the null case (→ 120) needs pinning.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
