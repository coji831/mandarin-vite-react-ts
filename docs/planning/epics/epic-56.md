---
purpose: "Epic 56 plan: speaking hub with short phrase prompts, a speaking log and a weekly target"
status: draft
last-verified: 2027-01-01
type: planning
epic-status: completed
dependencies: [50]
---

# Epic 56 — Speaking

**Goal:** a learner practises speaking against a weekly target, and listening and speaking count in Progress.

**Boundary — IN:** the Speak tab; short phrase prompts with record, replay and compare; logging minutes; the weekly target (60 minutes); tutor links.

**Boundary — NON-GOALS (OUT):** a score that blocks the learner (the frame says a score is a guess and never blocks); embedded video or calendar; a prompt timer; audio drills; uploading a recording; removing the old shadowing code (57).

**Rough AC:**

1. The Speak tab shows minutes this week against the target, for signed-in learners and guests.
2. A prompt can be listened to, recorded and compared, and still works with the microphone blocked.
3. Minutes can be logged and changed before saving.
4. Progress counts Hear and Say from per-word records.
5. Today shows the "Speaking this week" minutes.

**UI scope:** 7 screens: `speak` `speak-guest` `speak-prompt` `speak-nomic` `speak-later` `speak-log` `speak-saved`. Frames are in [the wireframes](../../design/ui-redesign/wireframes.html); print one with
`npm run frame -- <id>`.

**Dependencies:** 50 (Shell). Builds on the speaking guardrail of [epic 37](epic-37.md).

**Carried in, all settled in this epic:**

- From 50: the Speak error state gets a title, and `/speak` becomes an `overview` page with the expanded desktop rail.
- From 51: the "Speaking this week" card on `today-everyday` reads the speaking status.
- From 53: listening and speaking are recorded per word, so Progress counts "Hear" and "Say".

**Answered questions (owner and plan, 2027-01-01; detail in the [plan pack](../../epics/epic-56/README.md)):**

- Reused from epic 37: the status, log and target routes, the guest and pending-log stores, and the pitch capture hook.
- Audio drills: none in this epic.
- Heard is a play of Model; said is a press of Done.
- Recordings stay on the device: no upload, no score.

**Close criteria:** the [closure contract](../README.md#closure-contract-epics-2749); `EPIC=56` in the screen check with
no Must or Should open; the wireframe audit before the PR merges.

---

Back to the roadmap: [Epics 50–58](../epics-50-58.md)
