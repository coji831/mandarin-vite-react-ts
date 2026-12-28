---
purpose: "Story 51-10: raise the screen check to 51 and classify every wireframe difference"
status: active
last-verified: 2026-12-28
type: story
---

# Story 51-10: Screen check

**Status:** completed

## Requirement

**As a** reviewer, **I want** each epic 51 screen checked against the wireframe, **so that** every difference is named and classed.

Depends on 51-4 to 51-9. Carried from epic 50: raise `EPIC` in `apps/frontend/e2e/screens.e2e.mjs` (the constant is at
line 42, currently `50`; `today-everyday` carries `rebuiltIn: 51` at line 66).

### Acceptance criteria

- [x] `EPIC` is 51; the 26 ids are added with their addresses and states, signed in.
- [x] `today-everyday` loses `rebuiltIn: 51` and runs signed in; the guest `/` entry stays covered until 52.
- [x] Each screen is laid over the wireframe at 360px and every difference is in the README table.
- [x] `npm run e2e:screens` passes on a server started for it.

### Screens

This story owns no new screen. It checks the 26 ids of 51-4 to 51-9 (the set in each story's "Screens" table) against
their frames, controls, states and value sources, and classes each difference in the epic README.

### Rules

- Wireframe screens are read from `docs/design/ui-redesign/wireframes.html`; each id is confirmed present once.
- `npm run check:system-map` is run; if it is red, the map is regenerated with `npm run generate:system-map`.

## Verification

Final run: `npm run e2e:screens`, 104 PASS lines, 0 FAIL, exit 0, run time 2m56s (earlier runs: 4m32s, and 2m55s
before the last fix). Each line is `screen @ viewport`: 320 and 360 are the phone widths, desktop is the desktop layout.

| Command                                                       | Result                                                                                                                   |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run e2e:screens` (final, after the fixes below)          | exit 0, 104 PASS, 0 FAIL, 2m56s; every screen below is PASS at all viewports it lists                                    |
| `npm run e2e:screens` (run 1, before the fixes)               | exit 1, 3 FAIL: `session-expired` at 320, 360 and desktop ("did not load": the sign-in button never showed), 4m32s       |
| `npm run e2e:screens` (run 2, after the session fix)          | exit 1, 3 FAIL: `session-expired` at 320, 360 and desktop ("Sign in again" banner link is 93x24, under 44px), 2m55s      |
| `npm run format:check`                                        | exit 0                                                                                                                   |
| `npm run lint`                                                | exit 0: 0 errors, 33 warnings; none in a file this story touched                                                         |
| `npm run lint:css --workspace=@mandarin/frontend`             | exit 0: 0 errors, 6 warnings (`declaration-no-important`, in files this story did not touch)                             |
| `npm run build`                                               | exit 0                                                                                                                   |
| `NODE_OPTIONS=--no-experimental-webstorage npm run test:full` | exit 0: frontend 333 files / 2661 tests, backend 371 / 3765, srs-core 1 / 16 (re-measured 2026-12-28 at close); all pass |
| `npx vitest run` (session, review, layouts)                   | 41 files / 323 tests pass, after the RunFrame and AppLayout changes                                                      |
| `npm run check:doc-links`                                     | not run in this story (Tier 2, gate 13); the red canary is the pre-existing spine one from 51-9, not this story          |

Per-screen result of the final run (`screen @ 320 / 360 / desktop`):

| Screen                           | 320 / 360 / desktop                |
| -------------------------------- | ---------------------------------- |
| `menu`                           | 320 PASS / 360 PASS / desktop PASS |
| `menu-guest`                     | 320 PASS / 360 PASS / desktop PASS |
| `notfound`                       | 320 PASS / 360 PASS / desktop PASS |
| `today-everyday`                 | 320 PASS / 360 PASS / desktop PASS |
| `today-guest`                    | 320 PASS / 360 PASS / desktop PASS |
| `today-hsk`                      | 320 PASS / 360 PASS / desktop PASS |
| `today-back`                     | 320 PASS / 360 PASS / desktop PASS |
| `today-done`                     | 320 PASS / 360 PASS / desktop PASS |
| `today-loading`                  | 320 PASS / 360 PASS / desktop PASS |
| `today-error`                    | 320 PASS / 360 PASS / desktop PASS |
| `today-offline`                  | 320 PASS / 360 PASS / desktop PASS |
| `today-resume`                   | 320 PASS / 360 PASS / desktop PASS |
| `session-front`                  | 320 PASS / 360 PASS / desktop PASS |
| `session-answer`                 | 320 PASS / 360 PASS / desktop PASS |
| `session-miss`                   | 320 PASS / 360 PASS / desktop PASS |
| `session-read`                   | 320 PASS / 360 PASS / desktop PASS |
| `session-read-rated`             | 320 PASS / 360 PASS / desktop PASS |
| `session-write`                  | 320 PASS / 360 PASS / desktop PASS |
| `session-write-result`           | 320 PASS / 360 PASS / desktop PASS |
| `session-sentence`               | 320 PASS / 360 PASS / desktop PASS |
| `session-summary`                | 320 PASS / 360 PASS / desktop PASS |
| `session-savefail`               | 320 PASS / 360 PASS / desktop PASS |
| `session-expired`                | 320 PASS / 360 PASS / desktop PASS |
| `session-new`                    | 320 PASS / 360 PASS / desktop PASS |
| `session-new-answer`             | 320 PASS / 360 PASS / desktop PASS |
| `session-word-ni`                | 320 PASS / 360 PASS / desktop PASS |
| `session-word-xihuan`            | 320 PASS / 360 PASS / desktop PASS |
| `session-word-he`                | 320 PASS / 360 PASS / desktop PASS |
| `session-word-cha`               | 320 PASS / 360 PASS / desktop PASS |
| `session-word-ma`                | 320 PASS / 360 PASS / desktop PASS |
| `read`                           | 320 PASS / 360 PASS / desktop PASS |
| `speak`                          | 320 PASS / 360 PASS / desktop PASS |
| `hsk`                            | 320 PASS / 360 PASS / desktop PASS |
| `progress`                       | 320 PASS / 360 PASS / desktop PASS |
| `last item above the bottom bar` | 320 PASS / 360 PASS                |

### The session-expired fix (the 3 FAIL of run 1)

The product was wrong, not the harness. The rating path is correct: a 401 on `/v1/review/result` runs through the
`apiClient` refresh, the refresh 401 rejects, `requestAccessToken` runs the logout callback, and the original 401
reaches `ratingOutbox`, which reports `authFailed`, so `settleRating` sets `sessionExpired`. The defect was in
`SessionRunView`: the logout flips `isAuthenticated`, which reloads the run as a guest, and that reload failed; the
`failed` branch was checked before `sessionExpired`, so "Could not load today's run" hid the expired screen.

- Product fix: `SessionRunView.tsx` checks `sessionExpired` first. Regression test: a case in
  `SessionRunView.persistence.test.tsx` that fails before the fix (verified) and passes after it.
- Second product fix (run 2): the shared `AppLayout` expired banner ("Sign in again") is a second sign-in control on
  the bare run, at 24px. It predates epic 51 (commit 89e6b300), but epic 51 exposed it on `/session`, so it is not
  drawn on the bare run, where the screen carries the sign-in action. Test: `AppLayout.test.tsx`.
- The harness is unchanged: its checks (the expired screen, the 44px rule, the exemption list) are as they were.

### Heading per run step (Must, in epic scope)

The wireframe names each run step in its heading: `session-read` "Read", `session-write` "Write it from memory",
`session-sentence` "Use it". The run frame's heading was "Review" on every step. `RunFrame.tsx` now names the read,
write and sentence steps as the wireframe does (the visible title in the body is unchanged); front, answer, miss and
new-word keep "Review", as the wireframe does. Test: `RunFrame.test.tsx` (new), and the write-step test now waits for the body
prompt, because the frame heading repeats it.

### Differences

The rows are in `docs/epics/epic-51/README.md`, "Differences from the wireframe", with their classes. Added here:

- `session-read`, `session-read-rated`: sentence word buttons and Play under 44px, Later epic 54 (exempted in the harness).
- `session-front`: Close from the first step goes to Today in its everyday state, not `today-resume`. Close targets `/`
  (Today); Today shows the resume state only when a run was left part way (51-9: a run that has not moved leaves no
  saved row). **Owner-accepted (owner, 2026-12-28)**: the owner keeps the current behaviour, which keeps the 51-9 rule.
  The decision is recorded in the epic README, "Differences from the wireframe"; the wireframe is to be updated.

## Status

- Commits: one commit, `test(epic-51): check the epic 51 screens against the wireframe` (SHA derived by `epic:close`).
- Not done / limitations: the `session-front` Close target is kept as built (owner decision, 2026-12-28, recorded in the epic README); the wireframe is to be updated by the owner. `check:doc-links` not run here (Tier 2).
