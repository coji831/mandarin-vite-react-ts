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
      <p className="font-sm text-secondary m-0">Loading…</p>
    </div>
  );
}

export function ProgressGuestView() {
  const navigate = useNavigate();
  return (
    <>
      <Alert tone="info" title="Create an account to see your progress." />
      <div className="flex-col gap-sm">
        <Button variant="primary" className="w-full" onClick={() => navigate(register_page)}>
          Create account
        </Button>
        <Button variant="secondary" onClick={() => navigate(login_page)}>
          Sign in
        </Button>
      </div>
    </>
  );
}

export function ProgressEmptyView() {
  const navigate = useNavigate();
  return (
    <>
      <Alert tone="info" title="Nothing yet">
        <p className="font-sm m-0">Finish one session to see progress here.</p>
      </Alert>
      <Button variant="primary" className="w-full" onClick={() => navigate(session_page)}>
        Start
      </Button>
    </>
  );
}

/** A failed read says so and shows no numbers. Offline has no retry: the page loads again when the device is back. */
export function ProgressErrorView({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return (
    <>
      <Alert tone="error" title="Could not load">
        <p className="font-sm m-0">
          {offline
            ? "You are offline. Progress loads when you are back online."
            : "Your progress could not be loaded."}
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

export function ProgressExpiredView() {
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
