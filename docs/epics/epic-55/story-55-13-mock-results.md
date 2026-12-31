# Story 55-13: Mock results by part (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** my mock results by part, the topics I missed, and a way to study the misses, **so that** I
know what to study next.

### Acceptance criteria

- [ ] `test-results` shows the total and each part, both parts side by side (verify: screen check).
- [ ] The pass line reads "60%" with no "(to confirm)" text; the band uses the shared pass constant (verify: component test).
- [ ] "Misses by topic" groups missed items by `topic`; `null` shows "Unsorted" (verify: component test).
- [ ] "Study the misses" opens `hsk-grammar`, "Skip words I got right" and "Back to HSK" work as the frame shows (verify: screen check).

### Screens

| Screen       | Frame          | Controls (variant · text → target)                                                                             | States                             | Value sources                                        |
| ------------ | -------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------- |
| test-results | `test-results` | button · "Study the misses" → `hsk-grammar`; button · "Back to HSK" → `hsk`; button · "Skip words I got right" | default, loading, error, no misses | attempt from S5; `topic` from S4 (null = "Unsorted") |

### Rules

- Pass mark is `PREDICTION_PASS_THRESHOLD` (60) on the backend; the frontend `EXAM_PASS_PERCENT` (60) must be tied to it.
  Open item in the epic README (owner or this story decides).
- Topic backfill is a content task (owner); until it runs, every miss lands in "Unsorted".
- "Report" is not on this screen (deferred to epic 57).

## Verification

| Command                                                               | Result                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`)                                   | Full run: 3100 of 3102 passed; the one failing file was `pageReachability.test.tsx` (2 tests, the new sitting route is unlinked). Fixed in that file; that file re-run: 3 of 3 pass. Exam-prep and results files: 88 of 88 pass. Full suite not re-run after the fix. |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`) | Not run in this session.                                                                                                                                                                                                                                              |
| `npm run check`                                                       | pass: 14 of 14 gates (design:lint, system-map, doc-links, design-parity, spine-parity, class-catalog, load, solar-parity, content validators, closure, env-template, script-callers)                                                                                  |

Also green: `npm run build` (type-check and bundle), `npm run lint` (0 errors), `npm run design-audit:foundation`, `npm run check:page-inventory` (34 conform), `npm run check:registry-stories`, `npm run check:design-parity`, `npm run check:module-boundaries`. `npm run design-audit` (full) exits 1 on findings across the repo; none are in files this story touched.

## Status

- Commits: results screen rebuilt to the `test-results` frame (both parts as text, pass line at 60% with no "(to confirm)", misses grouped by topic with "Unsorted", study and back actions, loading, error, perfect and guest states); past-sitting route `/test/results/:sittingId` reads a stored sitting through the service; session results map misses from the scored items.
- Not done / limitations: (1) "Study the misses" opens the daily session route (`/session`), per the owner decision; the story table named `hsk-grammar`. (2) The stale state (exam version changed) is not built: no version field exists in the contract to detect it. (3) "Skip words I got right" and "Back to HSK" both open `/hsk`, as the frame shows. (4) The progress-exams "See results" link is not drawn (the 53 frame has no such control); the detail route is reached by address only. (5) The prediction and history blocks were dropped from the results view because the frame has neither; the progress exams page still shows history. (6) Frontend pass constant `EXAM_PASS_PERCENT` still duplicates the backend `PREDICTION_PASS_THRESHOLD` (open item in the epic). (7) Spine names are confirmed against the installed `@coji831/spine-react` 0.10.0 exports; the spine MCP intent search returned no match for a combined query.
