---
purpose: "Speaking guardrail — weekly minutes, 15-minute prompts, external tutor links and the two-week nudge that prevents Mute Chinese. Carries MVP-08. Net-new UI."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 37 — Speaking Guardrail _(Sprint 3-5, Core Loop)_

**Goal:** stop the Standard track producing HSK passers who cannot speak. Track a weekly spoken-output
target, offer the cheapest way to hit it, and surface the gap before the exam rather than after it.

**Carries:** MVP-08. **Net-new:** no speaking-time surface exists today.

**Boundary — IN:**

- **Weekly target and timer:** cumulative minutes against 2 h/week, composed of in-app 15-minute prompts
  and self-logged external sessions.
- **15-minute structured prompts** — unscripted, timed, with a topic and a self-assessed completion; the
  prompt is the task and the timer is the only control.
- **External tutor links** (iTalki, Preply) surfaced inside the guardrail, with the session logged
  manually afterwards. No embedded video, no calendar integration.
- **Two-week nudge:** if SRS and reading progress while spoken output stays at zero for two consecutive
  weeks, the rail surfaces the guardrail before the next level tier opens — a prompt, not a wall (L2).
- **Guest parity:** guests get the timer and prompts; only the log is session-local.

**Boundary — NON-GOALS (OUT):** automated conversation scoring (36 owns scoring; this epic does not
grade speech); peer matching or tutor marketplace (post-v1, pack Deferred); voice rooms; streak
mechanics.

**Rough AC (5):**

1. Minutes accumulate across in-app prompts and manual external logs, and the weekly total is correct
   across a week boundary (unit test with time travel).
2. Zero spoken output for two weeks raises the rail once, not repeatedly, and does not block any route.
3. A guest's log is session-local — no server row is written for a guest session.
4. The tutor links are plain outbound links labelled as external; no tracking parameter is required for
   them to work.
5. The target is configurable per learner (`weeklyStudyHours` from 30), and the default is 2 h.

**UI scope:** `UI: settings-and-reports hybrid — the weekly gauge is a dashboard signal, the timer is a
detail surface. Resolves at BR against spine.` Needs `AudioTransport` for the timer's audio cue.

**Dependencies:** needs 27, 30 (`weeklyStudyHours`) and 35 (the loop that surfaces the rail). Independent of 31 — this epic tracks minutes, it does not grade audio.

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the week-boundary test
and the guest-session evidence.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
