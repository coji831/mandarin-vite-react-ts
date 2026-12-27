/**
 * QuizPage
 * Epic 15: Learning Retention - Quiz session page
 * Story 15.6: Quiz Container & State Management (original)
 * Story 15.8: Backend API Integration with optimistic UI
 * Story 15.9: Gamification & AI feedback integration
 * Story 15.11: Aligned with Epic 4 feature-based routing pattern
 * Phase 4 restructure: Moved from features/quiz/pages/ to pages/ orchestrator layer
 * Story 17.6: Removed QuizProvider — quiz state uses quizSessionStore directly
 * Story 18.6: Added audio-to-type quiz support via ?type=audio-to-type query param
 *              Phase 1 migration: routes to QuizSessionPage for registered strategies
 * Phase 2 cleanup: Removed old SRS quiz fallback (features/review dependency)
 * Story 22.4 follow-up (Issue 4): `?type=` is validated through `parse` against
 * the strategy registry (invalid → no session), via useSearchParamState.
 *
 * Rework (§7): `?type=` is the SESSION (detail / Focus, per pageChrome's
 * session-query rule). Without it this route is the `empty` / Browse entry
 * surface. Epic 50 Story 50-1 removed the practices hub, so the entry surface
 * now holds the hub's QuizCard: one button per assessment.
 *
 * Story 35-12: `?passageId=` is read for passage-based quizzes
 * (`type=comprehension`) and threaded to `QuizSessionPage`.
 */

import type { StrategyType } from "features/quiz";
import { getStrategy, QuizCard, useQuizCard } from "features/quiz";
import { SEARCH_PARAMS } from "shared/constants";
import { useSearchParamState } from "shared/hooks";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { QuizSessionPage } from "./QuizSessionPage";

export function QuizPage() {
  // Validate ?type= against the strategy registry — invalid/absent → null.
  const [quizType] = useSearchParamState<string | null>(SEARCH_PARAMS.type, {
    defaultValue: null,
    parse: (raw) => (raw && getStrategy(raw) ? raw : null),
  });
  // Story 35-12: comprehension is passage-based; the backend requires a
  // `passageId` on both the questions and attempt calls.
  const [passageId] = useSearchParamState<string | null>(SEARCH_PARAMS.passageId, {
    defaultValue: null,
    parse: (raw) => (raw && raw.trim() ? raw.trim() : null),
  });

  // Route to strategy-based quiz if type matches registry
  if (quizType) {
    return <QuizSessionPage strategyType={quizType as StrategyType} passageId={passageId} />;
  }

  return <QuizPicker />;
}

/** Entry surface: no quiz selected yet, so the learner picks one. */
function QuizPicker() {
  const { currentPhase, label, quizzes, takeQuiz, timeline } = useQuizCard();

  return (
    <PageShell archetype="empty">
      <PageStack size="default">
        <PageHeader title="Quiz" description="Pick a quiz for your phase." />
        <QuizCard
          currentPhase={currentPhase}
          label={label}
          quizzes={quizzes}
          takeQuiz={takeQuiz}
          timeline={timeline}
        />
      </PageStack>
    </PageShell>
  );
}
