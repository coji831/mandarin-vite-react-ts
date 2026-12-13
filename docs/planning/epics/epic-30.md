---
purpose: "Goal-based router — three questions that set the track, with both loops previewable before committing. Carries MVP-03."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 30 — Goal-Based Router _(Sprint 1-2, Foundation)_

**Goal:** choose a track honestly. Three questions — objective, timeline, handwriting tolerance — set
`track` and a weekly study-hour target, and the learner may preview both loops before committing,
because the pack's own evidence base cannot say which track a given learner needs on day one.

**Carries:** MVP-03.

**Boundary — IN:**

- **Wizard, three steps:** primary objective (certification/academic vs travel/family/everyday); target
  horizon; handwriting tolerance. Plus an explicit **"not sure — start Standard HSK, changeable later"**
  option, per the pack's UI-FIX-01.
- **Syllabus preference** (HSK 2.0 / 3.0) surfaced only when certification is chosen, defaulting to 3.0.
- **Preview both loops** — a short, honest sample of each pacing before the commitment, because the
  shapes are inferences and the learner is the cheapest test of them.
- **Writes** `track` and `weeklyStudyHours`; the switch history starts here.
- **Changeable later**: the router is the first switch, not a permanent verdict. Re-running it is the
  same operation as 41's track change minus the bridge work.

**Boundary — NON-GOALS (OUT):** diagnostic placement tests for returning learners (post-v1, pack
Mid-Size); adaptive profiling; any recommendation engine (there is none in v1 — see 40).

**Rough AC (4):**

1. Each path through the three questions produces exactly one of the two tracks, deterministically
   (table test over the decision matrix).
2. "Not sure" routes to Standard HSK, is labelled as changeable, and writes that intent to the record.
3. Preview mode renders a real sample of both loops and returns without writing `track`.
4. The chosen track survives a session boundary, and the choice appears in the switch history.

**UI scope:** `UI: wizard archetype (step indicator, three choices, preview) — resolves at BR against
spine.` Needs spine's `Stepper`; the choices are `RadioGroup` and `Box`.

**Dependencies:** needs 27 (`track`), 28 (preview content) and 29 (the router runs after the gate). **Blocks:** 35, 37, 38 read `track`; 40 and 41 branch on it.

**Close criteria:** story docs + impls; Storybook-first wizard; Tier 1 + Tier 2; verification artifact with
the full decision matrix and the preview-does-not-commit test.

## Incoming from Epic 27 (recorded 2026-12-13)

- The learner record now carries `PhaseGate.track` (nullable) and an append-only `LearnerTrackHistory`.
  `LearnerTrackService.setTrack` is the only writer and is registered in `ProgressionModule`; this epic writes
  the first value through it. `null` means "not chosen" — never default it.
- If a settings surface for `HSK_SYLLABUS` is wanted, it belongs here; the flag currently resolves from the
  environment at backend module load.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
