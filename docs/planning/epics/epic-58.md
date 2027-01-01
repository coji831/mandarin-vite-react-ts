---
purpose: "Epic 58 plan: account export and deletion, security scan, alerts, load test and launch sign-off"
status: draft
last-verified: 2027-01-01
type: planning
epic-status: planned
dependencies: [57]
---

# Epic 58 — Launch readiness

**Goal:** the product can be launched: a learner can take or delete their data, and the owner can see problems and sign off.

**Boundary — IN:** account data export; account deletion with a confirm; a security scan; alerts; a load check; the launch sign-off.

**Boundary — NON-GOALS (OUT):** new learning features.

**Rough AC:**

1. A learner can export their data.
2. A learner can delete their account after a confirm, and their data is gone.
3. A security scan has run and each finding is fixed or accepted by the owner.
4. Alerts reach the owner when the service fails.
5. A load check has a stated target and result, and the owner has signed off.

**UI scope:** 1 screen: `delete`. The export and delete buttons are drawn on `settings` (57). Frames are in [the wireframes](../../design/ui-redesign/wireframes.html); print one with
`npm run frame -- <id>`.

**Dependencies:** 57 (and through it, all of 50 to 56).

**Carried in:**

- Spacing and contrast left over from earlier epics (the roadmap: "58 takes only what is left").
- From 56: the account export includes the learner's `SpeakingWordRecord` rows (words heard and said).

**Open questions for the plan:**

- The export format and what it holds.
- What must be kept after deletion, if anything.
- Which alerts already exist from [epic 33](epic-33.md), and what load is expected.
- What the launch sign-off checks.

**Close criteria:** the [closure contract](../README.md#closure-contract-epics-2749); `EPIC=58` in the screen check with
no Must or Should open; the wireframe audit before the PR merges.

---

Back to the roadmap: [Epics 50–58](../epics-50-58.md)
