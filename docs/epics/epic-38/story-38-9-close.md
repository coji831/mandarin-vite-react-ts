---
purpose: "Story 38-9 — Close"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-9: Close

**Status:** completed

## Requirement

**As a** maintainer, **I want** the epic closed with its evidence, **so that** the next epics start from a recorded state.

Per `epic-close`.

### Acceptance criteria

- [x] Verification artifact holds the suppression matrix and the band test result. _Verify: file exists, links resolve._
- [x] Tier 1 and Tier 2 pass; surface table and truth-check recorded in the README; `epic-status: completed` set in the epic file. _Verify: `npm run epic:close`._

### Rules

- Do not reword an AC to pass; an undelivered AC stays unticked and the epic closes `completed-with-gaps`.

## Verification

| Command                                                                                                                                                                                                          | Result                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `npm run test:full`                                                                                                                                                                                              | pass (two suites: 200 files / 2104 tests, 227 files / 1731 tests) |
| `npx vitest run src/modules/quiz/services/__tests__/quiz-pool-suppression.test.ts src/modules/review/nest/__tests__/write-path-suppression.http.test.ts tests/fast-casual-band-week.test.ts` (in `apps/backend`) | 3 files / 13 tests pass                                           |
| `node scripts/epic-close.mjs --check --epic 38`                                                                                                                                                                  | 0 findings                                                        |
| Gate table                                                                                                                                                                                                       | the epic README `## Verification (at close)` holds every row      |

### Suppression matrix and band test (committed record)

The local artifact `verification-artifacts/epic-38-fast-casual-loop.md` is gitignored; this is the record that ships.

| Path                                                    | Track                             | Result                                                                                      |
| ------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------- |
| `POST /v1/review/result`, `skillDimension=handwriting`  | `fast_casual`                     | 403 `HANDWRITING_SUPPRESSED`, no upsert                                                     |
| `POST /v1/study/handwriting/rate`                       | `fast_casual`                     | 403 `HANDWRITING_SUPPRESSED`, no upsert                                                     |
| `POST /v1/review/result`, `digital_recognition`         | `fast_casual`                     | 200, one upsert                                                                             |
| both routes                                             | `standard_hsk`, null track        | 200, unchanged                                                                              |
| `POST /v1/review/result` across a switch                | `fast_casual` then `standard_hsk` | 403 then 200, next request, no restart                                                      |
| `GET /v1/study/queue`                                   | `fast_casual`                     | blocks `listening_speaking` and `reading_recognition` only                                  |
| quiz pool, a format declaring the handwriting dimension | `fast_casual`                     | `HandwritingSuppressedError`, strategy not called; served to `standard_hsk`, null and guest |

Band test (`apps/backend/tests/fast-casual-band-week.test.ts`, seeded generated learner, 7 daily limits 30, 20, 35, 30, 25, 35, 35): 168 `listening_speaking` (80.0 %), 42 `reading_recognition` (20.0 %), 0 `writing` of 210 items; bounds 75-85 / 15-25 / exactly 0.

## Status

- Commits: this commit
- Not done / limitations: the live TTS probe (`TTS_PROBE_LIVE=1`) is billable and owner-run, not executed; the quiz-pool gate is exercised with a test format because no registered format writes handwriting. Carry-forward items are in the epic README.
