---
purpose: Ratified epic plan 25–49 — dual-path product track + retained platform track, with the OI-1…OI-10 decision record
status: ratified
last-verified: 2026-12-22
type: planning
---

# Epic Plan 25–49 — Dual-Path Product + Retained Platform

**Status:** ✅ RATIFIED — owner-approved 2026-08-17; **D7 serial sequencing re-ratified 2026-08-21 (D10)** — full-scoped Epic 24 runs first to completion; epics 25–28 land on NestJS after

**Last Updated:** 2026-12-23 — Epic 49 closed as `completed` (owner approval "Approve completion"): roadmap row 49 set to completed on 49-1 to 49-5; dependency lines unchanged. Previously 2026-12-23 — Epic 49 scheduled by the owner: roadmap row 49 set to in-progress (pack [`docs/epics/epic-49/`](../epics/epic-49/README.md)); dependency lines unchanged. Previously 2026-12-23 — Epic 48 closed as `completed` by owner direction ("demote operating from ac"): AC5 (VER-01 UAT sign-off) demoted out of the acceptance criteria to OPERATING, so no unticked AC remains; the owner-run steps are OPERATING and do not block; roadmap row 48 set to completed (was completed-with-gaps at HEAD `fdb51e48`); the 45 and 47 closes ride in the same PR (owner final approval); 47 AC1 amended to week-2 on record. Previously 2026-12-23 — Epic 45 story 45-01 AC4 moved out to ENH-45-MIGRATE-CLEAN-DB (owner decision, close-all direction); the enhancement registry is `docs/planning/enhancements.md`. Previously 2026-12-22 — Epic 47 closed as `completed` (story 47-12 completed; 47-G3 deferred with the switch real-row check moved to ENH-47-SWITCH; the volume gate threshold is the owner's 40 s). Epic 45 closed as `completed` (close-all proposal, approved by the owner; the Linux binding load moved out to ENH-45-LINUX; epic 45 README records the moved-out items). Previously 2026-12-22 — Owner answers 1A to 7A recorded: roadmap row 40 set to completed to match its file; the pivot-KPI note no longer says owner decision pending (item G closed); epic 48 Decisions extended (45 named gaps, 31-47 rule, ADR-06 clause, epic 41 before 48, adapter story timing). Previously 2026-12-22 — Epic 48 takes over the epic 47 open items (owner decision 2026-12-22); the pivot-KPI note owner moved from epic 40 to epic 48. Previously 2026-12-22 — Epic 47 open items recorded (named limitations; pivot-KPI owner blocker; PathTransitionEvent writer located); Epic 47 closed as completed-with-gaps: roadmap row 47 set to completed-with-gaps; a new row for the learner-state read adapter for pivot KPIs (owner epic 40, status deferred) added; dependency lines unchanged. Previously 2026-12-22 — Epic 46 closed as completed: roadmap row 46 set to completed on 46-1–46-10 (AC1 to AC7 met; Tier 2 green at f232402e, gates 11 and 12 PASS; code-review findings carried forward in the epic README); the dependency lines are unchanged. Previously 2026-12-22 — Epic 44 closed as completed: roadmap row 44 set to completed (AC1 to AC6 met as delivered after the re-home to Epic 46; Tier 2 green at 59823a60, gate 12 PASS with findings carried to Epic 46; M2 deferred, A33); the dependency lines are unchanged. Previously 2026-12-22 — Epic 44 gaps re-homed into Epic 46: roadmap row 46 gains the nudge store, Settings control and Start lesson scope (stories 46-1 to 46-3), row 44 note updated, guest bucket not-v1 (BM L1); the DAG edges are unchanged (44 -> 46 stays). Previously 2026-12-21 — Epic 44 closed on M1: roadmap row 44 set to completed-with-gaps (AC1, AC2 and AC6 met; AC3, AC4 and AC5 open with not-v1 closures; M2 agent contract deferred, A33); the dependency lines are unchanged. Previously 2026-12-21 — Epic 42 closed: roadmap row 42 set to completed (gate 11 PASS, decision D13, truncated unit-only). Previously 2026-12-20 — Epic 42 close record: roadmap row 42 set to in progress (AC3 and AC4 open; not completed) on 42-1–42-9; the dependency lines are unchanged. Previously 2026-12-19 — Epic 39 close: roadmap row 39 marked completed and dated 2026-12-19 on 39-1–39-7, sequencing row 39 (Loops block) updated; the underlying dependency lines are unchanged. Previously 2026-12-19 — Epic 38 close: roadmap row 38 marked completed and dated 2026-12-19 on 38-1–38-9; the dependency lines are unchanged. Previously 2026-12-19 — Epic 37 close: roadmap row 37 marked completed and dated 2026-12-19 on 37-1–37-7, sequencing row 37 (Loops block) updated; the underlying dependency lines are unchanged. Previously 2026-12-18 — Epic 35 close: roadmap row 35 marked completed and dated 2026-12-18 on 35-1–35-16, sequencing row 35 (Loops block) updated; the underlying dependency lines are unchanged. Previously 2026-12-18 — Epic 34 close: roadmap row 34 marked completed and dated 2026-12-18 on 34-1–34-12, sequencing row 34 marked completed; the underlying dependency lines are unchanged. Previously 2026-12-17 — Epic 33 close: roadmap row 33 marked completed and dated 2026-12-17 on 33-1–33-10; the underlying dependency lines are unchanged. Previously 2026-12-16 (epic-plan repair — dependency graph: the 29 → 31 re-slice of 29-3/29-5/29-6, the closure contract in `README.md`, S-01..S-05/S-07 edges rewritten in epics 29–32/35/37/38/39/41/42/44/46/47, the roadmap rows, DAG and critical path regenerated from the dependency lines; dated 2026-12-16. Previously 2026-12-15 — Epic 27–30 planning reconciliation — owner-approved fix pass: Epic 30 roadmap row reduced to the M1 closure + moved scope; EXP-01 row records the 57-word/117-character shortfalls; sequencing and critical-path rows reconciled with the dependency lines; dated 2026-12-15. Previously 2026-12-14 — Epic 35 + 28: dated measured-premise pointers added to `epics/epic-35.md` and to `epic-28.md` — the inherited "70 → 148" grammar premise is withdrawn on Epic 28 decision D3, measured 21 rows, and `epic-28.md` now carries D1–D6; Epic 26 close 2026-10-31: as-shipped pointer added to §Epic 26, carrying the corrected A26 premise; Epic 25 close 2026-10-27: A25 supersession pointers added to §Epic 25; 2026 PO × Designer audit amendments — see §2026 Audit Amendments; Epic 28 deferral receivers recorded 2026-12-14: HSK 1–2 grammar authoring → Epic 35, radicals 21–100 → EXP-01, pre-generated two-speed audio → Epic 38)

**Provenance:** Built from the Architect re-slice (epics 25–40, all blocks + sequencing + re-slice notes) + the OI-1…OI-10 decision record; anchored to the RATIFIED business model BM-1 + tech-mapping D1/D7 DECIDED. Promoted to `docs/planning/` as the committed source of record (2026-08-17); BRs for epics 25+ build against this plan. **2026-08-21 re-ratification:** the D7 execution model is **serial**, not parallel-with-25–28 (decision-log **D10**); this supersedes the earlier "D7 ∥ 25–28, P0-1 first gate" framing (see the Context Summary reversal note + OI-1).

> ⚠️ **Re-ratification (2026-08-21, D10):** the earlier **"D7 shell-swap parallel with 25–28; P0-1 first gate"** constraints are deliberately **reversed** — **full-scoped serial Epic 24 runs FIRST to completion (15 stories, including the P0-1 security stopgap as 24-1); epics 25–28 START AFTER, all on NestJS.** Every former B-gate becomes A (absorb) or C (declare). This is an owner decision (owner re-ratification), not an editorial change.

---

## Dual-path rescope (2026-12-12)

The owner adopted the dual-path research pack as the product's base and **replaced the planned product
epics with the research's roadmap**. The 27–40 plans were never built — no business requirements, no
implementation folders, no branches — so the numbering is reused: one sequence, **27 to 49**, in build
order. Only epics 24, 25 and 26 are shipped history.

Two tracks run on the same repo. The **product track (27–41, 47–48)** is the dual-path build; the
**platform & AI track (31–34, 42–46)** is retained, and four of its epics block product work (31 scores the
tone gate, 32 carries the event log, 33 makes logs readable, 34 enforces quotas).

### Old to new

| Old | New    | What happened                                                                                                                                 |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 27  | **27** | Gate & data calibration → the rebase and counts move into 27; M1's phoneme layer and radical path are **carried, not absorbed** (see epic-27) |
| 28  | **27** | Review & SRS integrity → the mastery vector and migration; its review-calibration and Q8 scope is **carried, not absorbed**                   |
| 29  | **34** | AI gateway — unchanged scope, new number                                                                                                      |
| 30  | **42** | Assistant Explain — unchanged                                                                                                                 |
| 31  | **43** | Assistant Conversation — unchanged                                                                                                            |
| 32  | **39** | Suggestions → folded into the reader as one recommendation surface                                                                            |
| 33  | **44** | Guardian + agent contract — unchanged                                                                                                         |
| 34  | **45** | FSRS `srs-core` — unchanged                                                                                                                   |
| 35  | —      | Eval harness — dropped, already deferred by A35                                                                                               |
| 36  | **31** | ASR + tone — unchanged, and now a hard blocker of 29                                                                                          |
| 37  | **46** | HSK exam-prep — unchanged, and now the exam end of the Standard track                                                                         |
| 38  | **32** | ActivityEvent — unchanged, and now a hard blocker of 47                                                                                       |
| 39  | **33** | Observability — unchanged                                                                                                                     |
| 40  | **40** | "Next for you" → replaced by the readiness diagnostic and the data-threshold pivot; no adaptive sequencer in v1                               |
| 41  | **49** | Traditional characters — unchanged; scheduled and completed 2026-12-23                                                                        |

### Decisions in force

- **BM-3** permits one onboarding prerequisite: the Pinyin/tone module, passable by every visitor and
  never paid for. L1 and L2 are otherwise unchanged.
- **The pivot fires on data** — 200–300 mastered spoken words — never a calendar date. "Month 4" is
  authoring language only.
- **The gap queue runs** recognition → handwriting subset → grammar → unseen vocabulary.
- **BM-4** makes the learn lane two tracks over one vocabulary layer; L3/L4 stay ratified with no v1 build, and L7 is clarified as HSK-level organization independent of track weighting.
- **The number is the build order** (recorded 2026-12-17): every dependency of epic N is a
  lower-numbered epic — a dependency sits behind the epic that needs it — so the plan reads top to
  bottom. The `Dependencies:` line in each epic is authoritative and can only name numbers below its own
  (closure contract clause 9; `npm run epic:ready -- NN` checks the dependencies are closed).

> ⚠️ **Pre-rescope sections (2026-08 numbering) — superseded by §Dual-path rescope.** The sections from
> `## Context Summary` through `## Design-System (Spine) Adoption Track` are the pre-rescope plan, kept as
> history. Epic numbers inside them follow the pre-2026-12-12 order: old 29 → **34** (AI gateway), old 30
> → **42** (Explain), old 31 → **43** (conversation), old 32 → **39** (suggestions), old 33 → **44**
> (Guardian), old 34 → **45** (FSRS), old 36 → **31** (ASR), old 37 → **46** (HSK prep), old 38 → **32**
> (ActivityEvent), old 39 → **33** (observability), old 40 → **40** (superseded by the data-threshold
> pivot), old 41 → **49**. The [Old to new](#old-to-new) table is the authority; the lists below are
> re-pointed where still cited.

## Context Summary

Reviewed: `docs/business/business-model.md` (ratified L-series, P11-AMEND, Appendix B) plus the calibrated guest-access, tech-mapping, and production-readiness working specs. Locked constraints honored unchanged: D1=NestJS 11, **D7=full-scoped serial Epic 24 first; 25–28 after, on NestJS** (old 29/30/31 → new **34/42/43** land on NestJS) — ⚠️ deliberate owner re-ratification 2026-08-21 (D10) **reversing** the earlier "D7=shell-swap parallel with 25–28" + "P0-1 first gate" framing; **P0-1 absorbed into Epic 24 (24-1 stopgap)** instead of being epic-25's gate 1; P0-2 re-based as data prerequisite, 4 satellite carve-outs, business-deferred items kept out of scope.

## Re-Slicing Principles

1. **Epic numbers 25–40 are kept stable** — every decision-log anchor (`epic-25` P0-1, `epic-27` rebase, old `epic-29` quota → new **34**, old `epic-31` conversation demo-quota → new **43**, old `epic-36` Q11-gated → new **31**, old `epic-37` after rebase → new **46**, old `epic-38` ActivityEvent → new **32**, old `epic-39` observability → new **33**, `epic-40` L3/L4) stays valid. No renumbering, no merges.
2. **Re-slicing is done by re-bounding** — sub-scope moved between epics so each has a single closable purpose with explicit non-goals.
3. **The four widest epics (26, 27, 29, 33) are structured as two gated milestones each** — each milestone is a closable horizontal/vertical slice with its own AC set, so no epic feels like a mega-epic. Each is flagged with a _recommended split_ if it grows.
4. **UI is folded into its epic** as `UI: <what> — design spec TBD`. Backend-only epics say `UI: none` explicitly.
5. **ACs are testable and gate-aligned** — backend → integration test / endpoint contract; frontend → component/story or e2e; close criteria reference the repo's two-tier gates (Tier 1 per-change, Tier 2 at story/epic-close).

---

## Design-System (Spine) Adoption Track

**Status:** ADDED 2026-10-24 — formalizes how the remaining spine adoption attaches to this plan. Spine
(`C:\CodeProjects\Personal\spine`) is the generic design-system source of truth; this repo owns only the
theme overlay and `domain.pinyinpal` support tokens.

**Current state (2026-10-21, commit `4c7596aa`):** foundation layer only — 5 `--page-measure-*` tokens plus
pad / rhythm / gutter, `PageShell` as the single archetype→measure map (16/18 routes conform),
`design-audit:foundation` gate, spine MCP wired. **Still open:** the Night Bench theme (ADR-011 ratified
2026-09-12, unapplied), semantic token-name alignment, the component model (closed variants + 12 states +
spec-first registry entries), full-scope gates in CI, and spine's review governance.

**Why this section exists:** 11 of the 16 epics below carry UI, all tagged "design spec TBD" and none
naming spine. The foundation-first principle still holds: a page conforms to the spine law BEFORE the epic
builds on it.

**Adoption mapping:**

| Adoption item                                                                                                                                                               | Owned by                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Token consolidation, semantic name alignment, Night Bench paint, **mode-aware chrome (rail collapse + recessed top bar + `mode`/`chrome` fields in `page-inventory.json`)** | **Pre-26 spine epic** (insert before Epic 26)                                                                                 |
| Gate/CI repair + doc/config alignment                                                                                                                                       | same pre-26 spine epic                                                                                                        |
| Component model (spec-first registry entries, per new surface)                                                                                                              | **each UI-carrying epic at BR time** (pre-rescope list: 26, 28, 30–33, 36, 37, 39, 40 — current: each epic's `UI scope` line) |
| Review governance (R0→R3 + rubric)                                                                                                                                          | process epic, reused at every UI epic close                                                                                   |

**Amends Re-Slicing Principle 4:** a UI-carrying epic's `UI:` line resolves at BR time against spine — it
names the page **archetype** (and its `--page-measure-*`), the **components** (existing spine registry or a
new spec-first entry), and the **states** (the 8-state set in `docs/templates/epic-readme-template.md`). "design spec TBD" means "design spec via spine
registry — see this track", not "to be invented per epic".

**Sequencing rule (spine `docs/design-process.md`):** semantic names before paint; paint before component
migration. Never restyle a surface before its tokens are aligned to spine's names.

---

## 2026 Audit Amendments (PO × Designer, 2026-10-26)

> **Re-pointed 2026-12-12.** The dual-path rescope moved epics, so each amendment below names the epic
> that now owns its subject — A27 to 27/28, A28 to 35, A30 to 42, A31 to 43, A32 to 39, A33 to 44, A34 to
> 45, A36 to 31, A37 to 46, A41 to 49. Two are no longer live: **A35** (eval harness) targets a dropped
> epic, and **A40** ("Next for you" replacing the phase gate) is superseded by epic 40's data-threshold
> pivot, which keeps no adaptive sequencer. Everything else stands unchanged.

**Provenance:** the 2026 Product-Owner × Designer × market-data audit (working record: Resume repo
`_archive/pinyinpal-vision/audit-2026/`). These amend the ratified plan above at the scope level.
They do **not** renumber epics (Re-Slicing Principle 1 holds); nothing is dropped. Each amendment is the
scope delta to apply at that epic's BR; where an amendment conflicts with the body above, the amendment
wins at BR time.

**A0 — Insert the pre-26 spine epic (mode-aware chrome).** The Design-System track names a "pre-26 spine
epic" for token consolidation + Night Bench paint; it must additionally own the **unimplemented half of
the design system: mode-aware chrome** — rail collapse + recessed top bar in Focus, plus `mode` and
`chrome` fields in `page-inventory.json` so the anatomy gate can enforce what it cannot currently even
represent. Without it, every Focus surface fails the dual-mode chrome law (NN1) and the two canonized
exemplars (`/practices/review`, `/practices/quiz`) ship one-mode. The chrome **build** is deferred to epic
execution; this section names the owner and scope. (Audit: Designer cross-epic summary; PO note 9.)

**A25 — Epic 25: re-bound the gate scope.** Remove the six phase-gated Learn routes from 25's boundary:
`business-model.md` §3 ratifies "Learn = no lock" for guests and L6 makes roadmap theory "signals, not
walls". Guest scarcity = session-local progress + demo quotas, not content walls. The guest-state region
also moves out of `AppLayout` (persistent) into a Browse-only surface. Keep P0-1, guest identity lockstep,
and guest cost-surface verification.

**A26 — Epic 26: precondition — quiz shell chrome first.** `/practices/quiz` fails the Focus chrome law
today (rail open, completion CTA outside a completion slot, `window.location.href` escape hatch). Fix the
shell before multiplying its surface by four formats; otherwise 26 propagates the defect.

**A27 — Epics 27 and 28: HSK 3.0 confirmation + verify-at-BR** _(re-pointed 2026-12-16: the retired "27-M2" label is gone — the rebase is Epic 27's shipped data, the verify-at-BR clause is `epic-28.md` §A27)_. The rebase is correctly pinned to the 2025
syllabus (3,088 chars / 10,943 words / 300–5,400 cumulative); the audit's market check confirms HSK 3.0
is 9 levels, released 2025-11, **worldwide launch 2026-12-13**, speaking compulsory from L3. Add to the
BR: re-verify the per-level counts against the official syllabus PDF (the audit could not load it), and
drop any residual "2026 revision" language — there is no further revision; "2026" refers to the 3.0
rollout date.

**A28 — Epic 35: two preconditions (moved from the retired Epic 28).** (1) Split the session picker out of `ReviewView` before the
comprehension surface lands — Review is the canonized North Star and must not host its own picker inside
the Focus column. (2) Scope interleaving to **confusable-similar categories only**: the interleaving
meta-analysis cautions against it for words generally; only discrimination learning benefits.

**A29 — no amendment.** The gateway/cost-governance epic (now 34) is sound and is a hard dependency of 42, 43, 44 and 46 (old 31 → new 43; corrected 2026-12-16; 31 — old 36 → new 31 — was a dependency until 2026-12-17, when it took its own ASR guest attempt budget).

**A30 — Epic 42: Explain slot must be mode-aware.** Keep the deterministic retrieval module (reused by
43/44 — corrected 2026-12-16: was "31/33", old numbering; old 31 → 43, old 33 → 44). The Explain slot is
an in-card Focus surface; it must collapse into the Focus chrome, not render
as an always-on card, and definitions are L2-only (matches the 2026 learning-science evidence).

**A31 — Epic 43: gate the spec on the #11 decision.** Before the conversation panel is specced, record
the composition/portals decision (extract `useFocusTrap` vs adopt Radix at 43 — corrected 2026-12-16:
was "31", old numbering; old 31 → 43). The panel is the first
compositional Focus surface and cannot be specced against a pattern that does not exist.

**A32 — Epic 39: split hosts by mode.** Recommendation cards are Browse (dashboard) only; the in-review
host is removed (it violates the one-task/one-CTA Focus law). Keep dismiss + why.

**A33 — Epic 44: defer M2, constrain M1.** Keep the E.4 content lane; the Made-for-You lesson is a
`detail` archetype with a single primary CTA (not a multi-CTA dashboard). **Defer M2 (G6 machine-token /
agent contract)** — lowest business value in the Tier-1 critical path; re-sequence it after Q11/46 (corrected 2026-12-16: was "Q11/37", old numbering; old 37 → 46, the HSK exam-prep epic — 37 is now the Speaking Guardrail).

**A34 — no amendment.** Build on FSRS-6 (now 45) (21 params, trainable decay) as planned.

**A35 — dropped epic: defer.** ML-ops eval/fine-tuning is `UI: none` and invisible to the demo funnel; defer
until the north-star metric exists and 34/40 have produced something to fit against.

**A36 — Epic 31: defer on Q11 (tightened to tone) + pitch-contour-first.** Q11 must validate **tone
grading**, not generic ASR (see the OI-7 caveat below). On pickup, the speaking UI must be
**pitch-contour-first** (visual F0 overlay — the only feedback with direct tone-efficacy evidence), and
any dense list it shows follows the #10 data-density contract in
[`docs/guides/design/uiux-fundamentals.md`](../guides/design/uiux-fundamentals.md) (its §1 #10 bullet and
"the two genuinely deferred items": `tabular-nums`, status via roles, row-height tokens). The speaking
surface carries no dense-scan requirement of its own. Until Q11 passes, the §2 premium-AI pair ships
conversation-only. _(Premise corrected 2026-12-16: the original wording said the UI "must consume the
pre-written #10 dense-data spec" — no such spec exists; `data-density-spec.md` was retired 2026-10-31 and
`uiux-fundamentals.md:41` records the contract as its own #10 bullet.)_

**A37 — Epic 46: name the archetypes + resolve the #10 dense contract ahead.** The exam-prep mode is `list`
(part picker) / `detail` (timed mock) / `reports` (results). Resolve the #10 data-density contract at the
first dense surface — Epic 40's readiness diagnostic is a `reports` page and ships before 46 — so the dense
scan pattern is designed once, not invented per page; it is the §1 #10 bullet of
[`docs/guides/design/uiux-fundamentals.md`](../guides/design/uiux-fundamentals.md). Do not write a new spec
file (the former `data-density-spec.md` was retired 2026-10-31). _(Premise corrected 2026-12-16: the
original wording called `reports` "currently an unused closed-set archetype" — false; the ledger already
maps `/learn/foundations/reference` to `reports`, and Epics 40, 41 and 47 claim it as well —
`.github/page-inventory.json:288-290`, `docs/guides/design/page-archetypes.md`.)_

**A38/A39 — add the v0 north-star metric.** Define the metric in **Epic 47** (re-pointed 2026-12-16: 47
owns the north-star metric): **week-1 (D7) registered retention** — % of new registered users active in
their second week, computable from `account_registered` (Epic 32, OI-6) + `ActivityEvent` (no guest
telemetry required). The growth metric (demo→register) is added when guest
telemetry unblocks. This closes the "no north-star" gap; Epic 47 defines and measures the metric from
34/35/40's output (corrected 2026-12-16: 47 depends on 35 and 40, not the reverse — 47's dependency
line lists 32, 33, 27, 35, 37, 38, 40 and 41).

**A40 — Epic 40: superseded 2026-12-12.** "Next for you" **replaces** the phase gate as the default sequencing
rail; it does not sit beside it. _(Corrected 2026-12-16: the "sequence 40 after the v0 north-star exists"
sentence is withdrawn — Epic 47 depends on 40, not the reverse; the north-star measurement in 47 reads
40's pivot output. The 2026-12-12 supersession stands.)_

**A41 — Epic 49: re-derive against BM-1.** The traditional-character toggle was written before L1/L2; its
"gated to Phase 4+" and backend-persisted preference must be re-derived against the current model (demo
quota; no hard walls; persistence = the only lock), and the control moves out of the global nav into a
`settings`-archetype surface.

**Held out of this doc (BM-1's own gate):** the §2 positioning reframe (premium surface = "conversation +
per-syllable tone measurement") and the free-tier-vs-paywall pricing question are business-model changes;
they go through BM-1's change gate, not this plan.

**Execution is epic-distributed (2026-10-26).** The surface-level rework is NOT a separate shared-shell
program: it rides each UI-carrying epic at design-spec time. Every UI epic runs its surfaces through
revalidation and **reworks a surface
from scratch when revalidation fails** — the shared mode-aware chrome shell (rail collapse + recessed top
bar, PR #56) is the baseline each epic consumes, and the pre-26 spine epic (A0) finishes it. The
"session = route, not modal" rule (no third mode) is part of that guide and binds every session surface.

---

## Epic files

One file per epic, ordered by build sequence.

Rows regenerated 2026-12-16 from the `Dependencies:` line of each epic (closure contract clause 8 — the
line is the source; this table only echoes it).

| Gate (its `Dependencies:` line) | Epic                                                               | Role                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shipped                         | [27 — Lexical & Mastery Spine](epics/epic-27.md)                   | One word, four skill dimensions, `track`, HSK rebase                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| shipped (needs 27)              | [28 — HSK 1–2 + Top 200 Dataset](epics/epic-28.md)                 | Re-tag the existing corpus to the pack's dataset                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| completed — shipped M1          | [29 — Shared Pinyin & Tone Gate](epics/epic-29.md)                 | BM-3's prerequisite: shipped gate substrate (29-0/29-1/29-2/29-4); 29-3/29-5/29-6 moved to 31 (2026-12-16)                                                                                                                                                                                                                                                                                                                                                                                                              |
| shipped (needs 27)              | [30 — Goal-Based Router](epics/epic-30.md)                         | Closed 2026-12-15 on M1 scope: decision matrix, storage, API, wizard (real loop preview to 35/38; post-gate link edit carried to 31, link only)                                                                                                                                                                                                                                                                                                                                                                         |
| completed — M1                  | [31 — ASR Pronunciation & Tone Feedback](epics/epic-31.md)         | **Blocks 35/38** — the tone gate's scorer, plus the moved 29-3/29-5/29-6 (orchestrator, guest budget, gate wizard); closed 2026-12-17 on M1, Q11 gates M2 only                                                                                                                                                                                                                                                                                                                                                          |
| completed                       | [32 — ActivityEvent Substrate](epics/epic-32.md)                   | **Blocks 34, 37, 40, 43, 44, 45, 47** — the event log + taxonomy (`account_registered`, guardrail events, `pinyin_reveal_logged`); closed 2026-12-17 on 32-1–32-7                                                                                                                                                                                                                                                                                                                                                       |
| completed                       | [33 — Observability & Production Hardening](epics/epic-33.md)      | **Blocks 34, 47** — structured logs, health split, metrics + alerting (no `AICallLog`; cost slice in 34); closed 2026-12-17 on 33-1–33-10                                                                                                                                                                                                                                                                                                                                                                               |
| completed                       | [34 — AI Gateway, Cost Governance](epics/epic-34.md)               | **Blocks 42, 43, 44, 46** — AI gateway, quota + breaker, cost-per-feature + AI-cost alerting; closed 2026-12-18 on 34-1–34-12                                                                                                                                                                                                                                                                                                                                                                                           |
| completed                       | [35 — Standard HSK Loop](epics/epic-35.md)                         | **Blocks 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, 49** — weighted composition, 80/20 split; owns the `LoopPreview` contract, the `standard_hsk` provider and the mastery seam (`isMastered`/`getStudiedSet`); closed 2026-12-18 on 35-1–35-16                                                                                                                                                                                                                                                                            |
| needs 27, 28, 35                | [36 — Writing Practice Surface](epics/epic-36.md)                  | Net-new: trace-and-self-grade; owns the handwriting rating route (`HANDWRITING_SUPPRESSED`)                                                                                                                                                                                                                                                                                                                                                                                                                             |
| completed                       | [37 — Speaking Guardrail](epics/epic-37.md)                        | Net-new: weekly minutes against the fixed 120-min floor, prompts, nudge; emits the guardrail events; closed 2026-12-19 on 37-1–37-7                                                                                                                                                                                                                                                                                                                                                                                     |
| completed                       | [38 — Fast Casual Loop](epics/epic-38.md)                          | 80/20/0, writing suppressed server-side; the real `fast_casual` adapter against 35's `LoopPreview`; closed 2026-12-19 on 38-1–38-9                                                                                                                                                                                                                                                                                                                                                                                      |
| completed                       | [39 — Reader with Progressive Reveal](epics/epic-39.md)            | Three render modes, no permanent ruby; closed 2026-12-19 on 39-1–39-7 (gate 11 owner-accepted exception, see the epic README)                                                                                                                                                                                                                                                                                                                                                                                           |
| completed                       | [40 — Rolling Lag & the Pivot](epics/epic-40.md)                   | Readiness diagnostic, data-threshold pivot; emits `pinyin_reveal_logged`                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| completed                       | [41 — Path-Switch Bridge](epics/epic-41.md)                        | Carryover summary, four-tier gap queue                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| completed                       | [42 — Assistant Explain + Retrieval](epics/epic-42.md)             | Retained; owns `Retriever` / `PhaseScope`; nine stories completed 2026-12-20 (HEAD `7d4f6034`); AC1-AC5 met (AC4 amended, D11-D13); gate 11 PASS 2026-12-21 (D13); closed 2026-12-21 on 42-1–42-9                                                                                                                                                                                                                                                                                                                       |
| needs 42, 34, 35, 32            | [43 — Assistant Conversation (SSE)](epics/epic-43.md)              | Retained                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| completed — M1                  | [44 — Guardian Content + Agent Contract](epics/epic-44.md)         | Closed 2026-12-22 on M1 scope (A33): AC1–AC6 met as delivered; nudge store, Settings control and Start lesson re-homed to Epic 46, guest bucket not v1 (BM L1); M2 agent contract and machine tokens deferred                                                                                                                                                                                                                                                                                                           |
| completed                       | [45 — FSRS Deep Modeling](epics/epic-45.md)                        | Closed 2026-12-22 (first close 2026-12-21) on 45-01–45-07 and 45-G2 to 45-G4: srs-core, UserSrsParams, scheduler swap, fitting job; replaces interval-doubling. Binding AC1–AC5 met. Linux binding load moved out to ENH-45-LINUX (owner decision 2026-12-22). Story 45-01 AC4, clean-database migrate, moved out to ENH-45-MIGRATE-CLEAN-DB (owner decision 2026-12-23; registry [enhancements](enhancements.md))                                                                                                      |
| completed                       | [46 — HSK Exam-Prep Mode](epics/epic-46.md)                        | Closed 2026-12-22 on 46-1–46-10: mock exams by part, scores persisted for users, prediction, Guardian-validated LLM summary; plus the Epic 44 gaps (nudge store, Settings control, Start lesson stepper). Review findings carried forward                                                                                                                                                                                                                                                                               |
| completed                       | [47 — Telemetry & KPIs](epics/epic-47.md)                          | Retention, pivot churn, switch adoption, guardrail compliance (fixture events). Needs 27, 32, 33, 35, 37, 38, 40, 41. Closed 2026-12-22 on 47-1–47-12 and 47-G2, 47-G4 to 47-G6 (47-G3 deferred): pivot KPIs (47-12), whole-log volume gate p95 under 40 s at 10^6 rows (47-G2, owner threshold). Switch real-row check moved out to ENH-47-SWITCH; repo-wide `states[]` and 401 wording moved out to ENH-REPO-STATES-401 (owner decisions, 2026-12-22). Soft-deleted refresh decision closed (fail closed, `3aaa2d54`) |
| completed (47-12)               | [47 — Learner-state read adapter for pivot KPIs](epics/epic-47.md) | Owner epic 47 (reopened 2026-12-22; supersedes the move to 48 for ownership; epic 40 is not reopened). Needed by 47 so `cleanHanziAdoption` and `pivotChurnCohort` stop reporting insufficient in production. Planned as story 47-12 (carry-forward (a) of epic 47)                                                                                                                                                                                                                                                     |
| completed                       | [48 — Release Readiness](epics/epic-48.md)                         | Closed 2026-12-23 on 48-1–48-7, 48-9–48-11 (completed) and 48-8, 48-12 (deferred, owner-run). AC5 (VER-01 UAT sign-off) demoted to OPERATING by owner direction (2026-12-23); the owner-run steps are OPERATING and do not block. 45 and 47 closed in the same PR. The only declared release gate (assembled 31–47, 32/33 included)                                                                                                                                                                                     |
| completed                       | [49 — Traditional Characters](epics/epic-49.md)                    | Re-derived against BM-1 (A41); scheduled 2026-12-23, completed 2026-12-23 on 49-1 to 49-5                                                                                                                                                                                                                                                                                                                                                                                                                               |

Named limitation (Epic 47 close, 2026-12-22; closed the same day by story 47-12, commit `ebdd835e`): pivot KPIs `cleanHanziAdoption` and `pivotChurnCohort` report insufficient in production until a learner-state read adapter ships. Owner: epic 47 (reopened 2026-12-22; story 47-12; supersedes the move to epic 48 for ownership; epic 40 is not reopened). The tiles are insufficient in production: true. The epic 40 status discrepancy is closed by owner answer 1A (2026-12-22): roadmap row 40 set to completed to match its file (`epic-status: completed`). Open-item homes and blocking impact for Epic 47 (items A to I, with open flags): `docs/epics/epic-47/README.md`, section "Open items found at close".

Shipped history: [Epic 25](epics/epic-25.md) (PR #61) · [Epic 26](epics/epic-26.md) (PR #62).
Also here: [Re-slice Notes](re-slice-notes.md) · [Resolved Open Items OI-1…OI-10](open-items-oi-1-10.md).

### Coverage — every research artefact has a home

**The 12 v1 screens** (the pack's S-01…S-12):

| Screen                                                                          | Epic          | Note                                                                                                                                             |
| ------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| S-01 goal router · S-02 tone gate · S-03 track confirmation                     | 30, 31        | 30 is the routing wizard; 31 owns the tone-gate wizard (`/learn/tone-gate`, moved from 29 on 2026-12-16); 29 supplies the shipped gate substrate |
| S-04 HSK home · S-05 lesson/chunk · S-06 trace canvas · S-07 speaking guardrail | 35, 36, 37    | The daily queue is a composition rule, not a home screen                                                                                         |
| S-08 Fast Casual home · S-09 reader · S-10 Month-4 pivot reader                 | 38, 39, 40    | Same, and the pivot is the reader's third mode                                                                                                   |
| S-11 carryover summary · S-12A gap queue                                        | 41            | Both halves of the bridge                                                                                                                        |
| S-12B admin console                                                             | 48 (deferred) | **deferred (C9)** — admin console not built; tagging is seed data, flags are config; Epic 48 carries the route-level RBAC guards only            |

**The 4 launch gates:** VER-01…VER-04 sit in **48**.

**Post-v1, recorded so nothing is silently lost** (the pack's Stage 7):

| Item   | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EXP-01 | HSK 3-4 curriculum expansion (2,000 words, 1,096 recognition, 400 writing, 339 grammar), plus the 80 radical records (radicals 21–100) carried from Epic 28 (recorded 2026-12-14), plus the 57-distinct-word shortfall against the syllabus's 11,000 and the 117-character shortfall against the 3,088 ceiling carried from Epics 27/28 (recorded 2026-12-15), plus the 1,100 HSK writing characters above L2 (not authored in v1: Epic 36 ships the derived L1-2 100; this item owns the HSK 3-4 slice; recorded 2026-12-19, 28-4 AC5) |
| EXP-02 | Bidirectional switching (the reverse of 41)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| EXP-03 | 60 fps automated stroke validation (replaces 36's self-grade)                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| EXP-04 | Casual-speed speech scoring and regional cadence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| EXP-05 | Embedded tutor booking and dual-subtitle media player                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**The 4 PoC gates:** PoC 1 (tone grading) is 31 and its fallback is 31's isolated tone-pair drill scope
(29's tone-pair stories moved there 2026-12-16); PoC 2 (handwriting)
is 36, whose self-grade flow _is_ the fallback; PoC 3 (shared-object model) is 27, with 41's manual-placement
degradation as its fallback; PoC 4 (media/tutoring) is 37's external links now and EXP-05 later.

## Risk owners (recorded 2026-12-16)

The research risk register is echoed here where an owner is needed; the 2026-12-15 reconciliation had
left R-01 and R-03 with no owner (F-09).

- **R-01 — dual-curriculum content maintenance (High/High, Critical).** **Owner: Epic 27/28 (content) and
  the epic plan (authoring cap).** Mitigation: the **authoring cap (C6)** — v1 authors HSK 1–2 only; the
  cap is an authoring limit, not a content removal (shipped lanes stay; HSK stays a tag). **Single source
  of truth:** one `Word` lexical layer for both tracks (Epic 27) with one taxonomy (`ActivityEvent`,
  Epic 32) — no second corpus, no second item state.
- **R-03 — v1 feature bloat replicating single-purpose apps (High/High, Critical).** **Owner: the owner
  (scope) + the epic plan.** Mitigation: the **Three-Job Core** scope line — v1 is the three functional
  jobs the research deduplicated: (1) the shared tone foundation, (2) one of the two tracks' daily
  loops, (3) the one-way bridge into HSK. Anything outside that line is deferred/post-v1 (EXP-01..05,
  the deferred list in this plan) and needs an owner decision to enter v1.

**The 6 architecture decisions:** ADR-01/02/03 describe the app as it already is (modular monolith, one
relational store, responsive SPA); ADR-04 is 31/36's PoC-gated fallbacks; ADR-05 is 37's tutor deep-links;
ADR-06 is 48's feature-flag governance.

Deliberately deferred from the pack's own v1: the Admin RBAC console (S-12B), CSAT/NPS, the Month 3-4
churn dashboard, and the S-04/S-08 daily-queue home screens.

## Dependency DAG (repaired 2026-12-16, re-measured 2026-12-16)

`A → B` means B needs A (A is on B's `Dependencies:` line). Contract:
[closure contract](README.md#closure-contract-epics-2749). 27, 28 and 30 are shipped; **29 closes on its
shipped M1** (29-0/29-1/29-2/29-4) and is therefore still a source. Edges sourced from the shipped 25, 27,
28 and 30 are omitted (already satisfied); 29 is listed because it has not closed yet. Every other edge
points to an earlier-closing epic, and **48 is the only declared release gate.**

- 29 → 31, 35, 38
- 31 → 35, 38
- 32 → 34, 37, 40, 43, 44, 45, 47
- 33 → 34, 47
- 34 → 42, 43, 44, 46
- 35 → 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, 49 (edge 35 → 38 only — S-01: 35 owns the `LoopPreview` contract, 38 the adapter)
- 36 → 38, 41 (38's `HANDWRITING_SUPPRESSED` AC calls 36's rating route — research Stage 4 API contracts §2)
- 37 → 47, 49
- 38 → 39, 40, 47
- 39 → 40, 41, 49
- 40 → 41, 47
- 41 → 47
- 42 → 43, 44
- 43 → 44
- 44 → 46 (46's AC4 summary is validated by 44's Content-Guardian)
- 31–47 → 48 (release gate — 48's `Dependencies:` line reads "needs 31-47 complete — 32 and 33 included", so it assembles every earlier epic; sole declared exception to closure clause 1)

**Build order (the number is the order):** 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43,
44, 45, 46, 47, 48 — every dependency is a lower number, so the numeric order is a valid topological
order (closure contract clause 9). 49 (after 35, 37 and 39) was scheduled on 2026-12-23 and stays outside the v1 closing
order. **No cycles.**

## Sequencing Summary

| Block             | Epics              | Gate into the block                                                                                                                                                                                                                                                                             |
| ----------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation        | 27; 28; 30         | shipped — 27 is the substrate; 28 and 30 need 27 (30 shipped 2026-12-15 on its M1 scope)                                                                                                                                                                                                        |
| Closing           | 29                 | none — closes on its shipped M1 (29-0/29-1/29-2/29-4; 29-3/29-5/29-6 moved to 31)                                                                                                                                                                                                               |
| Parallel platform | 32, 33             | no gate — 32 needs 25/27 (shipped); 33 needs nothing (46 moved to Retained engines — it needs 34)                                                                                                                                                                                               |
| AI gateway        | 34                 | completed — closed 2026-12-18 on 34-1–34-12: needed 32 and 33 (both closed 2026-12-17; 33 closed first — no `AICallLog`; cost-per-feature and AI-cost alerting live in 34)                                                                                                                      |
| Scorer + gate     | 31                 | completed — M1 (closed 2026-12-17): no live gate — needed 29 (shipped gate substrate) and 30 (shipped; the moved 29-6 edits the router link only); owns its own ASR guest attempt budget. M1 closed on the seam + fixture scorer; the Q11 record gates M2 only                                  |
| Loops             | 35, 36, 37, 38, 39 | 35 completed — closed 2026-12-18 on 35-1–35-16 (needed 27, 28, 29, 30, 31 — all closed); 36 needs 27, 28, 35; 37 completed — closed 2026-12-19 on 37-1–37-7 (needed 27, 30, 32, 35); 38 needs 27, 28, 29, 30, 31, 35, 36; 39 completed — closed 2026-12-19 on 39-1–39-7 (needed 27, 28, 35, 38) |
| Differentiator    | 40 → 41            | 40 needs 27, 30, 32, 35, 38, 39; 41 needs 27, 30, 35, 36, 39, 40 (41 cannot start before 27 has four dimensions)                                                                                                                                                                                |
| Retained AI       | 42 → 43 → 44       | 42 after 34, 35 (and 27); 43 needs 42, 34, 35, 32; 44 needs 43, 42, 35, 34, 32 (27 stable SRS); 44's M2 agent contract is deferred (A33)                                                                                                                                                        |
| Retained engines  | 45; 46             | 45 after 27, 32; 46 needs 27, 28, 30, 34, 44 (per-learner `syllabusPreference`; 34's `IAIQuota`; 44's Content-Guardian)                                                                                                                                                                         |
| Release           | 47, 48             | 47 needs 27, 32, 33, 35, 37, 38, 40, 41; 48 is the only declared release gate — after 31–47 complete, with 45 and 47 `completed` (32 and 33 included)                                                                                                                                           |

**Critical path:** 27 → 30 → 31 → 35 → 36 → 38 → 39 → 40 → 41 → 47 → 48 (10 edges). Off the chain:
32 → 34 → 42 → 43 → 44 → 46 → 48 (7 edges), 35 → 37 → 47, and 45. Epic 29 closes on its shipped M1 in
parallel.
_(Regenerated 2026-12-16 from the per-epic dependency lines: the 29 → 31 re-slice removes the old
`34 → 31 → Q11 → 29` open chain; the 2026-12-15 rows stood before this. Corrected 2026-12-16 review
fix: 34 → 46 added, false edges 32 → 42 and 39 → 47 removed, critical path 37 → 47. Re-measured
2026-12-16 after the closure audit of epics 31–49: 36 → 38 and 36 → 41 added, 32 → 40/43/44 added,
40 → 32/35 added, 43 → 35, 44 → 35/32, 46 → 44, 49 → 37/39, 35 → 40/43/44 added; 39 → 42 and
33 → 31 removed; the critical path now runs through 36 → 38. **Re-measured 2026-12-17:** the `34 → 31`
edge was removed — 31 owns the ASR guest attempt budget itself (`toneGateAttemptBudget` + its counter)
and 34's `IAIQuota`/quota table no longer carry the ASR row — so every dependency is a lower number and
the numeric order is the build order; critical path recomputed.)_

## Plan-level pre-answers (recurring epic-plan questions this plan already answers)

Recorded 2026-12-16 after the closure audit of epics 31–49. Each item is answered here or in the cited
file; an epic's BR does not stop to ask the owner for it. The per-epic detail lives in each epic's own
`## BR pre-answers (resolved from research/docs)` section, whose `Owner-only decisions:` list holds the
remaining defaults.

1. **Order — serial or parallel?** The number is the build order: every dependency is a lower number
   (closure clause 9), and the per-epic `Dependencies:` line is authoritative (clause 8). Build one epic
   at a time in number order — one branch and one PR per epic (`docs/guides/conventions/git.md`), and an
   epic starts only when its dependencies are closed (`npm run epic:ready -- NN`). Only Epic 48 assembles
   not-yet-closed epics (clause 1).
2. **M1 / M2.** An epic closes on its M1 (its own stories). If an AC needs a later epic, the story moves
   there and the epic splits M1 (closable) / M2 (moved) — clause 6. Whether an M2 becomes its own epic is
   OI-8's mechanical rule, applied at BR with no owner round-trip (`open-items-oi-1-10.md`). A gated
   milestone is never a close condition: Epic 31's M1 closes behind the scoring seam against a fixture
   scorer; Q11 gates M2 only (`epic-31.md` §Gated milestones).
3. **Who owns a seam contract.** One owner per contract, landed as that epic's first story; consumers
   never redeclare it (clauses 3–4). Owner map:

   | Contract                                                                                                                                                                                                  | Owner (first story) | Consumers                          |
   | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------- |
   | lexical/mastery schema: `skillDimension`, widened `WordHskLevel` key, `track`, `FormulaicChunk`, HSK rebase data                                                                                          | 27 (shipped)        | 28, 34, 35–47                      |
   | `GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`), `RequireToneGateGuard`, `TONE_GATE_REQUIRED`, `PhaseGate.toneGatePassed(tAt)`, guest gate token                                         | 29 (shipped M1)     | 31, 35, 38                         |
   | `TRACK_SOURCES`, `LEARNING_TRACKS`, `LearnerTrackService.setTrack`, `PhaseGate.track` + five goal columns                                                                                                 | 30 (shipped)        | 35, 37, 38, 40, 41, 46             |
   | scoring seam (`packages/shared-types`) + `ROUTE_PATTERNS.toneGateAttempts` + `SPEECH_API_LATENCY_EXCEEDED` (`ERROR_MESSAGES`) + the ASR guest attempt budget (`toneGateAttemptBudget`, 3+3 — own counter) | 31                  | 35, 38                             |
   | `ActivityEvent` union + taxonomy names + `ActivityService` single write path                                                                                                                              | 32                  | 34, 37, 40, 41, 43, 44, 45, 47     |
   | `IAIGateway`, `AICallLog`, `IAIQuota`, the quota table (AI generation, conversation, TTS — not the ASR 3+3)                                                                                               | 34                  | 42, 43, 44, 46                     |
   | `isMastered`, `getStudiedSet` (`packages/shared-constants`)                                                                                                                                               | 35                  | 39, 40, 41, 42, 43, 44             |
   | `LoopPreview` contract + `GET /v1/goal-router/preview` + `standard_hsk` provider                                                                                                                          | 35                  | 38 (the `fast_casual` adapter), 40 |
   | handwriting rating route `POST /v1/study/handwriting/rate` + `HANDWRITING_SUPPRESSED`                                                                                                                     | 36                  | 38                                 |
   | `PIVOT_MASTERED_SPOKEN_MIN` in `GATE_THRESHOLDS`                                                                                                                                                          | 40                  | 39, 47                             |
   | `BridgeQueueItem`, `PathTransitionEvent`, `BRIDGE_TIER_LOCKED`                                                                                                                                            | 41                  | 47                                 |
   | `Retriever` interface, `modules/retrieval`, `PhaseScope`                                                                                                                                                  | 42                  | 43, 44                             |
   | `packages/srs-core` (`@mandarin/srs-core`), `UserSrsParams`                                                                                                                                               | 45                  | 27 write path, 47                  |
   | `User.role`, `User.encrypted_pii_profile` (the tree's `User` has neither)                                                                                                                                 | 48                  | launch guards                      |

4. **`mastered` and the pivot constant.** `isMastered` = `audio_spoken` mastered: stability ≥ 21 days
   and ≥ 3 successful productions across ≥ 2 sessions (`epic-35.md`), landed with `getStudiedSet` in
   `packages/shared-constants`; no epic redeclares it. The pivot fires on that predicate at
   `PIVOT_MASTERED_SPOKEN_MIN`, a `GATE_THRESHOLDS` constant clamped to [200, 300] and test-asserted
   (`epic-40.md`), never on a calendar date. `GATE_THRESHOLDS` is backend config
   (`apps/backend/src/config/gate-thresholds.ts`), named as a seam home in closure clause 3; the exact
   value inside the band is chosen at BR and asserted — no owner round-trip.
5. **The AI quota bucket.** One AI-generation bucket, 5 / 3 / 1 / 1 per day (`business-model.md`), owned
   by Epic 34's quota table. Explain counts in the 5/day bucket; no per-epic caps in 42/43/44/46 — they
   consume `IAIQuota`. Planning defaults are OI-2 and OI-5 (`open-items-oi-1-10.md`). **The ASR guest
   attempt budget (3 + 3 tries/day) is Epic 31's own contract** (`toneGateAttemptBudget` + its counter) —
   not part of `IAIQuota` or this bucket (recorded 2026-12-17).
6. **Q11.** Q11 is an owner exit condition — not an epic, not Epic 31's start gate. It gates Epic 31's
   M2 (vendor scorer) on the owner's acceptance of the record. The record is
   `docs/knowledge-base/data/q11-asr-validation.md` (not yet written); its six required items are OI-7.
7. **#10 data density.** No dense-data spec file exists (`data-density-spec.md` retired 2026-10-31).
   The contract is the #10 row and the deferred-items bullet of
   `docs/guides/design/uiux-fundamentals.md` §1: `tabular-nums`, status via `--success/error/warning/info`
   only, row-height tokens. The first dense surface is Epic 40's readiness diagnostic (`reports`), before
   Epic 46's timed mock. Do not write a new spec file.
8. **What the BR pack is.** From epic 31 on, one pack under `docs/epics/epic-NN/`: `README.md` from
   `docs/templates/epic-readme-template.md` plus one `story-N-M.md` per story from
   `docs/templates/story-template.md` (`docs/epics/README.md`). The design note is a README section
   (`## Design note (UI epics only)`), not a separate file. The `docs/business-requirements/` +
   `docs/issue-implementation/` pair is the record for epics 27–30 only.
9. **A deferral's receiver.** A deferral is closed by one of: an epic number; a named satellite repo; a
   `post-v1` id (EXP-0x); or the explicit line `not v1` (a scope line, not a deferral — no receiving epic
   required).

Still owner-only: the shortlist below, each epic's `Owner-only decisions:` defaults, any scope addition
to v1 (the Three-Job Core line) and any change to a LOCKED business-model rule (BM-1's change gate).

## What Still Genuinely Needs the Owner at BR Time (near-empty shortlist)

1. **epic-33 approval (Q1)** — confirm-only: the observability epic's existence is already assumed by the
   DAG, OI-8/OI-10 and the critical path; one tick confirms it.
2. **OB-series ratification (OB1–OB6)** — confirm-only: baked into OI-4/OI-5/OI-6/OI-10 already; a single
   "confirm OB1–OB6" closes the series.
3. **Q11 pass record review** — not a now-decision and not an epic-31 start gate; the parallel run produces the record, and epic-31's **M2** (vendor scorer) gates on the owner's acceptance of it (OI-7). M1 builds behind the seam against a fixture scorer.
4. **Per-epic owner-only defaults** — each epic's `## BR pre-answers` section ends with an
   `Owner-only decisions:` list (a recommended default per item: e.g. 46's summary sits in the
   AI-generation bucket, 42's Explain host is the lesson/reading detail surface, 32's event TTL is 24
   months). Answer them at that epic's BR; none blocks the plan.

Everything else in OI-1…OI-10 is now decided. The plan can be promoted with the Docs Writer folding this record into "Resolved Open Items" — no further back-and-forth beyond the shortlist above.

**Residual note (non-blocking):** the "studied-item" definition (Q3/G3) does not appear in the 10-item list; it is owned by the mastery seam (`isMastered`/`getStudiedSet`, Epic 35 after the 2026-12-16 move; originally recorded in Epic 39) — see [epic-35.md](epics/epic-35.md). _(Corrected 2026-12-16: the earlier "before epic-30's BR locks" wording is stale — Epic 30 closed 2026-12-15.)_
