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
      <Alert tone="info" title="Nothing taken yet">
        <p className="font-sm m-0">A mock exam or a quiz appears here once it is finished.</p>
      </Alert>
      <ExamsActions />
    </>
  );
}

export function ExamsLoadingView() {
  return (
    <div className="flex-col gap-md" role="status" aria-label="Loading past exams">
      <Skeleton variant="card" height="120px" />
      <Skeleton variant="card" height="120px" />
    </div>
  );
}

export function ExamsErrorView({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return (
    <Alert
      tone="error"
      title={offline ? "You are offline" : "Your past exams could not be loaded"}
      action={offline ? undefined : { label: "Try again", onClick: onRetry }}
    >
      <p className="font-sm m-0">
        {offline
          ? "Past exams load again when you are back online."
          : "No results are shown, so none can be wrong."}
      </p>
    </Alert>
  );
}

export function ExamsExpiredView() {
  const navigate = useNavigate();
  return (
    <Alert tone="warn" title="Your session ended">
      <p className="font-sm m-0">Sign in again to see your past exams.</p>
      <div className="mt-sm">
        <Button variant="primary" onClick={() => navigate(login_page)}>
          Sign in
        </Button>
      </div>
    </Alert>
  );
}
