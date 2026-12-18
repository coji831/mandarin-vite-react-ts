/**
 * QuizSessionPage.tsx
 * Phase 1 Gate Quiz — Orchestrator page
 *
 * Top-level page component for a strategy-based quiz session.
 * Renders header with title + timer, QuizRouter, and progress bar.
 *
 * Story 35-12: accepts the route's `passageId` and hands it to `useQuizEngine`
 * for passage-based quizzes (comprehension).
 *
 * Wireframe Section 4.6 layout.
 */

import {
  useQuizSessionStore,
  useQuizEngine,
  QuizRouter,
  Timer,
  QuizProgressBar,
} from "../../features/quiz";
import { getStrategy } from "features/quiz";
import { LoadingScreen, PageHeader, PageShell, PageStack } from "shared/components";

import type { StrategyType } from "../../features/quiz/types";

type QuizSessionPageProps = {
  strategyType: StrategyType;
  /** Passage id for passage-based quizzes (`comprehension`, Story 35-12). */
  passageId?: string | null;
};

/** Full quiz session orchestrator with header, content, and progress bar */
export function QuizSessionPage({ strategyType, passageId = null }: QuizSessionPageProps) {
  useQuizEngine(strategyType, passageId);

  const strategy = getStrategy(strategyType);
  const strategyConfig = useQuizSessionStore((s) => s.strategyConfig);
  const phase = useQuizSessionStore((s) => s.phase);
  const score = useQuizSessionStore((s) => s.score);
  const totalQuestions = useQuizSessionStore((s) => s.questions.length);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const announcement = useQuizSessionStore((s) => s.announcement);

  // Loading state
  if (phase === "LOADING") {
    return <LoadingScreen message="Loading quiz..." />;
  }

  const isQuestionPhase = phase === "QUESTION" || phase === "INPUT" || phase === "FEEDBACK";

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        {/*
          The session's ONE live region (§26.2.4). Mounted empty for the whole
          session — a region that mounts with its text is not reliably
          announced — and filled by the store on submit / advance / timer
          threshold / completion. The timer's per-second value never enters it.
        */}
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </p>

        <PageHeader
          title={strategy ? `Quiz: ${strategy.label}` : "Quiz"}
          description={
            isQuestionPhase ? `Question ${currentIndex + 1} of ${totalQuestions}` : undefined
          }
        >
          <Timer />
        </PageHeader>

        {/* Main content */}
        <QuizRouter />

        {/* Progress bar at bottom */}
        {isQuestionPhase && (
          <QuizProgressBar
            current={score}
            total={totalQuestions}
            passThreshold={strategyConfig?.passThreshold}
            isPractice={false}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
