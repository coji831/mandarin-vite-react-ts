---
purpose: "Epic 55 plan pack: HSK goal and HSK page, writing from memory, mock exam, quick test and grammar by level"
status: planned
last-verified: 2026-12-31
type: planning
---

# Epic 55: HSK and writing

**Status:** planned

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
  喝. Progress "Write" (`apps/backend/src/modules/progress/repositories/ProgressSummaryRepository.ts`) counts the same
  list. Consumers: `write`, `write-result`, `hsk`, `apps/backend/src/modules/review` handwriting rating.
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
      with `EPIC=55`).
- [ ] AC2: writing practice picks from the official list of the level, checks strokes, and counts the same list as
      Progress (verify: S1 test that Progress and the writing list read the same 102 characters; S11 check path).
- [ ] AC3: a mock exam can be left only after a confirm, and its results by part offer to study the misses (verify:
      `test-leave` and `test-results` frames in the screen check).
- [ ] AC4: the quick test marks known words and the learner can undo that in Progress (verify: S6 undo test; S14 frame).
- [ ] AC5: grammar patterns are listed by level (verify: `GET /v1/grammar/patterns?hskLevel=1` returns only level 1).

## Deferrals

- "Report" on `write` -> epic 57 (the report screens; the frame keeps the control, its destination is deferred).
- Speaking screens and the speaking log -> epic 56.
- Library and report screens -> epic 57.

## Launch preconditions

- **Exam pool counts per level and part (OPERATING):** the owner runs the count query against the local and production
  database before S4 merges; S4's pool guard errors when a level has fewer than the contract requires.
- **Quick test content (OPERATING):** the content owner publishes the 10-question set before S14 merges.

## Verification (at close)

| Gate    | Command                                                             | Result                          |
| ------- | ------------------------------------------------------------------- | ------------------------------- |
| Tier 2  | `quality-gates` Tier 2                                              | <pass, or the key failure line> |
| Screens | `npm run e2e:screens --workspace=@mandarin/frontend` with `EPIC=55` | <pass, or the key failure line> |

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
