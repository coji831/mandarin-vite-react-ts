/**
 * FeedbackView.tsx
 * Phase 1 Gate Quiz — Feedback display
 *
 * Shows the result of the user's last answer: correct/incorrect badge,
 * answer comparison, description, and actions (Play Again + Next).
 *
 * For IME Simulator strategy, shows character-focused feedback instead.
 *
 * Rework (§7 close-out): the verdict is stated ONCE — the badge carries
 * "Correct"/"Incorrect" and the explanation beneath it only explains (it used to
 * repeat "❌ Incorrect." inside the sentence). The actions keep exactly ONE
 * primary: `Next Question` is the learner's way on, so `Play Again` is the ghost
 * beside it (it was a second filled button). The verdict marks are the shared
 * `Icon`, not emoji (ADR-010 / Q8).
 *
 * Wireframe Section 4.6 bottom portion.
 */

import { useEffect, useRef } from "react";
import { useQuizSessionStore } from "../stores/quizSessionStore";
import { AudioPlayer } from "./AudioPlayer";
import {
  AUTHORED_ANNOUNCEMENT_STRATEGIES,
  RADICAL_GLYPH_CATEGORY,
  SELECT_ONE_STRATEGIES,
} from "../engine/constants";
import { Box } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import { useHanzi } from "shared/hooks";

/** Tone descriptions for feedback text */
const TONE_DESCS: Record<number, string> = {
  1: "high level",
  2: "rising",
  3: "low dipping",
  4: "falling",
  0: "neutral",
};

/**
 * Formats whose answer is not a pinyin+tone pair are named by the two shared
 * sets in `engine/constants.ts` (`AUTHORED_ANNOUNCEMENT_STRATEGIES` for the
 * Epic 26 practice formats, `SELECT_ONE_STRATEGIES` for the choose-one ones), so
 * there is no second list here to drift.
 */

/** Shared card wrapper with correct/incorrect badge */
function FeedbackCard({ correct, children }: { correct: boolean; children: React.ReactNode }) {
  const verdictRef = useRef<HTMLHeadingElement>(null);

  // FEEDBACK replaces the question surface, so focus must land on the new
  // content rather than falling to <body> (WCAG 2.4.3). The heading — not the
  // "Next Question" button — takes it: an action is never autofocused.
  useEffect(() => {
    verdictRef.current?.focus();
  }, []);

  return (
    <Box
      variant={correct ? "pass" : "fail"}
      padding="md"
      className="quiz-feedback__card flex-col gap-md"
    >
      <Box
        className={`quiz-feedback__badge fw-700 flex-center gap-xs font-md p-xs radius-pill text-white self-start ${correct ? "bg-success-bg" : "bg-error-bg"}`}
      >
        <Icon name={correct ? "check" : "cross"} size={16} aria-hidden />
        <h2 ref={verdictRef} tabIndex={-1} className="font-md m-0">
          {correct ? "Correct" : "Incorrect"}
        </h2>
      </Box>
      {children}
    </Box>
  );
}

/** Feedback display with answer comparison */
export function FeedbackView() {
  const answers = useQuizSessionStore((s) => s.answers);
  const questions = useQuizSessionStore((s) => s.questions);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const strategyType = useQuizSessionStore((s) => s.strategyType);
  const nextQuestion = useQuizSessionStore((s) => s.nextQuestion);
  const { text, radical, lang } = useHanzi();

  const lastAnswer = answers.length > 0 ? answers[answers.length - 1] : null;
  const question = questions[currentIndex];

  if (!lastAnswer || !question) {
    return (
      <Box variant="dark" padding="md">
        No feedback available
      </Box>
    );
  }

  // ── IME Simulator: character-focused feedback ──
  if (strategyType === "ime-simulator") {
    const phoneticHint = lastAnswer.phoneticHint;

    return (
      <FeedbackCard correct={lastAnswer.correct}>
        <p lang={lang} className="ime-quiz-feedback__char font-3xl fw-700 m-0">
          {text(question.character ?? "")}
        </p>
        <p className="ime-quiz-feedback__detail font-md text-secondary m-0">
          {question.displayPinyin ?? question.correctPinyin}
          {question.meaning ? ` \u2014 ${question.meaning}` : ""}
        </p>

        {/* Phonetic hint — shown only after wrong answer */}
        {!lastAnswer.correct && (
          <div className="ime-quiz-feedback__hint flex-col gap-xs mt-sm p-sm radius-md bg-surface-dark">
            {phoneticHint ? (
              <p className="font-sm text-secondary m-0 lh-normal">
                <strong>Hint:</strong> This character contains phonetic component{" "}
                <strong lang={lang}>{radical(phoneticHint.glyph)}</strong> (pinyin:{" "}
                <strong>{phoneticHint.pinyin}</strong>, meaning:{" "}
                <strong>{phoneticHint.meaning}</strong>). Try to connect the sound!
              </p>
            ) : (
              <p className="font-sm text-secondary m-0 lh-normal">
                <strong>Hint:</strong> This character doesn&apos;t have a phonetic component — try
                memorizing it by its visual structure.
              </p>
            )}
          </div>
        )}

        <Button variant="primary" onClick={nextQuestion}>
          Next Question \u2192
        </Button>
      </FeedbackCard>
    );
  }

  // ── Practice formats (Epic 26) ──
  // A token, an ordered sentence or a typed line is not a pinyin+tone pair, so
  // the comparison below would be nonsense. The badge states the verdict once;
  // these lines state only the facts, and the strategy's `feedback` sentence is
  // what the session announces.
  if (AUTHORED_ANNOUNCEMENT_STRATEGIES.has(strategyType)) {
    const detail =
      strategyType === "tone-judgment"
        ? `It is a ${TONE_DESCS[lastAnswer.correctTone] ?? "unknown"} tone.`
        : lastAnswer.correct
          ? null
          : strategyType === "cloze" || strategyType === "comprehension"
            ? `The answer is ${text(lastAnswer.correctPinyin)}.`
            : strategyType === "sentence-building"
              ? `The correct order is ${text(lastAnswer.correctPinyin)}.`
              : `It was ${text(lastAnswer.correctPinyin)}.`;

    return (
      <FeedbackCard correct={lastAnswer.correct}>
        <p className="text-secondary font-md m-0">
          You answered: {text(lastAnswer.userPinyin) || "(nothing)"}
          {strategyType === "tone-judgment"
            ? ` (${TONE_DESCS[lastAnswer.userTone] ?? "unknown"} tone)`
            : ""}
        </p>
        {detail && <p className="font-md text-success fw-600 m-0">{detail}</p>}
        <Button variant="primary" className="quiz-feedback__next-btn" onClick={nextQuestion}>
          Next Question →
        </Button>
      </FeedbackCard>
    );
  }

  // ── Choose-one feedback (radical gate) ──
  if (SELECT_ONE_STRATEGIES.has(strategyType)) {
    const feedbackText = question.category === RADICAL_GLYPH_CATEGORY ? radical : text;
    return (
      <FeedbackCard correct={lastAnswer.correct}>
        <p className="text-secondary font-md m-0">{feedbackText(lastAnswer.feedback)}</p>
        <Button variant="primary" className="quiz-feedback__next-btn" onClick={nextQuestion}>
          Next Question →
        </Button>
      </FeedbackCard>
    );
  }

  // ── Standard pinyin+tone feedback ──
  return (
    <FeedbackCard correct={lastAnswer.correct}>
      {/* Answer comparison */}
      <div className="flex-center gap-lg flex-wrap">
        <div className="text-secondary font-md">
          Your answer: {lastAnswer.userPinyin} ({TONE_DESCS[lastAnswer.userTone] ?? "unknown"})
        </div>
        {!lastAnswer.correct && (
          <div className="font-md text-success fw-600">
            Correct: {lastAnswer.correctPinyin} ({TONE_DESCS[lastAnswer.correctTone] ?? "unknown"})
          </div>
        )}
      </div>

      {/* Description (when incorrect) — the badge already said "Incorrect". */}
      {!lastAnswer.correct && (
        <p className="quiz-feedback__comparison text-tertiary font-md font-italic">
          The audio was &ldquo;{question.displayPinyin || question.correctPinyin}
          &rdquo; ({TONE_DESCS[lastAnswer.correctTone] ?? "unknown"}).
        </p>
      )}

      {/* Actions */}
      <Box
        variant="divider"
        className="quiz-feedback__divider flex-center flex-between gap-md"
        padding="sm"
      >
        <AudioPlayer
          audioKey={question.audioKey}
          character={question.character}
          label="Play Again"
          variant="ghost"
        />
        <Button variant="primary" className="quiz-feedback__next-btn" onClick={nextQuestion}>
          Next Question &rarr;
        </Button>
      </Box>
    </FeedbackCard>
  );
}
