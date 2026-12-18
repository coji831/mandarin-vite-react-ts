---
purpose: "Story 35-11 — Q8 comprehension typed question, server-side graded answer, P3→4 gate reachability and additive shared quiz fields"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-11: Q8 Comprehension — Typed Answer + Grading + P3→4 Reachability

**Status:** completed

## Requirement

**As a** backend engineer, **I want** at least one comprehension question typed and graded
server-side, **so that** a learner can pass P3 comprehension and reach P4.

`ComprehensionQuizStrategy` is multiple-choice only today; `GATE_THRESHOLDS` are 5 questions, 0.6 pass
and 0.9 known-word ratio (P9; D9).

### Acceptance criteria

- [x] 5 questions (`COMPREHENSION_QUIZ_QUESTION_COUNT = 5`) with ≥ 1 typed (`answerMode: "typed"`,
      `acceptedAnswers`), multiple-choice unchanged; a fallback typed prompt is built from the same
      sentence when the passage yields fewer usable sentences. _Verify: strategy tests._ — Typed
      question is the last slot (`comp-q-typed-4`); MC questions carry `answerMode: "choice"` with
      `choices`/`correctIndex` unchanged; generation is deterministic per passage (seeded shuffle) so
      `submitAnswer` can re-derive the same question by index; sentences without an extractable element
      fall back to a transcription prompt (`acceptedAnswers` = sentence + punctuation-stripped form);
      short passages still yield 5 questions.
- [x] Typed answers are graded server-side (NFKC + trim + collapse spaces, exact match against
      `acceptedAnswers`) and persisted in the existing columns (`pinyinInput`/`correctPinyin`, tones 0,
      `category = "comprehension"`, `correct`). _Verify: `QuizService` tests._ — Grading re-derives the
      question from the attempt's `passageId`; client-supplied `correctPinyin`/tones are ignored for a
      typed question (server persists `acceptedAnswers[0]` as `correctPinyin`, tones 0, category
      `"comprehension"`); MC comprehension keeps the legacy comparison path; missing passage fails
      closed. Matching is exact (case-sensitive) after NFKC + trim + collapse, documented in
      `utils/comprehension-answer.ts`.
- [x] Integration test: fixture known-word ratio ≥ 0.9 + passed P3 comprehension (≥ 0.6) →
      `phase4Unlocked: true` (AC8 backend half). _Verify: integration test._ — New
      `tests/integration/nest/comprehension-gate.test.ts`: level-1 coverage fixture + level-1
      passage, questions fetched with `passageId`, typed question answered with a bogus client
      `correctPinyin` (graded correct server-side), 5/5 completion → `/gates` `phase3To4Gate.passed`
      true and `/phase-gate` `phase3Passed` / `currentPhase: 4` / `phase4Unlocked: true`.
      `ProgressionService.updatePhaseGate` now sets `phase4Unlocked: true` when phase 3 passes.
- [x] `packages/shared-types` carries the additive quiz fields (`answerMode`, `acceptedAnswers`) in the
      existing quiz interfaces. _Verify: typecheck/build._ — `QuizQuestion` already carried both (35-1);
      `QuizAttemptAnswer` now carries the same optional `answerMode?: "choice" | "typed"` and
      `acceptedAnswers?: string[]`; package is type-only with no build script (backend/frontend
      typecheck + `npm run build` pass).

### Rules

- No new answer columns and no schema change for comprehension — reuse the existing
  `QuizAttemptAnswer` columns.
- Pass threshold unchanged (0.6); `GATE_THRESHOLDS` untouched.
- Backend strategy + shared types only; the FE comprehension view lands in 35-12.

## Verification

| Command                                                                                                                                                     | Result                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                           | Pass — `tsc --noEmit` exit 0                                                                                 |
| `npm test` (changed)                                                                                                                                        | Pass — backend 45 files / 636 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed tests |
| `npm run format:check:changed`                                                                                                                              | Pass — every changed file is formatted                                                                       |
| `npm run lint`                                                                                                                                              | Pass — 0 errors (30 pre-existing frontend warnings)                                                          |
| `npm run build`                                                                                                                                             | Pass — backend + frontend + shared-utils build (exit 0)                                                      |
| Targeted unit tests (`cd apps/backend && npx vitest run src/modules/quiz src/modules/progression src/nest/guards/__tests__/optional-auth-coverage.test.ts`) | Pass — 24 files / 282 tests (includes strategy, grading, controller, progression and guard-inventory suites) |
| Integration test (`cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/nest/comprehension-gate.test.ts`)              | Pass — 1 file / 1 test (DB-backed P3→4 gate reachability)                                                    |
| `npm run check:module-boundaries`                                                                                                                           | Pass — shared→features/modules clean; naming guard clean                                                     |
| `npm run check:doc-links`                                                                                                                                   | Pass — 788 files scanned, 127 current / 127 baseline, 0 new, 0 stale                                         |

## Status

- Commits: `feat(story-35-11): add typed comprehension question and server grading`.
- Landed: `ComprehensionQuizStrategy` emits 5 deterministic questions with a typed last-slot question
  (`answerMode: "typed"`, `acceptedAnswers`, element prompt or same-sentence transcription fallback);
  `QuizService.submitAnswer` re-derives the question from the attempt's `passageId` and grades typed
  answers server-side (NFKC + trim + collapse spaces, exact match) persisting the existing
  `QuizAttemptAnswer` columns with tones 0 and `category = "comprehension"`; `GET /v1/quiz/questions`
  accepts `passageId` for comprehension (400 `VALIDATION_ERROR` when missing) and OpenAPI documents it;
  `QuizRepository.findPassageById` loads the passage content for quiz generation/grading;
  `ProgressionService.updatePhaseGate` sets `phase4Unlocked: true` on a phase-3 pass; additive
  `answerMode`/`acceptedAnswers` on shared `QuizAttemptAnswer`; new strategy, normalization, grading,
  controller and DB-backed integration tests; guard-inventory citations updated.
- Not done / limitations: no FE rendering in this story (see 35-12). No schema change or migration; no
  changes to `GATE_THRESHOLDS` (0.6 / 0.9 / 5) or the 9 existing quiz formats. The comprehension
  questions route now requires `passageId`; the integration test skips when no test DB is reachable.
