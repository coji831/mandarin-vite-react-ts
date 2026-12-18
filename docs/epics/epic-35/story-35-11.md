---
purpose: "Story 35-11 — Q8 comprehension typed question, server-side graded answer, P3→4 gate reachability and additive shared quiz fields"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-11: Q8 Comprehension — Typed Answer + Grading + P3→4 Reachability

**Status:** planned

## Requirement

**As a** backend engineer, **I want** at least one comprehension question typed and graded
server-side, **so that** a learner can pass P3 comprehension and reach P4.

`ComprehensionQuizStrategy` is multiple-choice only today; `GATE_THRESHOLDS` are 5 questions, 0.6 pass
and 0.9 known-word ratio (P9; D9).

### Acceptance criteria

- [ ] 5 questions (`COMPREHENSION_QUIZ_QUESTION_COUNT = 5`) with ≥ 1 typed (`answerMode: "typed"`,
      `acceptedAnswers`), multiple-choice unchanged; a fallback typed prompt is built from the same
      sentence when the passage yields fewer usable sentences. _Verify: strategy tests._
- [ ] Typed answers are graded server-side (NFKC + trim + collapse spaces, exact match against
      `acceptedAnswers`) and persisted in the existing columns (`pinyinInput`/`correctPinyin`, tones 0,
      `category = "comprehension"`, `correct`). _Verify: `QuizService` tests._
- [ ] Integration test: fixture known-word ratio ≥ 0.9 + passed P3 comprehension (≥ 0.6) →
      `phase4Unlocked: true` (AC8 backend half). _Verify: integration test._
- [ ] `packages/shared-types` carries the additive quiz fields (`answerMode`, `acceptedAnswers`) in the
      existing quiz interfaces. _Verify: typecheck/build._

### Rules

- No new answer columns and no schema change for comprehension — reuse the existing
  `QuizAttemptAnswer` columns.
- Pass threshold unchanged (0.6); `GATE_THRESHOLDS` untouched.
- Backend strategy + shared types only; the FE comprehension view lands in 35-12.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: no FE rendering in this story; see 35-12.
