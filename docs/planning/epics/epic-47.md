---
purpose: "Telemetry & KPIs — retention, pivot churn, switch adoption and speaking compliance on the activity log. Carries MVP-15."
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 47 — Telemetry & KPIs _(Sprint 8, Release Readiness)_

**Goal:** make the product's own claims measurable — the north star, the pivot's churn effect, whether
anyone switches, and whether the speaking guardrail is obeyed. All of it on the append-only event log, so
there is one write path and one retention rule.

**Carries:** MVP-15.

**Boundary — IN:**

- **North star:** week-1 registered retention (D5), computable from **`account_registered`** (owned by
  Epic 32, OI-6, no PII) plus the existing activity events, with no guest telemetry.
- **Pivot instrument:** reveal-tap rate and clean-hànzi adoption around the threshold; the month 3-4
  churn cohort that the pack predicts.
- **Switch instrument:** `track_preference_selected`, `track_switch_intent`, and completed switches, so
  the bridge's value is data rather than assumption.
- **Guardrail compliance:** weekly speaking minutes against target, and the two-week zero-output flag —
  the events `speaking_session_logged` / `speaking_zero_output_flagged` are owned by Epic 32's
  taxonomy and emitted by Epic 37; 47 tests on fixture events.
- **Composition sanity:** the served mix vs the intended bands, so a weighting bug is visible as data.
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
   metric queries run on fixture events.
3. Guest activity leaves no server-side event rows without consent (T12 holds).
4. The cohort query for pivot churn returns a number on seeded fixtures, and returns zero rather than an
   error when the cohort is empty.
5. **CR/PS compliance rows (F-16, recorded 2026-12-16):** the six CR and six PS compliance rows are
   computed from fixture events/state and reported; a missing row fails the report export.

**UI scope:** `UI: reports archetype — one internal metrics surface.`

**Dependencies:** needs 32 (the event log and taxonomy — hard gate), 33 (observability), 27, 35, 37 (guardrail events), 38, 40 and 41. **Blocks:** 48 (release gate). _(Updated 2026-12-16: 33 and 37 added — S-03 makes 37 the guardrail emitter; S-07 names `account_registered` as the north-star source; 47 tests on fixtures.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the retention
definition, the taxonomy assertion and the empty-cohort test.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
