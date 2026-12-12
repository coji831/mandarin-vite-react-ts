---
purpose: "Path-switch bridge — carryover summary and the four-tier gap queue, unidirectional in v1. Carries MVP-13."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 41 — Path-Switch Bridge _(Sprint 6-7, Differentiator)_

**Goal:** a Fast Casual learner becomes a Standard HSK learner without losing a word they already speak.
Credit is transferred from four-dimensional state, not re-earned, and the missing work is sequenced so it
is a queue rather than a wall.

**Carries:** MVP-13. **Unidirectional in v1** (Fast Casual → Standard HSK); the reverse is the post-v1 reverse bridge (EXP-02).

**Boundary — IN:**

- **Carryover summary** — an explicit count of what transferred, shown before the new dashboard loads:
  spoken words credited as audio-and-meaning mastered, recognition credit from the pivot, and the exact
  residual by tier.
- **Four-tier gap queue, in the technical spec's order:** recognition of HSK 1-2 characters the learner
  cannot read → the HSK 1-2 handwriting subset → grammar on already-known words → unseen HSK vocabulary.
  This is the order the recognition-before-handwriting lock assumes.
- **Recognition-before-handwriting lock:** a subset character's writing item stays locked until its
  recognition reaches a passing state, so a 300-word speaker is never handed 300 writing cards.
- **Daily bridge cap:** new bridge items are metered into daily sessions alongside existing spoken
  reviews rather than dumped.
- **Partial mastery preserves intervals:** in-progress SRS timestamps carry across the switch rather than
  resetting to day one.
- **Spoken retention maintenance:** carried-over words stay in low-frequency review so oral speed does
  not decay while literacy catches up.
- **Degradation path:** if a learner's state cannot be reconciled, the bridge falls back to explicit
  manual level placement — the pack's PoC-3 fallback — rather than pretending.

**Boundary — NON-GOALS (OUT):** bidirectional switching; phrase-level or chunk-level matching; an exam
readiness score; analytics dashboards.

**Rough AC (6):**

1. A simulated Month-4 profile with 300 mastered spoken words switches with **zero duplicate** lexical
   rows and **100%** of `audio_spoken` retained.
2. The carryover summary's counts equal the state they were computed from (property test against a
   generated learner).
3. No writing item appears before its character's recognition passes — asserted on a queue built from a
   zero-recognition profile.
4. The daily cap holds across a simulated week; the queue never exceeds the cap on day one.
5. Existing SRS intervals survive the switch unchanged (timestamp equality test).
6. The unreconcilable path lands on manual placement and says so in the UI, rather than failing silently.

**UI scope:** `UI: reports archetype for the carryover summary; list archetype for the gap queue.` Needs
spine's `Stepper` for the transition flow; the queue rows reuse the existing list surface.

**Dependencies:** needs 27 (four dimensions — the hard gate), 35, 36 (the writing tier), 39 and 40.

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the zero-duplicate
evidence, the lock evidence and the degradation-path test.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
