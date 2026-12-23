# 48-12 VER-01 learner rehearsal (agent)

Agent rehearsal. Not a human beta-learner sign-off.

- Agent: Claude learner-rehearsal agent (UAT walk as a learner)
- Model: Haiku 5.5 (claude-haiku-5-5)
- Date: 2026-12-23
- Branch: epic-48-release-readiness (test branch target only)
- Target: local dev server, backend http://localhost:3001 and frontend http://localhost:5173, started through `npm run db:test:run` from apps/backend. The wrapper guard printed its pass line. No host or credential was printed.
- Login: seeded fixture account `demo@example.com` on localhost. No other account created.
- Writes on the test branch: the goal-router choice was confirmed ("Start Standard HSK"); one review answer was submitted and rated; one bridge confirm was attempted and refused by the server (the page reports nothing changed). No db:seed, no code or schema change.
- Audio: not played. Only presence of the audio control was recorded.
- Timings are rough, read from the walk, not a stopwatch.

## Steps

| Step                                                                  | Route                                             | Reachable         | ~sec            | Confusion or error text                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------- | ------------------------------------------------- | ----------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Goal router, 4 steps (goal, timeline, handwriting, preview and start) | /learn/goal-router                                | yes               | ~60             | First load shows an "Allow error reports" banner; declined. Login mid-walk redirected back to the router. Step 4 says "nothing is saved until you confirm"; the confirm saved "Standard HSK, 5 hours/week".                                                              |
| Review session                                                        | /practices/review?type=pinyin-syllable&filter=due | yes               | ~40             | Step 2 shows "Checking sources..." briefly. Rating buttons read "Again / Good / Easy" with "Reset 1d", "×2", "×3" that a learner cannot interpret. First item is the rare glyph 㕥 with no context. Feedback "Incorrect" with answer shown. Advanced to 2 of 20.         |
| Reader passage                                                        | /learn/readers/p_00001                            | yes               | ~20             | Text read as "Passage unavailable" while the passage request was still in flight; the passage then loaded (GET passage 200). Audio control present ("Play audio", "Stop audio", speed 0.75x/1x/1.25x); not played. Word popover opened on 我 with Save and View Details. |
| Writing practice                                                      | /learn/writing-practice?char=好                   | yes, steps 1-3    | ~45             | Step 1 "Watch the strokes", step 2 "Trace the character" (stroke 0 of 6), step 3 "Compare with the reference". Step 4 "Grade my trace" present, not exercised.                                                                                                           |
| Pivot status (readiness)                                              | /learn/foundations/reference                      | yes               | ~15             | "No reveal or IME data yet. Readiness appears once Pinyin reveals or IME drill answers are recorded." Empty state, not an error.                                                                                                                                         |
| Reader status                                                         | /learn/readers/p_00001                            | yes               | (in reader row) | Reader status covered by the reader passage row. The reader-route pivot preview panel did not appear in this walk.                                                                                                                                                       |
| Progress                                                              | /progress                                         | yes               | ~10             | "Nothing to show yet. Finish a review or a foundation section and your numbers appear here." Expected: one answer was submitted, not a finished section.                                                                                                                 |
| Bridge, steps 1-3                                                     | /learn/bridge/transition                          | yes               | ~60             | Step 1 "Review carryover" (spoken 0, recognition 0). Step 2 residual by tier (Tier 1 599, Tier 2 100 locked until Tier 1, Tier 3 153, Tier 4 1244); "Daily Bridge Cap: 10". Step 3 "Confirm daily cap", button "Confirm switch".                                         |
| Bridge confirm (path switch)                                          | POST /api/v1/bridge/confirm                       | NO, not completed | ~15             | "Your switch is not confirmed yet. We could not reach the server to confirm your switch. Nothing has changed yet." The server returned 409 with code BRIDGE_NOT_FAST_CASUAL.                                                                                             |

## Findings

- **P0 (blocked or data loss):** none observed.
- **P1 (needs a workaround), open:**
  1. Bridge confirm is refused with 409 `BRIDGE_NOT_FAST_CASUAL`. The path switch is Fast Casual to Standard HSK, and this learner's path was Standard HSK (chosen by "Not sure" in the goal router). The page says "could not reach the server", which describes a server refusal wrongly. Workaround not verified: re-run the goal router on the Fast Casual loop, then bridge. The learner cannot complete the path switch on the Standard HSK path. This is the single step that was not reached.
- **P2 (cosmetic or copy):**
  1. Review rating labels "Reset 1d", "×2", "×3" are unexplained.
  2. The first review item is the rare glyph 㕥 with no context.
  3. Reader passage shows "Passage unavailable" for a moment before the passage loads.
  4. Bridge "Daily Bridge Cap" line renders the colon on its own line in page text. Not verified visually.
- **Not an app finding:** the first two launch attempts failed because of the way I invoked Vite (the binary is hoisted to the repo root, and the root must be a positional argument, not `--root`). Corrected and both servers responded. Recorded for transparency only.

## Verdict

**FAIL** against the pass rule (0 P0, 0 open P1, every step reached).

- 0 P0: met.
- 1 open P1 (bridge confirm 409): not met.
- Every step reached: not met. The bridge confirm step was not completed.

Not reached: the bridge path switch confirm, for the reason above.

Stop: both dev servers were stopped at the end of this walk.

Agent rehearsal. Not a human beta-learner sign-off.
