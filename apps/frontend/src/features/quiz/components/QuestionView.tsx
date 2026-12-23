/**
 * QuestionView.tsx
 * Phase 1 Gate Quiz — Question display
 *
 * Renders the current question with the audio player and the answer input
 * (PinyinToneInput).
 *
 * The prompt glyph follows the active strategy's `promptGlyph` contract
 * (rework-proposal §7): "hide" means the Chinese character IS the answer for
 * that exercise, so printing it would leak it. The glyph still reaches
 * `AudioPlayer` — TTS needs it whether or not the learner may see it.
 *
 * Wireframe Section 4.6 top portion.
 */

import { useEffect, useRef } from "react";
import { useQuizSessionStore } from "../stores/quizSessionStore";
import { getStrategy } from "../engine/strategies";
import { Box } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import { AudioPlayer } from "./AudioPlayer";
import { AnswerInput } from "./AnswerInput";

/** Question display with audio, optional glyph, and input */
export function QuestionView() {
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const questions = useQuizSessionStore((s) => s.questions);
  const strategyType = useQuizSessionStore((s) => s.strategyType);
  const promptRef = useRef<HTMLHeadingElement>(null);
  const question = questions[currentIndex];
  const { text, lang } = useHanzi();

  // Entering a question moves focus to its prompt, so the QUESTION → FEEDBACK
  // swap never drops focus to <body> (WCAG 2.4.3).
  useEffect(() => {
    promptRef.current?.focus();
  }, [currentIndex]);

  if (!question) {
    return (
      <Box variant="dark" padding="md" className="quiz-question-empty">
        No question available
      </Box>
    );
  }

  // Strategy contract, not a per-view guess: an unknown strategy falls back to
  // showing the glyph (the historical behaviour) rather than silently hiding it.
  const showGlyph = getStrategy(strategyType)?.promptGlyph !== "hide";

  return (
    <Box variant="dark" padding="md" className="flex-col gap-md quiz-question">
      {/* Audio player — always receives the glyph for TTS */}
      <AudioPlayer audioKey={question.audioKey} character={question.character} />

      {/* Glyph (only when the strategy says it is the prompt) + meaning clue */}
      {(showGlyph && question.character) || question.meaning ? (
        <div className="quiz-question__character-display flex-col-center gap-xs text-center">
          {showGlyph && question.character && (
            <span lang={lang} className="quiz-question__character font-3xl fw-700">
              {text(question.character)}
            </span>
          )}
          {question.meaning && (
            <span className="quiz-question__meaning text-secondary font-md">
              ({question.meaning})
            </span>
          )}
        </div>
      ) : null}

      {/* Listen prompt */}
      <h2 ref={promptRef} tabIndex={-1} className="text-tertiary text-center font-sm m-0">
        Listen to the audio, then:
      </h2>

      {/* Answer input */}
      <AnswerInput />
    </Box>
  );
}
