---
purpose: "Epic 55 plan pack: HSK goal and HSK page, writing from memory, mock exam, quick test and grammar by level"
status: completed-with-gaps
last-verified: 2027-01-01
type: planning
---

# Epic 55: HSK and writing

**Status:** completed-with-gaps

## Goal

A learner preparing for HSK sees where they stand at their level, practises writing from memory, and can take a mock
exam or a quick test. Today the HSK tab has no goal store, the writing list does not include 茶 or 喝 which the wireframe
uses, the mock timer defaults to one minute per item, and the quick test has no question source.

## Scope

**In:** all 14 frames of the binding epic text: `hsk` `hsk-new` `hsk-resume` `hsk-guest` `write` `write-result`
`test-intro` `test-question` `test-leave` `test-results` `hsk-grammar` `quick-intro` `quick-question` `quick-result`.
The HSK goal (store and set flow, signed-in and guest device store); writing practice and its result (self-grade
fallback where stroke data is missing); the mock exam (40 questions, 1200 seconds) with its leave confirm and results by
part; grammar patterns by level; the quick test (new authored 10-question set) and its undo in Progress; the three
carry-ins from 50, 51, 53 and 54 that land on these screens (see Stories S15, S16, S5, S9).

**Out:** speaking (56); library pages, the "Report" destination and report screens (57); the lexical hub sheet removal
(57); the mock exam does not lock or unlock anything (BM-5).

**Screens owned:** the 14 frames above. **Screens affected:** `today-hsk` shortcuts (S16), the session-new Close target
(S16), the quiz empty states (S15), `progress/exams` "See results" (S5).

## Seam contracts

- `HskGoal` (new Prisma model; `userId` unique; `level` is `1 | 2`) — `GET /v1/hsk/goal`, `PUT /v1/hsk/goal`, auth
  required — read by `hsk`, `hsk-resume`, `hsk-new`; sets the default reading level for the reader (S9). Guests keep the
  goal in device storage only; no backend call is made for a guest. The two routes are new and are added to
  `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` in S2.
- Writing list — `SUBSET_CHARACTERS` (`apps/frontend/src/features/writing-practice/constants/subset.ts`) and the
  server flag `Character.isHskHandwritingSubset` (seed in `content/seed/phase2`) — expands to 102 characters with 茶 and
  喝. Progress "Write" (`apps/backend/src/modules/progress/repositories/ProgressSummaryRepository.ts`) counts only the
  level-1 characters of that list: 74 of 102 (owner decision). Consumers: `write`, `write-result`, `hsk`, `apps/backend/src/modules/review` handwriting rating.
- Mock exam — existing `POST /v1/exam-prep/mocks/start` and `POST /v1/exam-prep/mocks/submit`; the response carries
  `timeLimitSeconds: 1200` for 40 items (today `SECONDS_PER_ITEM_DEFAULT = 60` in
  `apps/backend/src/modules/exam-prep/types/index.ts` is replaced by the epic's contract, not shortened).
- Exam item `topic` — nullable column on the table `ExamItemRepository` reads (`prisma.word`, see
  `apps/backend/src/modules/exam-prep/repositories/ExamItemRepository.ts`); additive migration; `null` renders as
  "Unsorted". Consumer: mock results "misses by topic" (S13).
- Mock history and predictions — existing `GET /v1/exam-prep/attempts`, `GET /v1/exam-prep/predictions`,
  `GET /v1/exam-prep/summaries` (S5, S13).
- Grammar — existing `GET /v1/grammar/patterns`, extended with `?hskLevel=1|2` (S3).
- Quick test — new authored 10-question set (content story in S6); its route is named in S6 and added to
  `ROUTE_PATTERNS` there. Marks are stored on the server for a signed-in learner and on the device for a guest.
- Pass mark — `PREDICTION_PASS_THRESHOLD = 60` (`apps/backend/src/modules/exam-prep/types/index.ts`) and the frontend
  `EXAM_PASS_PERCENT = 60` (`apps/frontend/src/features/exam-prep/constants.ts`) both exist today. Both stay 60; see
  Decisions for the open item to tie them together.

## Stories

| #     | Story                                    | Status  | Commit |
| ----- | ---------------------------------------- | ------- | ------ |
| 55-1  | Writing list: 茶 and 喝 (backend)        | planned | —      |
| 55-2  | HSK goal store (backend)                 | planned | —      |
| 55-3  | Grammar patterns by level (backend)      | planned | —      |
| 55-4  | Mock start, submit, exam item topic      | planned | —      |
| 55-5  | Mock history, predictions, summaries     | planned | —      |
| 55-6  | Quick test questions and marks           | planned | —      |
| 55-7  | Handwriting self-grade with subset guard | planned | —      |
| 55-8  | HSK page and resume (frontend)           | planned | —      |
| 55-9  | HSK goal set flow                        | planned | —      |
| 55-10 | Grammar by level page                    | planned | —      |
| 55-11 | Writing practice and result              | planned | —      |
| 55-12 | Mock intro, question and leave confirm   | planned | —      |
| 55-13 | Mock results by part                     | planned | —      |
| 55-14 | Quick test screens                       | planned | —      |
| 55-15 | "Back to quizzes" fix                    | planned | —      |
| 55-16 | Carry-ins from 51                        | planned | —      |

Order: backend first (S1 to S7), then frontend (S8 to S16). S8 depends on S2 and S1; S9 depends on S2; S11 depends on
S1 and S7; S13 depends on S4, S5 and the topic column; S14 depends on S6; S16 depends on S8, S10, S12 and S14.

## Acceptance criteria

- [ ] AC1: the HSK page shows the level, words read and characters written for a signed-in learner, a guest and a new
      learner, on the `hsk`, `hsk-guest` and `hsk-new` frames (verify: `npm run e2e:screens --workspace=@mandarin/frontend`
      with `EPIC=55`). Not met: the `hsk-guest` counts are not drawn (no device word store), so the guest level and words are the open part.
- [ ] AC2: writing practice picks from the official list of the level, checks strokes, and counts the same list as
      Progress (74 of 102, level 1 only; verify: S1 test that Progress and the writing list read the same 102 characters;
      S11 check path). Not met: stroke coverage for the 102 list is unverified (self-grade covers gaps), and the session
      write step has no self-grade fallback in the UI (story 55-16).
- [x] AC3: a mock exam can be left only after a confirm, and its results by part offer to study the misses (verify:
      `test-leave` and `test-results` frames in the screen check). Met; "study the misses" opens `/session` (owner decision).
- [ ] AC4: the quick test marks known words and the learner can undo that in Progress (verify: S6 undo test; S14 frame).
      Not met: guest quick-test results are sign-in only (owner decision); the browse list with `source=all` still shows
      marked words (owner to decide); stale-data copy and expiry are not built.
- [x] AC5: grammar patterns are listed by level (verify: `GET /v1/grammar/patterns?hskLevel=1` returns only level 1;
      grammar-by-level integration test, passed in `test:full`).

## Deferrals

- "Report" on `write` -> epic 57 (the report screens; the frame keeps the control, its destination is deferred).
- Speaking screens and the speaking log -> epic 56.
- Library and report screens -> epic 57.

## Launch preconditions

- **Exam pool counts per level and part (CLOSED 2027-01-01):** owner accepted the local `app_test` counts as sufficient; the real-database pre-merge count is not required. S4's pool guard still errors when a level has fewer than the contract requires.
- **Quick test content (OPERATING):** the content owner publishes the 10-question set before S14 merges.

## Verification (at close)

Run 2027-01-01 on branch `epic-55-hsk-writing`, base `38fdd6c7`. Environment: `npm run env:doctor` reported both
databases local (`localhost:5434/app`, `localhost:5434/app_test`); no test ran against the shared remote database. Node
v26.15.1 here; CI and production use 24.

| Gate                           | Command                                                             | Result                                                                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1-4 Tier 1 format, lint, build | `npm run check` (14 static gates)                                   | PASS, 14 of 14, 0 failed. Log: `logs/epic55-final-check.log`                                                                                                               |
| 6 Full tests                   | `npm run test:full`                                                 | PASS, exit 0. Backend 382 files and 3917 tests; frontend 366 files and 2827 tests; srs-core 1 file and 16 tests. Log: `logs/epic55-final-test-full.log`                    |
| 7 Story tests                  | `npm run test-storybook --workspace=@mandarin/frontend`             | PASS, 74 files and 331 tests. Log: `logs/epic55-final-storybook.log`                                                                                                       |
| 7 Registry stories             | `npm run check:registry-stories`                                    | PASS, all 45 shared components pass the storybook contract                                                                                                                 |
| 7 Module boundaries            | `npm run check:module-boundaries`                                   | PASS, shared imports respect the direction rule                                                                                                                            |
| 7 Page inventory               | `npm run check:page-inventory`                                      | PASS, 37 entries (37 conform, 0 diverge)                                                                                                                                   |
| 10 Backend type-check          | `npm run typecheck --workspace=@mandarin/backend`                   | PASS, exit 0                                                                                                                                                               |
| 11 Frontend audit              | `frontend-audit` skill, scope `apps/frontend` changes on the branch | NOT PASS (partial). State HIGH cleared; apiClient HIGH cleared on re-check; grammar MEDIUM accepted by owner as built. DESIGN.md lint PASS, 0 findings. See Audit findings |
| 12 Backend audit               | `backend-audit` skill, scope `apps/backend` changes on the branch   | NOT PASS (partial). 3 MEDIUM and 1 LOW fixed; the module-by-module read of the 211 changed backend files is not exhaustive. See Audit findings                             |
| 13 Design audit                | `npm run design-audit:foundation`                                   | PASS, 0 page-anatomy findings of 666                                                                                                                                       |
| 13 Epic close check            | `npm run epic:close -- --check`                                     | Not re-run in this record; its 14 findings on epics 37 to 50 and 54 are unchanged from the prior close                                                                     |
| 21 Commit message              | `npm run check:commit-message`                                      | PASS, 58 checked, 0 findings, 4 warnings (run before the close commit; re-run after it)                                                                                    |
| 24 Screens                     | `EPIC=55 npm run e2e:screens --workspace=@mandarin/frontend`        | PASS, 256 checks, 0 fail. Screenshots: `verification-artifacts/screens/`                                                                                                   |

### Surface table

| Surface                                           | Result                                                                                                                                                                                                                                                                         |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                            | Not re-opened in this run. Carry-in to the next close                                                                                                                                                                                                                          |
| `README.md` and `apps/*/README.md`                | Not re-opened in this run. Carry-in to the next close                                                                                                                                                                                                                          |
| `docs/knowledge-base/` and `docs/guides/`         | Not re-opened in this run; no practice extracted from this epic yet. Carry-in                                                                                                                                                                                                  |
| `docs/coverage.md` and generated `docs/README.md` | Not re-opened; `generate:system-map` not run in this close. Carry-in                                                                                                                                                                                                           |
| Epic and story docs, close sections               | Verified: the endpoints in `hsk-goal`, `exam-prep`, `quick-test` and `grammar` controllers match `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`); module folders exist under `apps/backend/src/modules/`. Story 55-5 AC corrected from GET to POST (left unticked) |
| `.claude/rules/` rules changed by this epic       | None changed by this epic                                                                                                                                                                                                                                                      |

### Audit findings (close record, 2027-01-01)

- **Frontend state (CLEARED):** all state moved into hooks. Production code under `components/` holds no `useState`
  (the only match is in a test file). Commits: `fb25e35e`, `b79459e9`, `76d11c90`, `dd1e0d69`, `773b1211`, `73132439`,
  `d9177904`, `1e67c99a`, `62b2caf2`, `047672b4`, `5c28deeb`, `d2ab27db`, `35a872e9`, `5089dc27`, `ba6fd612`, `abee9c25`,
  `36c7dbb3`, `8ead6ad5`, `c8148532`, `90c28061`.
- **Frontend apiClient in components (CLEARED on re-check):** `apps/frontend/src/features/dashboard/components/DailyPlanStripView.tsx`
  makes no call; the match is a comment in its header. `AudioWindowCue.tsx` also only mentions `apiClient` in a comment.
- **Frontend design, grammar-by-level chips (MEDIUM, accepted):** `FilterChip` in `apps/frontend/src/features/grammar/components/GrammarFilterBar.tsx`
  and `HskGrammarView.tsx`, where the approved design says `RadioGroup`. Owner approved chips as built (see Known gaps).
- **Frontend Retry (fixed):** `usePinyinTonesPool` Retry now refetches the pinyin and tones pool (`c8148532`).
- **DESIGN.md lint (PASS):** `npx @google/design.md lint DESIGN.md` run on this record: 0 errors, 0 warnings, 0 infos
  (`logs/epic55-final-designmd-lint.log`).
- **Backend (3 MEDIUM and 1 LOW fixed):** `c16026cc` (progress summary reads the study event type locally), `73fbbba9`
  (HSK goal and quick test routes in OpenAPI), `16f8ce2b` (session-run module in the backend design doc), `a3451b0f`
  (grammar level query header covers hskLevel 1 to 6), `39971a06` (OpenAPI header counts match 95 paths and 30 modules).
- **Backend coverage:** a rule-based scan covered all 211 changed backend files (`git diff --name-only main...HEAD -- apps/backend`).
  The controllers and key services were read in full. The module-by-module line read is not exhaustive, so backend-audit stays partial.
- **Backend, epic 55 controllers (intentional):** `GET /v1/quick-test/questions` has no guard (owner decision: guests see questions only); `quick-test` submit and undo require sign-in; `exam-prep` mocks start and submit, predictions and summaries use `OptionalAuthGuard` with guest tests in `exam-attempt-persistence.test.ts`. Error messages follow "Failed to {action} {resource}", including the 401 bodies: the shared `RequireAuthGuard` answers "Failed to authenticate request" (it serves many routes), and each controller's own sign-in check names its route's action.
- **Other backend LOW items, left with reasons:** `ActivityStudyReads` default DI (established pattern); `/v1/study/handwriting/rate`
  is not in OpenAPI (not documented on main either).

### Known gaps and owner items (open, not closed silently)

- [CLOSED 2027-01-01] "Can't listen now" on `test-question` switches to the text prompt on the same item; the investigator read it as skip to results. Owner approved the current behaviour (as built).
- [CLOSED 2027-01-01] Frontend `EXAM_PASS_PERCENT` (`apps/frontend/src/features/exam-prep/constants.ts`) duplicates backend `PREDICTION_PASS_THRESHOLD` (both 60); not tied together. Owner approved both at 60, left untied (as built).
- [CLOSED 2027-01-01] Grammar-by-level page uses chips; the approved design says `RadioGroup`. Owner approved chips (as built). The MEDIUM audit finding stays recorded under Audit findings.
- "Study the misses" opens `/session` (owner decision), not `hsk-grammar` as the story table said.
- Session write step has no self-grade fallback in the UI (story 55-16 gap); the backend path exists (55-7).
- [CLOSED 2027-01-01] `TraceOverlay` and the `AppTopBar` timer are temporary local components. Spine issues filed: `coji831/spine#25` (RadioGroup option target 39px); `coji831/spine#26` ("spine: add handwriting canvas component" for `TraceOverlay`); `coji831/spine#27` ("spine: add timer slot to AppTopBar" for the mock countdown).
- Stroke data coverage for the 102-character list is unverified; characters without data use self-grade at runtime.
- [CLOSED 2027-01-01] Exam pool counts measured on local `app_test` only (every level at least 20 per part). Owner accepted the local counts as sufficient; no real-database count is required.
- [CLOSED 2027-01-01] Shared Neon database: story 55-1's first run used it. Owner accepted this; the database may be reset; no further action.
- `WritePracticeView`, `WriteResultView` and `TraceOverlay` have no Storybook story (feature components).
- `hsk-guest` counts are not drawn (no device word store).
- Quick test: guest result is sign-in only (owner decision); stale-data copy and expiry for `quick-result` not built; the browse list with `source=all` still shows marked words (owner to decide).
- `hsk-resume` stale-data copy and expiry not built.
- Manifest drift of about 15 unrelated seed entries predates this epic; separate story.
- Epic 53's "See results" control is not drawn in 53's frame; the past-sitting route is reached by address only.
- [CLOSED 2027-01-01] Reachability: `/test/quiz` is reachable from the tabs and menu after this epic; owner chose to update the expectation. `test:full` passes on this record.
- [CLOSED 2027-01-01] The guard-level 401 body "Please sign in to access this feature" is replaced by "Failed to {action} {resource}" in the controllers and guard files this item listed (`c69f9c5f`). The controller-level "Authentication required" bodies (mnemonics, quiz feedback, review, handwriting rate) follow the same rule.
- Sign-in 401 wordings still outside that rule: the shared guard bodies "Access token is required", "Access token has expired" and "Your session has expired. Please sign in again."; auth login "Invalid email or password" and refresh "Invalid or expired refresh token"; the metrics bearer-token body "Unauthorized".
- Backend-audit is partial: the module-by-module line read of the 211 changed backend files is not exhaustive (controllers and key services were read in full).
- [CLOSED 2027-01-01] Node v26 in this environment; CI and production use 24. Owner accepted this.
- Stories table statuses and commit columns are not back-filled in this close (still "planned"); the story docs carry their own status.
- Not run in this close: `npm run epic:close:sweep`; `npm run generate:system-map`; `npm run logs:capture`.

## Decisions

- **Epic scope: one epic, all 14 frames, 2026-12-31.** Owner decision (coordinator session answer "Everything in one
  epic"). Source: the owner's answer recorded for this run.
- **Writing list expanded to include 茶 and 喝, 2026-12-31.** Owner decision. Applies to `SUBSET_CHARACTERS` and the
  server flag `isHskHandwritingSubset`; the list becomes 102 characters. S1 updates the seed-count expectation in
  `apps/backend/scripts/verify/verify-seed-counts.ts` (today it expects 100) in the same commit.
- **Mock exam: 40 questions, `timeLimitSeconds` 1200, 2026-12-31.** Owner decision: match the wireframe (40 questions in
  about 20 minutes). The pool check must enforce 40 per level and part. Frame `test-results` shows 20 listening and 20
  reading, so "per level and part" is read as 20 per part of 40. **Open item:** owner to confirm this reading (owner,
  gates S4).
- **Pass mark 60, 2026-12-31.** Owner decision: keep `PREDICTION_PASS_THRESHOLD` = 60; drop the "(to confirm)" text from
  `test-results` and `test-intro`. Two constants hold 60 today (backend and `EXAM_PASS_PERCENT`). **Open item:** tie the
  frontend to one source (owner or S13 decides; gates S13).
- **Quick test: a new authored 10-question set, 2026-12-31.** Owner decision. S6 is a content story; the set is authored
  and seeded, not generated.
- **Exam items get a nullable `topic`; untagged shows "Unsorted", 2026-12-31.** Owner decision. Additive migration;
  `null` for every existing row. **Open item:** topic backfill source (content owner; gates S13 tags only, not S4).
- **Guest HSK goal on device; guest quick-test marks on device, 2026-12-31.** Owner decisions. Signed-in goal in
  `HskGoal`; guest goal and guest marks in device storage, lost if the device storage is cleared.
- **Writing falls back to self-grade where stroke data is missing, 2026-12-31.** Owner decision. Stroke check runs only
  for characters that have stroke data; the rest self-grade. **Open item:** stroke coverage for the 102-character list
  (owner/content; gates the S11 check path; the self-grade fallback covers the gap).
- **Writing canvas has no spine component, 2026-12-31.** Owner decision: a temporary local canvas in the
  writing-practice feature, registered in the component registry (`.github/component-registry.json`); a spine issue is
  logged to replace it. Used by `write` and `write-result`.
- **AppTopBar has no timer slot, 2026-12-31.** Owner decision: temporary local timer placement, Focus-only region in
  the mock top bar; a spine issue is logged to switch later.
- **Design note approved as drafted, 2026-12-31.** Owner decision. Level picker is `RadioGroup` (not `FilterChip`). See
  the design note below.
- **Defect fixes, 2026-12-31.** Owner decisions: (a) the `hsk-new` empty state uses spine `Empty`; (b) the "(to confirm)"
  pass-mark text is dropped; (c) "Report" is deferred to epic 57; (d) the `test-leave` dialog uses the spine `Modal`
  role.
- **HSK goal storage and guest path, 2026-12-31.** Owner decision: guests use device storage, signed-in learners use
  `HskGoal` (S2). The goal sets the default reading level (54 carry-in, S9).
- **Progress "Write" count is HSK level 1 only, 74 of 102, 2026-12-31.** Owner decision (answer to the question on the
  Progress "Write" count): Progress "Write" counts only the flagged writing-list characters that are also HSK level 1,
  74 of the 102 (72 original plus 茶 and 喝). The 28 level-2-only characters stay out of the Write count. This keeps
  epic 53's definition of Write as level 1. Applied to story 55-1 (AC and status text).
- **Run approvals, 2026-12-31.** Owner: commit per story, backend first, stop before the PR. Epic close and PR are not
  part of this run.
- **Open item: stale-data copy and expiry for `hsk-resume` and `quick-result`.** Owner / product (design copy). Gates
  S8 and S14 copy only.
- **Frame-to-text check, 2026-12-31 (plan check 4).** Three frame facts differ from the text and are settled above:
  the pass-mark text (dropped), the `hsk-new` empty copy (spine `Empty`), and the `hsk-guest` frame, which shows the
  Focus first-run overlay ("First run start") over the HSK page. Owner to confirm the overlay stays on this screen
  (owner, gates S8).
- **Owner answers recorded, 2027-01-01.** Owner decisions closing the open items above:
  - Spine issues filed: `coji831/spine#26` (handwriting canvas, `TraceOverlay`) and `coji831/spine#27` (timer slot in `AppTopBar`). `coji831/spine#25` (RadioGroup option sizing) was already filed.
  - Exam pool counts: local `app_test` counts are sufficient; the real-database pre-merge count is not required.
  - "Can't listen now": approved as built (switches the same listening item to its text prompt; the text fallback reveals the word).
  - Grammar-by-level filter: approved as built with chips, not `RadioGroup`.
  - `EXAM_PASS_PERCENT` and `PREDICTION_PASS_THRESHOLD`: both 60, approved as built, left untied.
  - Shared Neon database used by story 55-1's first run: accepted; the database may be reset; no further action.
  - Node 26 here versus CI on 24: accepted.
  - The audit findings (frontend-audit HIGH and MEDIUM items, backend-audit partial) are unchanged: the owner did not respond to them in this answer.

## Fixes after the audit (2027-01-01)

An audit of the built screens against the wireframes found faults that the close checks had passed. Fixed on this branch:

- Writing checks real strokes; mock listening answers are meanings, without dictionary notation.
- The HSK, quick test, mock, results, grammar and past-exam screens follow their frames; each past mock has "See results".
- The quick test can be undone from Progress; the audit seed gives a learner an HSK goal and a quick-test record.
- `GET /v1/progress/level-totals` and `GET /v1/quick-test/last` are new.
- The screen check now covers all 14 frames of this epic (`EPIC=55 npm run e2e:screens`).
- The level picker is the frame's pick buttons (a native radio group) in place of spine `RadioGroup`.

## Design note (UI epics only)

Component sets per surface are in each UI story doc under "Screens". Shared rules:

- Level picker: `RadioGroup`, levels 1 and 2 (`hsk`, `hsk-guest`).
- Empty and not-yet-started states: spine `Empty` (`hsk-new`).
- Dialogs: `test-leave` uses the spine `Modal` role; focus returns to the trigger on "Keep going".
- Timer: temporary local placement in the mock top bar, Focus-only region (`test-question`).
- Writing canvas: temporary local component (`write`, `write-result`); self-grade path when stroke data is missing.
- States per screen: default, loading, empty, error, and where a frame exists, guest, new, expired. A state without a
  frame is listed as an open item, not designed here.
- Spine token and component names are checked against the spine MCP at build (`suggest_component`,
  `validate_snippet`); no name in this note is copied from a local file.

---

Back to the roadmap: [Epics 50–58](../../planning/epics-50-58.md)
