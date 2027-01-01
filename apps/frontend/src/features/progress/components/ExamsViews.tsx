/**
 * @file features/progress/components/ExamsViews.tsx
 * @description The past-exams page's frames (Epic 53 / Story 53-4): the list, and the empty, loading, error, offline and
 *   ended-sign-in states. A Back row is on every frame; each past mock has "See results", which opens its stored sitting.
 */
import { useNavigate } from "react-router-dom";
import { Alert, Box } from "@coji831/spine-react";
import { Button, PageHeader, TitleWithBack } from "shared/components";
import {
  hsk_page,
  login_page,
  progress_page,
  test_quiz,
  test_results_sitting,
} from "shared/constants";
import type { ExamSitting, QuizAttemptRow } from "../types/studyHistory";
import { examPartName, formatHistoryDate, quizName } from "../utils/studyHistoryFormat";

export function ExamsTitleRow() {
  const navigate = useNavigate();
  return (
    <TitleWithBack onBack={() => navigate(progress_page)}>
      <PageHeader title="Quizzes and past exams" />
    </TitleWithBack>
  );
}

function ExamsActions() {
  const navigate = useNavigate();
  return (
    <div className="flex-col gap-sm">
      <Button variant="secondary" onClick={() => navigate(hsk_page)}>
        New mock exam
      </Button>
      <Button variant="secondary" onClick={() => navigate(test_quiz)}>
        Take a quiz
      </Button>
    </div>
  );
}

/** The rows, newest first: mock exams and quizzes. Each row carries its score of the maximum and its date. */
export function ExamsListView({
  exams,
  quizzes,
  now,
}: {
  exams: ExamSitting[];
  quizzes: QuizAttemptRow[];
  now: Date;
}) {
  const navigate = useNavigate();
  return (
    <>
      {exams.map((exam) => (
        <Box key={exam.sittingId} variant="card-elevated" className="flex-col gap-xs w-full">
          <p className="font-sm text-primary m-0">
            HSK {exam.level} mock · {exam.correct} of {exam.total}
          </p>
          <p className="font-sm text-secondary m-0">
            {exam.parts.map((part) => examPartName(part.part)).join(" and ")} ·{" "}
            {formatHistoryDate(exam.completedAt, now)}
          </p>
          <Button
            variant="secondary"
            aria-label={`See results: HSK ${exam.level} mock, ${formatHistoryDate(exam.completedAt, now)}`}
            onClick={() => navigate(test_results_sitting.replace(":sittingId", exam.sittingId))}
          >
            See results
          </Button>
        </Box>
      ))}
      {quizzes.map((quiz) => (
        <Box key={quiz.id} variant="card-elevated" className="flex-col gap-xs w-full">
          <p className="font-sm text-primary m-0">
            {quizName(quiz.quizType)} · {quiz.totalScore ?? 0} of {quiz.maxScore ?? 0}
          </p>
          {quiz.completedAt && (
            <p className="font-sm text-secondary m-0">{formatHistoryDate(quiz.completedAt, now)}</p>
          )}
        </Box>
      ))}
      <ExamsActions />
    </>
  );
}

export function ExamsEmptyView() {
  return (
    <>
      <Alert tone="neutral" title="No exams or quizzes yet." />
      <ExamsActions />
    </>
  );
}

export function ExamsLoadingView() {
  return (
    <div role="status" aria-label="Loading past exams">
      <Box variant="card-elevated" className="w-full">
        <p className="font-sm text-secondary m-0">Loading…</p>
      </Box>
    </div>
  );
}

/** A failed read shows no rows. Offline has no retry: the page loads again when the device is back. */
export function ExamsErrorView({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  if (offline) {
    return (
      <Alert tone="neutral" title="You are offline. Past exams load when you are back online." />
    );
  }
  return (
    <Alert tone="neutral" title="Your results could not be loaded.">
      <Button variant="primary" size="lg" className="w-full" onClick={onRetry}>
        Try again
      </Button>
    </Alert>
  );
}

export function ExamsExpiredView() {
  const navigate = useNavigate();
  return (
    <Alert tone="neutral" title="Sign in to see this again.">
      <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(login_page)}>
        Sign in
      </Button>
    </Alert>
  );
}
