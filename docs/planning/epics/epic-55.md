---
purpose: "Epic 55 plan: HSK goal and level page, writing from memory, mock exam, quick test and grammar by level"
status: draft
last-verified: 2026-12-31
type: planning
epic-status: completed-with-gaps
dependencies: [50, 51]
---

# Epic 55 — HSK and writing

**Goal:** a learner preparing for HSK sees where they stand at their level, practises writing from memory, and can take a mock exam or a quick test.

**Boundary — IN:** the HSK tab and the HSK goal; writing practice and its result; the mock exam with its leave confirm and results; the quick placement test; grammar by level.

**Boundary — NON-GOALS (OUT):** speaking (56); library pages and report screens (57). A mock exam locks and unlocks nothing (BM-5: no locks between study paths).

**Rough AC:**

1. The HSK page shows the level, words read and characters written, for a signed-in learner, a guest and a new learner.
2. Writing practice picks from the official list of the level, checks strokes, and counts the same list as Progress.
3. A mock exam can be left only after a confirm, and its results by part offer to study the misses.
4. The quick test marks known words and the learner can undo that in Progress.
5. Grammar patterns are listed by level.

**UI scope:** 14 screens: `hsk` `hsk-new` `hsk-resume` `hsk-guest` `hsk-grammar` `write` `write-result` `test-intro` `test-question` `test-leave` `test-results` `quick-intro` `quick-question` `quick-result`. Frames are in [the wireframes](../../design/ui-redesign/wireframes.html); print one with
`npm run frame -- <id>`.

**Dependencies:** 50 (Shell), 51 (Today and daily session).

**Carried in:**

- From 50: the "Back to quizzes" button in four quiz empty states does nothing.
- From 51: the daily session takes new step kinds; `today-hsk` shortcuts point at old pages; Close on `session-new` goes to everyday Today, not `hsk-resume`; `session-write` writes only a subset of characters and Check waits for stroke data.
- From 53: "See results" on a past exam; level 1 is fixed until the HSK goal exists; "Write" counts the same writing list as Progress.
- From 54: the HSK goal may set the default reading level (a device setting today).

**Open questions for the plan:**

- What the HSK goal is, where it is stored, and who can set it (guest included).
- The pass mark: `test-results` draws "60% (to confirm)".
- Where mock exam and quick test questions come from, and whether each level has enough.
- Whether stroke data covers the level 1 writing list.
- Where "Report" on `write` goes before 57 builds the report screens.
- Whether this splits in two epics.

**Close criteria:** the [closure contract](../README.md#closure-contract-epics-2749); `EPIC=55` in the screen check with
no Must or Should open; the wireframe audit before the PR merges.

---

Back to the roadmap: [Epics 50–58](../epics-50-58.md)
