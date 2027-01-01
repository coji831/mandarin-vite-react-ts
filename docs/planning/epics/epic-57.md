---
purpose: "Epic 57 plan: library, settings, assistant and feedback move to the new design and replaced screens are removed"
status: draft
last-verified: 2027-01-02
type: planning
epic-status: planned
dependencies: [50, 51, 52, 53, 54, 55, 56]
---

# Epic 57 — Library, settings, tidy

**Goal:** every kept screen sits in the new design, and nothing replaced is left behind.

**Boundary — IN:** the library lists and item sheets, the foundations course, the assistant, settings, feedback and problem reports, and removal of replaced screens.

**Boundary — NON-GOALS (OUT):** account export and deletion behind the Settings buttons (58).

**Rough AC:**

1. Words, character parts, grammar and idioms can be listed, searched and opened.
2. Settings works for a signed-in learner and a guest, and says when it saved.
3. Feedback can be sent from an item, the menu and Settings.
4. The assistant shows the daily limit before it blocks.
5. Replaced screens and their routes are removed, and old links still redirect.

**UI scope:** 20 screens: `library` `library-words` `item-words` `library-radicals` `item-radicals` `library-grammar` `item-grammar` `library-idioms` `item-idioms` `foundations` `assistant` `assistant-limit` `settings` `settings-saved` `settings-guest` `settings-guest-saved` `feedback` `feedback-app` `problem` `feedback-sent`. Frames are in [the wireframes](../../design/ui-redesign/wireframes.html); print one with
`npm run frame -- <id>`.

**Dependencies:** 50 to 56.

**Carried in:**

- From 50: add the Feedback menu entry; give Settings, Profile and the library pages their Back control; remove the unused `TopNav`.
- From 51 and 53: the due-word review that "See everything waiting" opens moves with the review screens; "Report" on an answer.
- From 54: "Report" on the word sheet; remove the lexical hub sheet and its invalid `animation` (`HubSheet.css:15`).
- From 56: delete the epic 31 shadowing code (`apps/frontend/src/features/speaking` and `POST /v1/speaking/attempts`), keeping any scoring service the tone gate still uses.
- From 56: remove the unused `DashboardSections`, and the `guardrail_nudges_enabled` flag key, which gates nothing.
- From 56: if the session is already dead when Done is pressed on a speaking prompt, the app signs the learner out, so the
  minutes are saved on the device as a guest's and never sent after sign-in (`features/speaking-guardrail`,
  `hooks/useLogSpeaking.ts`). Decide how to keep them.
- From 56: an open log sheet still says a queued entry will be sent later after it has been sent.

**Open questions for the plan:**

- Where feedback and reports are stored and who reads them.
- What happens to the Profile page: no frame draws it.
- Which screens are removed; list them with the callers of each.
- From 56: keep or move the weekly speaking-target control on Settings (56 keeps it, minimum 60).

**Close criteria:** the [closure contract](../README.md#closure-contract-epics-2749); `EPIC=57` in the screen check with
no Must or Should open; the wireframe audit before the PR merges.

---

Back to the roadmap: [Epics 50–58](../epics-50-58.md)
