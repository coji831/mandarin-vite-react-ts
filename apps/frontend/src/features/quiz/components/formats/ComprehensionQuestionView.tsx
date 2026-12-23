/**
 * ComprehensionQuestionView — Q8 `comprehension` (Epic 35 / Story 35-12, D9).
 *
 * A feature container registered under `comprehension` in `QUESTION_VIEWS`:
 *  - a choice question reuses `MultipleChoiceView` as-is (the strategy maps
 *    the wire `choices` into the `options`/`prompt` that view reads);
 *  - a typed question renders the prompt + labelled `Input` + Submit button.
 *
 * The graded state is the router-level `FeedbackView` (phase `FEEDBACK`); this
 * container never nests it. Typed correctness is server-graded — the store
 * replaces the optimistic verdict with the server's.
 *
 * Accessibility contract (mirrors the Epic 26 format views):
 *  - Enter submits, guarded against IME composition (`isComposingKey`);
 *  - Submit is `aria-disabled` until non-empty and while submitting, with an
 *    early return (never native `disabled`), so focus stays on the control;
 *  - the heading is the focus target on a question swap (`tabIndex={-1}`);
 *  - no local live region — `QuizSessionPage` owns the single `role="status"`.
 */
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Empty, Input, Spinner } from "@coji831/spine-react";
import { Button, Icon } from "shared/components";
import { practices_page } from "shared/constants";
import { useHanzi } from "shared/hooks";
import { useQuizSessionStore } from "../../stores/quizSessionStore";
import { MultipleChoiceView } from "../MultipleChoiceView";
import { isComposingKey } from "./keyGuard";
import "../Quiz.css";

const VIEW_LABEL = "Comprehension question";

export function ComprehensionQuestionView() {
  const navigate = useNavigate();
  const questions = useQuizSessionStore((s) => s.questions);
  const currentIndex = useQuizSessionStore((s) => s.currentIndex);
  const submitAnswer = useQuizSessionStore((s) => s.submitAnswer);
  const error = useQuizSessionStore((s) => s.error);
  const question = questions[currentIndex];

  const { text, answer: toGraded, lang } = useHanzi();

  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldId = useId();

  useEffect(() => {
    setAnswer("");
    setSubmitting(false);
    headingRef.current?.focus();
  }, [currentIndex, question?.id]);

  if (!question) {
    return (
      <Box variant="dark" padding="lg" className="quiz-question flex-col gap-md">
        <Empty
          icon={<Icon name="quiz" />}
          title="No comprehension questions yet"
          description="This passage has no comprehension questions available right now."
          action={
            <Button variant="secondary" onClick={() => navigate(practices_page)}>
              Back to Practices
            </Button>
          }
        />
      </Box>
    );
  }

  // Choice branch: reuse the existing zero-prop, store-connected view as-is.
  if (question.answerMode !== "typed") {
    return <MultipleChoiceView />;
  }

  const isLocked = submitting;
  const canCommit = answer.trim().length > 0 && !isLocked;
  const prompt = question.question ?? question.prompt ?? "Answer the comprehension question";
  const sentence = question.sentence ?? question.chinese ?? "";

  const commit = () => {
    if (!canCommit) return;
    setSubmitting(true);
    const expected =
      question.acceptedAnswers ?? (question.correctAnswer ? [question.correctAnswer] : []);
    void submitAnswer(toGraded(answer.trim(), expected), 0).finally(() => setSubmitting(false));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || isComposingKey(event)) return;
    event.preventDefault();
    commit();
  };

  return (
    <Box
      variant="dark"
      padding="lg"
      role="group"
      aria-label={VIEW_LABEL}
      aria-disabled={isLocked || undefined}
      aria-busy={submitting || undefined}
      className="quiz-question flex-col gap-md"
    >
      <h2 ref={headingRef} tabIndex={-1} className="font-lg fw-600 text-primary m-0">
        {text(prompt)}
      </h2>

      {sentence ? (
        <p lang={lang} className="font-md text-primary m-0 lh-normal">
          {text(sentence)}
        </p>
      ) : null}

      {error ? (
        <Alert
          tone="error"
          title="Could not submit your answer"
          action={{ label: "Try again", onClick: commit }}
        >
          {error}
        </Alert>
      ) : null}

      <Box className="flex-col gap-xs">
        <label className="font-sm fw-600 text-secondary" htmlFor={fieldId}>
          Your answer
        </label>
        <Input
          id={fieldId}
          value={answer}
          onChange={(event) => {
            if (isLocked) return;
            setAnswer(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type your answer"
          autoComplete="off"
          className="w-full"
          aria-disabled={isLocked || undefined}
        />
      </Box>

      <p className="font-sm text-muted m-0">
        {isLocked
          ? "Checking your answer..."
          : answer.trim()
            ? "Press Enter or Submit to check."
            : "Type your answer, then press Enter."}
      </p>

      <Box className="flex-align-center gap-sm flex-wrap">
        <Button variant="primary" aria-disabled={!canCommit} onClick={commit}>
          {submitting ? (
            <>
              <Spinner size="sm" hidden />
              Submitting...
            </>
          ) : (
            "Submit"
          )}
        </Button>
      </Box>
    </Box>
  );
}
