# VER-01 learner rehearsal 2 (story 48-12)

**Agent rehearsal. Not a human beta-learner sign-off.**

- Agent: Claude general-purpose subagent (browser driver, Playwright MCP)
- Model: claude-haiku-5-5
- Date: 2026-12-23
- Branch: epic-48-release-readiness, HEAD 28068fd9 (frontend fixes committed)
- Target: local dev servers (backend :3001, frontend :5173), both started through `npm run db:test:run -- <entry>` from apps/backend
- Account: seeded fixture demo@example.com (password taken from the seed source; not recorded here)

## Sequence and result

| Step                                                                                                               | Result                 | Notes                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Reseed test branch (`npm run db:test:run -- prisma/seed.ts`)                                                    | PASS (exit 0)          | The wrapper printed no explicit guard pass line. It printed no refusal line and exited 0. The seed log has "Skipping test users (production)" at step 26, because the wrapper sets `NODE_ENV=production`. See finding F1. |
| B. Start backend and frontend through the wrapper                                                                  | PASS                   | Backend `/api/v1/health` 200. Frontend 200, proxied health 200. The frontend first failed on a wrong argument form (`--root`), then started with the positional root.                                                     |
| C1. Login as demo@example.com (localhost)                                                                          | PASS                   | Login 200 (`auth/me` 200). The account pre-existed (see F1).                                                                                                                                                              |
| C2. Goal router: Step 1 "Travel, family, or everyday speaking"; steps 2 and 3 defaults; step 4 "Start Fast Casual" | PASS                   | `POST /api/v1/goal-router/decisions` 200. Page then shows "Fast Casual". Seconds per step not timed precisely; each step was reached within a few seconds.                                                                |
| C3. Audio-first cue on /practices/review                                                                           | PASS (partial)         | Review reached (Pinyin category, Start Review). Shows a 5 s countdown, a "Replay audio" control and a "Play audio" control. No explicit "listen first" text line was found. Audio not played.                             |
| C4. One review answer                                                                                              | PASS                   | Typed "wu" on 㕥 (answer scored Incorrect, "shen" shown). Rated "Good". `GET /api/v1/review/items` 200.                                                                                                                   |
| C5. Reader passage (我的学校, p_00001)                                                                             | PASS                   | Passage loaded. Audio controls present ("Play audio", "Play sentence 1–4"), not played.                                                                                                                                   |
| C6. Writing practice steps 1–3 (不)                                                                                | PASS                   | Step 1 "Watch the strokes", step 2 "Trace the character", step 3 "Compare with the reference".                                                                                                                            |
| C7. Writing practice step 4                                                                                        | PRESENT, NOT EXERCISED | Step 4 is reached only through "Grade my trace". Left unclicked per instruction.                                                                                                                                          |
| C8. Reader status                                                                                                  | PASS                   | Readers list 200 for `review/items` path and readers list rendered.                                                                                                                                                       |
| C9. Pivot status                                                                                                   | PASS (state observed)  | `GET /api/v1/progression/pivot-status` 200: `pivoted: false`, `eligible: false`, `masteredSpoken: 0`, threshold 300. No pivot section renders on /learn/foundations.                                                      |
| C10. Bridge transition steps 1–3                                                                                   | PASS                   | Step 1 "Review carryover" (0 spoken, 0 recognition carried). Step 2 "Review residual by tier" (599 / 100 / 153 / 1244). Step 3 "Confirm daily cap" (cap 10).                                                              |
| C11. Confirm switch, clicked ONCE                                                                                  | PASS                   | `POST /api/v1/bridge/confirm` 200. Result page shows "You are on the Standard HSK track" and "1943 bridge items queued. Daily cap: 10."                                                                                   |
| D. Standard path negative check (/learn/bridge/transition after switch)                                            | PASS                   | Gate "This switch is not available on your path" with no buttons. Only `GET /api/v1/bridge/carryover` and `GET /api/v1/bridge/queue` (200) after navigation. No `POST /api/v1/bridge/confirm`.                            |
| E. This record                                                                                                     | DONE                   |                                                                                                                                                                                                                           |
| F. Stop servers                                                                                                    | SEE FOOTER             |                                                                                                                                                                                                                           |

## Findings by severity

- **P0 (blocked or data loss):** none found on either path.
- **P1 (needs a workaround):**
  - **F1 (tooling, not learner-facing).** The wrapper sets `NODE_ENV=production`. The seed's step 26 then skips "Creating test users", so `demo@example.com` is not created by this reseed. Login worked only because the account already existed on the test branch. A fresh branch would not get the fixture account from this command. Workaround used: none needed this run. Open until the seed/wrapper path is decided.
- **P2 (cosmetic or observation):**
  - F2. Two 400 responses from `POST`-less `GET`-style `/api/v1/auth/refresh` on the guest first load, before login. Console only. No visible effect.
  - F3. The review audio-first cue is a countdown plus a Play audio control. No explicit text line telling the learner to listen first was found.
  - F4. The first review item is 㕥 (rare character, pinyin "shen"), which is an odd first pick for a Fast Casual learner. Content observation only.
  - F5. Pivot readiness shows nothing to the learner on /learn/foundations or /learn/readers while `eligible: false`. Expected, but the learner gets no status.
  - F6. Bridge carryover reads 0 / 0 for a fresh fixture account. Copy is consistent with this.

## Verdict

Against the rule (0 P0, 0 open P1, every step on both paths reached, bridge confirm 200 on the Fast Casual path):

- 0 P0: met.
- Every step on both paths reached: met (writing step 4 present but deliberately not exercised).
- Bridge confirm 200 on Fast Casual: met.
- 0 open P1: **NOT met.** F1 is open. It is a test-fixture repeatability problem, not a learner journey defect.

Learner journey verdict: PASS on both paths. Rule verdict: NOT PASSED while F1 is open. The decision on F1 (fix the wrapper/seed so the fixture is created, or accept it as a known limitation) belongs to the owner.
