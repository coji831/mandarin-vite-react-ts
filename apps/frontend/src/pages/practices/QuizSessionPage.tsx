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
 *
 * Epic 38 / Story 38-7: on the fast_casual track the question phases carry the
 * audio-first answer window (`AudioWindowCue`); expiry submits an empty answer so
 * the feedback step reveals it, never auto-advancing. Loading / empty / error
 * use the audio-first state surface on that track only.
 */

import { useState } from "react";
import {
  useQuizSessionStore,
  useQuizEngine,
  QuizRouter,
  Timer,
  QuizProgressBar,
  RADICAL_GLYPH_CATEGORY,
} from "../../features/quiz";
import { getStrategy } from "features/quiz";
import { useHanzi } from "shared/hooks";
import { LoadingScreen, PageHeader, PageShell, PageStack } from "shared/components";
import {
  AudioFirstHostNotes,
  AudioFirstStateView,
  AudioWindowCue,
  WINDOW_EXPIRED_ANNOUNCEMENT,
  resolveWindowConfig,
  useAudioFirstTrack,
} from "features/audio-first";

import type { StrategyType } from "../../features/quiz/types";

type QuizSessionPageProps = {
  strategyType: StrategyType;
  /** Passage id for passage-based quizzes (`comprehension`, Story 35-12). */
  passageId?: string | null;
};

/** Full quiz session orchestrator with header, content, and progress bar */
export function QuizSessionPage({ strategyType, passageId = null }: QuizSessionPageProps) {
  useQuizEngine(strategyType, passageId);
  const { text } = useHanzi();

  const strategy = getStrategy(strategyType);
  const strategyConfig = useQuizSessionStore((s) => s.strategyConfig);
  const phase = useQuizSessionStore((s) => s.phase);
  const score = useQuizSessionStore((s) => s.score);
  const totalQuestions = useQuizSessionStore((s) => s.questions.length);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const announcement = useQuizSessionStore((s) => s.announcement);
  const question = useQuizSessionStore((s) => s.questions[s.currentIndex]);
  const error = useQuizSessionStore((s) => s.error);
  const retry = useQuizSessionStore((s) => s.retry);
  const submitAnswer = useQuizSessionStore((s) => s.submitAnswer);
  const { isFastCasual, isLoading: trackLoading } = useAudioFirstTrack();
  // Index of the question whose window expired; the host's persistent live region
  // speaks it, because the cue unmounts on the FEEDBACK phase.
  const [expiredIndex, setExpiredIndex] = useState<number | null>(null);

  // Loading state: while the track is unknown, show the audio-first skeleton
  // rather than flashing the generic loader first.
  if (phase === "LOADING" && (isFastCasual || trackLoading)) {
    return (
      <PageShell archetype="detail">
        <PageStack size="default">
          <AudioFirstStateView state="loading" />
        </PageStack>
      </PageShell>
    );
  }
  if (phase === "LOADING") {
    return <LoadingScreen message="Loading quiz..." />;
  }

  if (isFastCasual && (phase === "ERROR" || totalQuestions === 0)) {
    return (
      <PageShell archetype="detail">
        <PageStack size="default">
          {phase === "ERROR" ? (
            <AudioFirstStateView
              state="error"
              message={error ?? undefined}
              onRetry={() => void retry()}
            />
          ) : (
            <AudioFirstStateView state="empty" />
          )}
        </PageStack>
      </PageShell>
    );
  }

  const windowConfig = resolveWindowConfig();
  const showWindow =
    isFastCasual && (phase === "QUESTION" || phase === "INPUT") && Boolean(question?.character);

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
          {text(announcement)}
        </p>

        {isFastCasual ? (
          <AudioFirstHostNotes
            announcement={expiredIndex === currentIndex ? WINDOW_EXPIRED_ANNOUNCEMENT : ""}
            showOffline={false}
          />
        ) : null}

        <PageHeader
          title={strategy ? `Quiz: ${strategy.label}` : "Quiz"}
          description={
            isQuestionPhase ? `Question ${currentIndex + 1} of ${totalQuestions}` : undefined
          }
        >
          <Timer />
        </PageHeader>

        {showWindow && question?.character ? (
          <AudioWindowCue
            key={currentIndex}
            text={question.character}
            isRadical={question.category === RADICAL_GLYPH_CATEGORY}
            windowMs={windowConfig.windowMs}
            replayAllowed={windowConfig.replayAllowed}
            enabled
            onExpire={() => {
              setExpiredIndex(currentIndex);
              void submitAnswer("", 0);
            }}
          />
        ) : null}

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
