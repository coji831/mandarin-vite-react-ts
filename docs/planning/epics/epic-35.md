---
purpose: "Standard HSK loop — weighted queue composition over the existing review and quiz lanes, with the 80/20 recognition-vs-writing split. Carries MVP-05 and MVP-06."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 35 — Standard HSK Loop _(Sprint 3-5, Core Loop)_

**Goal:** the Standard track's daily study is the existing review and quiz lanes, composed differently.
This epic makes `track = standard_hsk` select the balanced four-skill mix, splits recognition from writing
80/20, and adds no new page.

**Carries:** MVP-05, MVP-06. **Implements BM-4** for the Standard track: the balanced four-skill shape.

**Boundary — IN:**

- **Composition rule, not a new screen.** Weighting is enforced by what the queue composer admits:
  40-50% listening and speaking, 40-45% reading and recognition, 10-15% writing. The pack's S-04 "Home &
  Daily Queue" is deliberately not built; the dashboard rail is the surface.
- **Recognition queue** covers 100% of HSK 1-2 words through `digital_recognition`; **writing queue** is
  filtered strictly by `is_hsk_handwriting_subset`, never a non-subset character.
- **Grammar in sequence:** 70 → 148 HSK 1-2 structures, weighted alongside reading once the learner is
  past the foundation block; Pinyin removed from default textbook dialogues at that point.
- **Speaking surfaces into the loop** — formulaic chunk frames appear alongside new vocabulary, and the
  weekly speaking target from 37 is visible from here rather than discovered later.
- **Review wiring repair** (carried from the retired Epic 28-M1): quiz-failure → review through
  `failedItemType`/`failedItemId` on the answer row and a `quiz_failure` rating source, plus item-type
  unification across the four names currently in use (`char`, `char-radical`, `character`,
  `character-radical`). Two of four review queues are empty today because of that fracture, so this is a
  defect repair, not a refinement.
- **Interleaved mixed-type sessions** for confusable-similar categories only — the interleaving
  meta-analysis cautions against it for words generally.
- **Q8 comprehension** (carried from the retired Epic 28-M2): at least one typed answer, and the P3→4
  gate made reachable — L8 keeps P1 90/10 as the readiness signal, and Q8 is what makes the gate's far
  side reachable at all.
- **Anti-passive-grind guard:** the composer refuses a queue that is 100% recognition when speaking and
  reading blocks are available, so an all-flashcard day is not reachable by accident.

**Boundary — NON-GOALS (OUT):** the writing canvas (36); the speaking timer and prompts (37); mock exams
(37); FSRS-weighted ordering (34); any change to the 9 existing quiz formats.

**Rough AC (8):**

1. For `standard_hsk`, the composed queue's blocks fall inside the three bands across a simulated week
   (property test over generated learner states).
2. No non-subset character can enter the writing queue — a seeded non-subset character is rejected.
3. Recognition coverage: every HSK 1-2 word is reachable through `digital_recognition`.
4. Grammar patterns appear in level order, and a learner cannot be given a 148-level pattern before a
   70-level one.
5. A queue request that would yield 100% recognition is re-balanced rather than served.
6. `track = fast_casual` produces none of these blocks — the composer is closed over the two tracks.
7. A failed quiz answer creates a review item carrying `failedItemType` and `failedItemId`, and all four
   review item types yield non-empty sessions (integration test) — the two empty queues are gone.
8. Q8 renders with at least one typed answer, and a learner can pass P3 comprehension and reach P4.

**UI scope:** `UI: dashboard daily-plan strip (existing overview archetype) + the two existing session
routes. No new page archetype.`

**Dependencies:** needs 27 (dimensions, `track`), 28 (dataset) and 29 (the gate that opens the queue). **Blocks:** 36, 39, 47.

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the band property test
and the non-subset rejection evidence.

## Incoming from Epic 27 (recorded 2026-12-13)

- Compose from `SKILL_DIMENSIONS` (`audio_spoken`, `digital_recognition`, `handwriting`, `grammar_usage`),
  `PhaseGate.track`, `Word.casualSpokenRank` and `Character.isHskHandwritingSubset` / `Word.isFoundationalAnchor`.
- `CharacterProgress` now has exactly one writer (the recognition dimension), so the P3→4 gate can finally pass;
  its thresholds are unchanged and its calibration is this epic's (A28).
- `word` is deliberately absent from `getReviewItems`' SRS prefetch because its map key ignores the dimension;
  adding it needs a dimension-aware key.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
