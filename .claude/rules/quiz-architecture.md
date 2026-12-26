---
description: "Use when creating or modifying quiz modes, quiz strategies, quiz pages, or quiz routing. Covers strategy pattern compliance, routing conventions, and component reuse rules."
paths:
  - "**/quiz/**/*.ts"
  - "**/quiz/**/*.tsx"
  - "**/pages/practices/**/*.tsx"
  - "**/router/Router.tsx"
  - "**/shared/constants/paths.ts"
---

# Quiz System Architecture Rules

## Rule

ALL quiz modes MUST follow the established **Quiz Strategy Pattern**. Never build standalone quiz pages.

## Pattern: Strategy-Based Quiz Architecture

The quiz system uses a strategy pattern. Every quiz mode is a `QuizStrategy` implementation that plugs into:

```
QuizPage (?type=) → QuizSessionPage → useQuizEngine → quizSessionStore → QuizRouter → QuestionView/FeedbackView/QuizResults
```

### Adding a New Quiz Mode

1. **Add the id** — Add the new type string to `QUIZ_TYPE_IDS` in `shared/constants/quizTypes.ts` and to `StrategyType` in `features/quiz/types/engine.ts`
2. **Create strategy** — New file in `features/quiz/engine/strategies/<Name>Strategy.ts` implementing `QuizStrategy` interface
3. **Register strategy** — Add to the typed `STRATEGIES` map in `features/quiz/engine/strategies/quizStrategyRegistry.ts`
4. **Name its question view** — Add the type to `QUESTION_VIEWS` in `features/quiz/components/questionViews.ts`; for a custom input view, create the component in `features/quiz/components/<name>/`
5. **Route via query param** — Use `?type=<strategy-type>` via existing `QuizPage.tsx`

### Routing Conventions

- ✅ DO use `?type=` query param: `/test/quiz?type=ime-simulator`
- ✅ DO navigate as `takeQuiz` in `features/quiz/hooks/useQuizCard.ts` does: `navigate(withSearchParams(test_quiz, { type }))`
- ❌ DON'T create standalone routes like `/test/quiz/ime-simulator`
- ❌ DON'T create standalone quiz page components

### Data Sources

- ✅ DO use `quizService.fetchQuestions(type, count)` to get questions from the backend API
- ✅ DO let the backend strategy generate questions from the database (Prisma)
- ❌ DON'T hardcode question data in frontend services
- ❌ DON'T embed character/word data in frontend code

### Component Reuse

Always reuse these existing quiz components instead of reimplementing: `Timer` (countdown display), `QuizProgressBar` (progress bar), `QuizResults` (score/pass/fail screen), `FeedbackView` (answer feedback), `PhaseGateBadge` (pass/fail badge), `QuizRouter` (phase-based routing).

### Dynamic Values (Not Hardcoded)

The quiz system supports dynamic values per strategy:

- `QuizResults.tsx` — Reads `passThreshold` from the store's `strategyConfig`, fetched from the backend (NOT hardcoded 90%)
- `QuizSessionPage.tsx` — Renders dynamic header: `"Quiz: {strategy.label}"`
- `PhaseGateBadge` — Supports `unlockedPhase` prop for correct phase number on pass
- `Timer` — Reads the store's `timer`, which starts at `strategyConfig.timeLimitMinutes * 60`

## ✅ DO

```typescript
export const imeQuizStrategy: QuizStrategy = {
  type: "ime-simulator",
  generateQuestions() {
    return quizService.fetchQuestions("ime-simulator", 25);
  },
  evaluateAnswer(question, pinyin, tone) {
    /* NFKC comparison */
  },
};
```

## ❌ DON'T

```typescript
// features/radicals/components/IMESimulatorPage.tsx — ❌ Standalone page
// features/radicals/services/imeQuizService.ts — ❌ Hardcoded data
```

## File Location Rules

- Quiz pages → `pages/practices/` (only QuizPage, QuizSessionPage)

> Grading (tone/pinyin normalization) moved to `quiz-grading-normalization.md`.

---

**See also:** `frontend-input-handling.md` (timer edge cases in quiz) • `frontend-api-client.md` (service layer for quiz API calls) • `testing-standards.md` (test quiz strategies)
