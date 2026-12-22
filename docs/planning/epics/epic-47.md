---
purpose: "Telemetry & KPIs — retention, pivot churn, switch adoption and speaking compliance on the activity log. Carries MVP-15."
status: ratified
last-verified: 2026-12-22
type: planning
epic-status: completed-with-gaps
dependencies: [27, 32, 33, 35, 37, 38, 40, 41]
---

# Epic 47 — Telemetry & KPIs _(Sprint 8, Release Readiness)_

**Goal:** make the product's own claims measurable — the north star, the pivot's churn effect, whether
anyone switches, and whether the speaking guardrail is obeyed. All of it on the append-only event log, so
there is one write path and one retention rule.

**Carries:** MVP-15.

**Boundary — IN:**

- **North star:** week-1 registered retention (D5), computable from **`account_registered`** (owned by
  Epic 32, OI-6, no PII) plus the existing activity events, with no guest telemetry.
- **Pivot instrument:** clean-hànzi adoption around the threshold, the **reveal-tap rate** (the
  research's churn-leading indicator, MVP-12) and the month 3-4 churn cohort that the pack predicts,
  computed on fixture events/state from 32's union plus the data trigger (40's clamped
  `PIVOT_MASTERED_SPOKEN_MIN`). The reveal-tap event `pinyin_reveal_logged` is a member of Epic 32's
  `ActivityEvent` union and is emitted by Epic 40 (`epic-40.md`, clause 7, recorded 2026-12-16).
- **Switch instrument:** completed switches from Epic 41's committed `PathTransitionEvent` rows, read
  on fixture rows, so the bridge's value is data rather than assumption. _(Clause-7 correction
  2026-12-16: `track_preference_selected` and `track_switch_intent` are members of no taxonomy and no
  epic emits them — withdrawn until 32 names them and a delivering epic emits them.)_
- **Guardrail compliance:** weekly speaking minutes against target, and the two-week zero-output flag —
  the events `speaking_session_logged` / `speaking_zero_output_flagged` are owned by Epic 32's
  taxonomy and emitted by Epic 37; 47 tests on fixture events.
- **Composition sanity:** the served mix vs the intended bands, computed over fixture composed queues
  from 35's and 38's composers (no new event — clause 7, recorded 2026-12-16), so a weighting bug is
  visible as data.
- **CR and PS compliance (F-16, recorded 2026-12-16):** the CR rows — CR-01 shared Pinyin/tone lock-in,
  CR-02 recognition vs handwriting split, CR-03 speaking quota, CR-04 Fast Casual 80/20/0, CR-05
  rolling lag / pivot trigger, CR-06 zero-reset bridge — and the PS rows — PS-01 zero-duplicate
  credit transfer, PS-02 beginner audio suppression, PS-03 carryover summary visibility, PS-04
  handwriting subset filter, PS-05 recognition-before-handwriting, PS-06 grammar-on-known-words —
  computed from fixture events and state.
- **No PII**, on the retention rule epic 32 already sets. _(Premise correction 2026-12-15: "epic 38" was old-numbering residue — old 38 → new 32, the ActivityEvent substrate that owns the retention rule; see [Old to new](../epics-25-49.md#old-to-new).)_

**Boundary — NON-GOALS (OUT):** CSAT/NPS surveys; an admin analytics console; funnel capture for guests
(still deferred by O3); a third-party analytics vendor.

**Rough AC (5):**

1. Week-1 registered retention is computable from committed events alone — **`account_registered`**
   (Epic 32's taxonomy, OI-6) plus the existing activity events — and the definition is in the
   artifact, not only in code.
2. Every event named above is emitted from 32's single write path as a member of 32's `ActivityEvent`
   union (the guardrail events `speaking_session_logged` / `speaking_zero_output_flagged` are emitted
   by Epic 37); a test asserts no feature writes its own event type outside the taxonomy, and the
   metric queries run on fixture events. _(Clause-7 correction 2026-12-16: the events this epic names
   are `account_registered` — owned and written by 32 (`epic-32.md:12,23`) — and the two guardrail
   events, whose names 32 owns and 37 emits (`epic-37.md:34-37`). `track_preference_selected`,
   `track_switch_intent` are withdrawn; the reveal-tap event `pinyin_reveal_logged` is a named member
   (32 owns, 40 emits, MVP-12); no AC of 47 depends on a non-member.)_
3. Guest activity leaves no server-side event rows without consent (T12 holds).
4. The cohort query for pivot churn returns a number on seeded fixtures, and returns zero rather than an
   error when the cohort is empty.
5. **CR/PS compliance rows (F-16, recorded 2026-12-16):** the six CR and six PS compliance rows are
   computed from fixture events/state and reported; a missing row fails the report export.

**UI scope:** `UI: reports archetype — one internal metrics surface.`

**Dependencies:** needs 32 (the event log and taxonomy — hard gate), 33 (observability), 27, 35, 37 (guardrail events), 38, 40 and 41. **Blocks:** 48 (release gate). _(Updated 2026-12-16: 33 and 37 added — S-03 makes 37 the guardrail emitter; S-07 names `account_registered` as the north-star source; 47 tests on fixtures.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the retention
definition, the taxonomy assertion and the empty-cohort test.

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

- **North-star definition?** Week-1 (D7) registered retention — owner decision D5 (2026-10-26): "% of
  new registered users active in their 2nd week", the v0 floor, no guest telemetry. → research
  `audit-2026/alignment-brief.md:107,118` (D5 + option B); `dual-path-deviation-2026-12-12.md`
  C10; roadmap `epics-25-49.md:206-212` (A38/A39).
- **Is there a benchmark or a target number?** No — "the north-star metric has no external benchmark
  — it must be defined in-house" (`audit-2026/alignment-brief.md:133`). Owner-only below.
- **Which events exist, and who owns/emits each?** `account_registered` — owned and written by 32,
  never for guests, no PII (`epic-32.md:12,23`; OI-6 in `open-items-oi-1-10.md:56-59`);
  `speaking_session_logged` / `speaking_zero_output_flagged` — names owned by 32, emitted by 37
  (`epic-32.md:12,20`, `epic-37.md:34-37,62`); `review_rating` — in 32's union, written
  written **inside the SRS write transaction** at the `SrsCardState` write path, through `recordWithin(tx)`
  (decision 2026-12-22; `epic-32.md` AC4 and scope bullet, superseding the 2026-12-16 async wording); `pinyin_reveal_logged` — owned by 32, emitted by 40
  (`epic-40.md`, MVP-12). No other name is a member.
- **Taxonomy shape and write path?** `object.action`, past tense, Zod union in `packages/shared-types`;
  single `ActivityService` write path, non-blocking; no PII (T12); monthly partition, 12–24 mo TTL
  (`epic-32.md:12,18,22`).
- **Are `track_preference_selected` / `track_switch_intent` real?** No — neither is in 32's taxonomy
  nor in any epic's scope (grep: only this file named them). Completed switches are rows in 41's
  committed `PathTransitionEvent` (`epic-41.md:36-38`), read on fixtures. Withdrawn (clause 7).
- **Speaking-guardrail compliance numbers?** 2+ hrs/week = 120 minutes; 15-minute structured prompts;
  two consecutive zero weeks raise the nudge, and the nudge never locks a tier (CR-03's "next tier
  unlocks" wording is not implemented — F-10). → research Stage 2 Curriculum Spec CR-03 + Sprint
  Backlog MVP-08; `epic-37.md:116-122`; per-learner target via `weeklyStudyHours`, default 2 h
  (`epic-37.md:55`).
- **What is a "Month 3–4 churn cohort" with no calendar?** The pack's cohorts sit "around Week-4 lag
  preview and Month-4 clean-Hanzi pivot" (research Sprint Backlog MVP-15); the plan replaces the date
  with the data trigger — 200–300 mastered `audio_spoken`, clamped `PIVOT_MASTERED_SPOKEN_MIN`
  ("Month 4" is authoring language) → `epics-25-49.md:55`, `epic-40.md:24-26`. Cohort on pivot state.
- **The twelve CR/PS rows?** CR-01..06 and PS-01..06 as written in the research Stage 2 Curriculum
  Specification and Stage 2 Path-Switcher Technical Spec (restated in the dual-path checklist §CR/§PS);
  the names in Boundary IN are the pack's.
- **Where is the metrics surface, and is it an admin console?** `reports` archetype — tables/charts
  with the export CTA in the header slot (`docs/guides/design/page-archetypes.md:460,481`); the S-12B
  admin console is deferred (C9). The pack's KPI endpoint is `GET /v1/admin/telemetry/kpis` (Admin) —
  research Stage 4 API Contracts §7; 48 owns the `/v1/admin/*` guard matrix over it.
- **Where is the report?** Verification artifacts live at the repo root `verification-artifacts/`;
  the `reports` header slot is the export action (`page-archetypes.md:481`).
- **Dependencies match the DAG?** Yes — every upstream Blocks line names 47 (`epic-32.md:31`,
  `epic-33.md:25`, `epic-35.md:104`, `epic-37.md:75`, `epic-38.md:44`, `epic-40.md:62`,
  `epic-41.md:91`), all shipped or earlier-closing; 33 is a soft observability edge (no AC reads it);
  no later epic is required for 47 to close. 47 is 48's input only.
- **Are guests and CSAT/NPS in scope?** No — guest rows only with consent (T12; `epic-32.md:23`), guest
  funnel deferred by O3, CSAT/NPS out by Boundary NON-GOALS (research MVP-16 lists them; the plan's
  deferral is deliberate).

**Owner-only decisions:**

- **What counts as "active" in week 2, and what is the success floor?** Recommended default: any
  `ActivityEvent` on days 8–14 after `account_registered`; no gate at launch — record the 10% cohort's
  week-1 retention as the baseline and set the floor before the 50% step.
- **Reveal-tap event name?** Not an owner item — the research mandates the signal (MVP-12: "logs
  Pinyin-reveal tap rate as churn-leading indicator"). `pinyin_reveal_logged` is the working name; 32
  may rename it in its taxonomy (one member either way).
- **Should the internal metrics surface sit behind the admin guard at launch?** Recommended default:
  yes — place it at `GET /v1/admin/telemetry/kpis`; 48's guard matrix closes it.

## Incoming from Epic 40 (recorded 2026-12-20)

- **Readiness inputs are not recorded yet.** Epic 40 closed with `completed-with-gaps`: its readiness
  indicator returns `dependencyRatio: null` and `homophoneClusters: 0` for every learner (AC5 of
  `docs/planning/epics/epic-40.md` stays unticked). Two sources are missing: reader token opens (the
  dependency-ratio denominator) and typing wrong-candidate events (the homophone-cluster input; the verify
  route records only the SRS rating, not the candidate or its syllable).
- **Decision for the Epic 32 taxonomy (owner, not decided here).** Recommended default: record reader token
  opens and typing candidate events as `ActivityEvent` members through Epic 32's single write path, the same
  route `pinyin_reveal_logged` takes, so the readiness read can count them. The epic that owns the readiness
  read is named in `docs/planning/epics-25-49.md` (Epic 47 reads `pinyin_reveal_logged` on fixture events).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
