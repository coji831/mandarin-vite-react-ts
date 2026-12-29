/**
 * @file features/progress/components/ProgressViews.tsx
 * @description The Progress page's frames (Epic 53 / Story 53-3): the summary, and the loading, guest, empty, error and
 *   ended-sign-in states. Copy and controls follow the wireframe frames. A count is only ever drawn from a loaded summary.
 */
import { useNavigate } from "react-router-dom";
import type { ProgressSummary } from "@mandarin/shared-types";
import { Alert, Box, Skeleton } from "@coji831/spine-react";
import { Button } from "shared/components";
import {
  hsk_page,
  login_page,
  progress_exams_page,
  register_page,
  session_page,
} from "shared/constants";

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** The skill and week cards of a loaded summary. Zeros are real zeros; the two unmeasured skills say so. */
export function ProgressSummaryView({ summary }: { summary: ProgressSummary }) {
  const navigate = useNavigate();
  return (
    <>
      <Box variant="card-elevated" className="flex-col gap-xs w-full">
        <p className="font-sm text-primary m-0">HSK 1, of {summary.words.total} words:</p>
        <p className="font-sm text-secondary m-0">Read {summary.words.read}</p>
        <p className="font-sm text-secondary m-0">Hear and Say not counted yet</p>
        <p className="font-sm text-secondary m-0">
          Write {summary.characters.write} of {summary.characters.total} writing-list characters
        </p>
      </Box>
      <Box variant="card-elevated" className="flex-col gap-xs w-full">
        <p className="font-sm text-primary m-0">
          This week: {summary.week.days} {plural(summary.week.days, "day", "days")},{" "}
          {summary.week.reviews} {plural(summary.week.reviews, "review", "reviews")}
        </p>
      </Box>
      <div className="flex-col gap-sm">
        <Button variant="secondary" onClick={() => navigate(progress_exams_page)}>
          Quizzes and past exams
        </Button>
        <Button variant="secondary" onClick={() => navigate(hsk_page)}>
          HSK level view
        </Button>
      </div>
    </>
  );
}

export function ProgressLoadingView() {
  return (
    <div className="flex-col gap-md" role="status" aria-label="Loading progress">
      <Skeleton variant="card" height="160px" />
      <Skeleton variant="card" height="120px" />
    </div>
  );
}

export function ProgressGuestView() {
  const navigate = useNavigate();
  return (
    <Alert tone="info" title="Create an account to see your progress">
      <p className="font-sm m-0">Your study is counted once you are signed in.</p>
      <div className="flex-col gap-sm mt-sm">
        <Button variant="primary" onClick={() => navigate(register_page)}>
          Create account
        </Button>
        <Button variant="secondary" onClick={() => navigate(login_page)}>
          Sign in
        </Button>
      </div>
    </Alert>
  );
}

export function ProgressEmptyView() {
  const navigate = useNavigate();
  return (
    <Alert tone="info" title="Nothing studied yet">
      <p className="font-sm m-0">Finish a session and your counts appear here.</p>
      <div className="mt-sm">
        <Button variant="primary" onClick={() => navigate(session_page)}>
          Start
        </Button>
      </div>
    </Alert>
  );
}

export function ProgressErrorView({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return (
    <Alert
      tone="error"
      title={offline ? "You are offline" : "Your progress could not be loaded"}
      action={offline ? undefined : { label: "Try again", onClick: onRetry }}
    >
      <p className="font-sm m-0">
        {offline
          ? "Progress loads again when you are back online."
          : "No numbers are shown, so none can be wrong."}
      </p>
    </Alert>
  );
}

export function ProgressExpiredView() {
  const navigate = useNavigate();
  return (
    <Alert tone="warn" title="Your session ended">
      <p className="font-sm m-0">Sign in again to see your progress.</p>
      <div className="mt-sm">
        <Button variant="primary" onClick={() => navigate(login_page)}>
          Sign in
        </Button>
      </div>
    </Alert>
  );
}
