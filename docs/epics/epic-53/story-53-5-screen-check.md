---
purpose: "Story 53-5: screen check"
status: active
last-verified: 2026-12-29
type: story
---

# Story 53-5: Screen check

**Status:** completed

## Requirement

**As the** owner, **I want** the screen check to cover these screens, **so that** drift is caught before the audit.

### Acceptance criteria

- [ ] `EPIC` is 53; `progress` loses `rebuiltIn`; every frame in stories 53-3 and 53-4 is added.
- [ ] `npm run e2e:screens` passes, and each screenshot is laid over its frame.
- [ ] `today-back` still passes with the renamed field.

### Rules

- Run it before the handoff; a check that was never run is not done.
- The screen check is untyped `.mjs`: the response shapes are checked by the backend and frontend tests, and the walk on a real backend confirms the page reads them.
- `today-back` checks that "See everything waiting" opens the due-word review.

## Verification

| Command                                                                     | Result                                                                                                                            |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `EPIC=53 npm run e2e:screens` (Playwright, stubbed API)                     | exit 0; 194 checks pass, none fail; the screenshots and wireframe overlays are in `verification-artifacts/screens/` (git-ignored) |
| `npm run check` (13 gates)                                                  | 13 pass                                                                                                                           |
| `npm run format:check`                                                      | clean                                                                                                                             |
| `npm run lint` (all workspaces)                                             | 0 errors; 34 warnings, none in a file this epic changed                                                                           |
| `apps/backend`: `test:integration`, disposable `pinyinpal_test`, seeded     | 69 files, 568 tests pass (last run, after story 53-4)                                                                             |
| `apps/backend`: `vitest run`                                                | 377 files, 3826 tests pass                                                                                                        |
| `apps/frontend`: `tsc` (app config)                                         | clean                                                                                                                             |
| `apps/frontend`: full `vitest run` vs untouched HEAD                        | rerun on Node 24: no failures (the failures seen at build time came from Node 26)                                                 |
| Real backend walk, disposable DB, dev servers (backend 3001, frontend 5173) | see below                                                                                                                         |

Real-backend walk:

- Guest (`/progress`, phone width): the guest frame, Create account and Sign in; `/progress/exams` redirects to `/progress`.
- New account (registered in the browser, phone and desktop): one daily session, then Progress shows `Read 5` and
  `This week: 1 day, 5 reviews`, with `HSK 1, of 497 words:` and `Write 0 of 72 writing-list characters` from the seed.
  Exams: `Sandhi drill · 7 of 10`, dated, and no mock rows.
- Returning account (`standardHsk` audit account, with one review event four days old added in the test DB): Today
  shows the welcome-back screen; Progress shows real zeros, `This week: 0 days, 0 reviews`, not the empty frame;
  "See everything waiting" opens `/session?type=word&filter=due` (20 words).
- API, signed in as the new account: `PUT /v1/preferences/first-run` with `toneCheck` not skipped returns 200 and
  stores `listening_practice_completed`; a sandhi drill of 7/10 is stored completed and passed, with `quiz_completed`;
  11/10 is 400 `VALIDATION_ERROR`; `GET /v1/progress/summary` and `GET /v1/quiz/attempts` return the stored rows.
- Not walked: the 20-drill listening practice in the browser (the write it makes was exercised through the API above),
  and the offline and failed-read frames on the live backend (covered by the page tests and the screen check's stubs).

Changes this story made:

- `EPIC` is 53. `progress` loses `rebuiltIn`; the ten frames of stories 53-3 and 53-4 are added, each with its stub
  state. The stub returns 401 for an ended sign-in, as the existing expired screen does.
- The exams page hides the top bar's Menu and keeps the tabs (`useHideMenu`, the frame has no Menu); the expired banner
  keeps its message but no action on the two Progress pages, where the page's own primary Sign in is the one control.
- The expired-state frames and the Progress copy are the wireframe's own (copy from the frames, not invented).
- "See everything waiting" on `today-back` opens the due-word review, `/session?type=word&filter=due`, as the plan
  says; it went to `/progress` before, which story 53-1 had not changed. Covered by the back-screen test; the screen
  check itself checks only the frame's text, not the target.

Limits and follow-ups:

- The screen check's Progress numbers are the wireframe frame's own (300 words, 180 read, and so on), so its text
  compares line for line; real numbers come from the seed, as the walk above shows.
- No Storybook story was added for the new state views, as for the Today state views.
- The 617 frontend failures seen at build time came from running on Node 26; on Node 24 the suite passes. The lint
  warnings are pre-existing.

## Status

- Completed. The screen check covers the 53 frames; the real-backend walk is recorded above; the Progress pages,
  the exams page and the today-back target are fixed where the frames and the plan say.
- Wireframe audit fixes (2026-12-29): notices are neutral, titled with the frame's line, with their button inside; Back
  sits on the exams title row; loading draws the frames' cards; the reachability test reaches the run and past exams
  through their buttons.
- Commits: —
