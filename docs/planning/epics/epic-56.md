---
purpose: "Epic 56 plan: speaking hub with timed prompts, a speaking log, a weekly target and audio drills"
status: draft
last-verified: 2026-12-31
type: planning
epic-status: planned
dependencies: [50]
---

# Epic 56 — Speaking

**Goal:** a learner practises speaking against a weekly target, and listening and speaking count in Progress.

**Boundary — IN:** the Speak tab; timed prompts with record, replay and compare; logging minutes; the weekly target; tutor links; audio drills.

**Boundary — NON-GOALS (OUT):** a score that blocks the learner (the frame says a score is a guess and never blocks); embedded video or calendar.

**Rough AC:**

1. The Speak tab shows minutes this week against the target, for signed-in learners and guests.
2. A prompt can be listened to, recorded and compared, and still works with the microphone blocked.
3. Minutes can be logged and changed before saving.
4. Progress counts Hear and Say from per-word records.
5. Today shows the "Speaking this week" minutes.

**UI scope:** 7 screens: `speak` `speak-guest` `speak-prompt` `speak-nomic` `speak-later` `speak-log` `speak-saved`. Frames are in [the wireframes](../../design/ui-redesign/wireframes.html); print one with
`npm run frame -- <id>`.

**Dependencies:** 50 (Shell). Builds on the speaking guardrail of [epic 37](epic-37.md).

**Carried in:**

- From 50: the Speak error state has no title; decide whether the `/speak` desktop rail stays icon-only.
- From 51: the "Speaking this week" card on `today-everyday`; the value has no source yet.
- From 53: record listening and speaking per word, so Progress can count "Hear" and "Say".

**Open questions for the plan:**

- What epic 37 already built, and what of it is reused.
- What an audio drill is and which frame shows it: none of the 7 screens names one.
- What counts as heard and as said, given that judging speech needs a person.
- Whether recordings leave the device.

**Close criteria:** the [closure contract](../README.md#closure-contract-epics-2749); `EPIC=56` in the screen check with
no Must or Should open; the wireframe audit before the PR merges.

---

Back to the roadmap: [Epics 50–58](../epics-50-58.md)
