---
purpose: "Rolling lag and the digital-reading pivot — the readiness diagnostic and the data-threshold switch to clean hànzi plus Pinyin typing. Carries MVP-11, MVP-12 and supersedes epic 40."
status: ratified
last-verified: 2026-12-12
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
- **The pivot trigger is data:** `audio_spoken` mastered ≥ 200-300 (threshold a BR-time value in
  `GATE_THRESHOLDS`). **No calendar date may enter the scheduler** — "Month 4" is authoring language.
- **At the threshold:** the reader's default mode becomes `clean_hanzi`, tap-to-reveal stays per token,
  and the Fast Casual composition re-weights to roughly 65-70 listening and speaking / 30-35 digital
  reading / 0 writing.
- **Pinyin-IME drills:** choose the right character from Pinyin candidates — the skill WeChat and search
  actually need. No handwriting, ever, on this track.
- **Reveal-tap rate** is logged as the leading churn indicator (feeds 47).

**Boundary — NON-GOALS (OUT):** a calendar-based pivot; diagnostic placement tests; adaptive difficulty;
anything that removes tap-to-reveal.

**Rough AC (5):**

1. The pivot fires at the configured mastered-word threshold in both directions of the boundary (just
   below, just at), and never on elapsed time — asserted with a learner whose state is unchanged across
   120 simulated days.
2. After the pivot, the reader's default is clean hànzi and tap-to-reveal still works per token.
3. Composition shifts into the 65-70 / 30-35 / 0 bands and writing stays at zero.
4. IME drills present a Pinyin prompt and accept only the correct candidate; a wrong candidate is
   recorded against `digital_recognition`.
5. The readiness indicator explains itself in one sentence naming the measured signals, and never blocks
   the pivot.

**UI scope:** `UI: reports archetype for the readiness diagnostic; the pivot is a state change in the
existing reader, not a new page.`

**Dependencies:** needs 27 (the mastery query), 38 (the Fast Casual composition) and 39 (the reader modes). **Blocks:** 41's carryover accuracy assumes the pivot has happened.

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the threshold boundary
test and the calendar-independence test.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
