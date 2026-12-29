/**
 * @file features/progress/components/ExamsViews.tsx
 * @description The past-exams page's frames (Epic 53 / Story 53-4): the list, and the empty, loading, error, offline and
 *   ended-sign-in states. A Back row is on every frame; no "See results" control is drawn, because only level, part and
 *   score are stored.
 */
import { useNavigate } from "react-router-dom";
import { Alert, Box, Skeleton } from "@coji831/spine-react";
import { Button, PageHeader } from "shared/components";
import { hsk_page, login_page, progress_page, test_quiz } from "shared/constants";
import type { ExamAttemptRow, QuizAttemptRow } from "../types/studyHistory";
import { examPartName, formatHistoryDate, quizName } from "../utils/studyHistoryFormat";

export function ExamsTitleRow() {
  const navigate = useNavigate();
  return (
    <div className="flex-col gap-sm">
      <Button variant="secondary" onClick={() => navigate(progress_page)}>
        Back
      </Button>
      <PageHeader title="Quizzes and past exams" />
    </div>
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
  exams: ExamAttemptRow[];
  quizzes: QuizAttemptRow[];
  now: Date;
}) {
  return (
    <>
      {exams.map((exam) => (
        <Box key={exam.id} variant="card-elevated" className="flex-col gap-xs w-full">
          <p className="font-sm text-primary m-0">
            HSK {exam.level} mock · {exam.score} of {exam.total}
          </p>
          <p className="font-sm text-secondary m-0">
            {examPartName(exam.part)} · {formatHistoryDate(exam.completedAt, now)}
          </p>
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
      <Alert tone="info" title="No exams or quizzes yet." />
      <ExamsActions />
    </>
  );
}

export function ExamsLoadingView() {
  return (
    <div className="flex-col gap-md" role="status" aria-label="Loading past exams">
      <Skeleton variant="card" height="120px" />
      <Skeleton variant="card" height="120px" />
      <p className="font-sm text-secondary m-0">Loading…</p>
    </div>
  );
}

/** A failed read shows no rows. Offline has no retry: the page loads again when the device is back. */
export function ExamsErrorView({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return (
    <>
      <Alert tone="error" title="Could not load">
        <p className="font-sm m-0">
          {offline
            ? "You are offline. Past exams load when you are back online."
            : "Your results could not be loaded."}
        </p>
      </Alert>
      {!offline && (
        <Button variant="primary" className="w-full" onClick={onRetry}>
          Try again
        </Button>
      )}
    </>
  );
}

export function ExamsExpiredView() {
  const navigate = useNavigate();
  return (
    <>
      <Alert tone="warn" title="Sign-in ended">
        <p className="font-sm m-0">Sign in to see this again.</p>
      </Alert>
      <Button variant="primary" className="w-full" onClick={() => navigate(login_page)}>
        Sign in
      </Button>
    </>
  );
}
