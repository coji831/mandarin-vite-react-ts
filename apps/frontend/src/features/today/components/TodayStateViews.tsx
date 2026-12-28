/**
 * @file features/today/components/TodayStateViews.tsx
 * @description The non-plan Today screens (Epic 51 / Story 51-5): `today-loading` (notice over two spine Skeleton
 *   cards), `today-error` (notice, primary "Try again" that reloads the step list, secondary "Read something") and
 *   `today-done` (the "Done for today" card, with the counts of a run finished today). Props only; navigation is
 *   local, data comes from `TodayView` through `useTodayView`.
 */
import { useNavigate } from "react-router-dom";
import { Alert, Box, Skeleton } from "@coji831/spine-react";
import { Button, PageHeader, PageStack } from "shared/components";
import { read_page, speak_page } from "shared/constants";
import { useAuth } from "features/auth";
import { readRunSummary } from "features/session";
import { DONE_TITLE, ERROR_TITLE, LOADING_TITLE } from "../constants/copy";

export function TodayLoadingView() {
  return (
    <PageStack size="default">
      <PageHeader title="Today" />
      <Alert tone="info" title={LOADING_TITLE} />
      <Skeleton variant="card" hidden />
      <Skeleton variant="card" hidden />
    </PageStack>
  );
}

export interface TodayErrorViewProps {
  onRetry: () => void;
}

export function TodayErrorView({ onRetry }: TodayErrorViewProps) {
  const navigate = useNavigate();
  return (
    <PageStack size="default">
      <PageHeader title="Today" />
      {/* Spine's Alert action is 24px tall (coji831/spine#16); a full-size button sits in the notice. */}
      <Alert tone="neutral" title={ERROR_TITLE}>
        <Button variant="primary" size="lg" className="w-full" onClick={onRetry}>
          Try again
        </Button>
      </Alert>
      <Button variant="secondary" onClick={() => navigate(read_page)}>
        Read something
      </Button>
    </PageStack>
  );
}

export function TodayDoneView() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const summary = user ? readRunSummary(user.id) : null;
  return (
    <PageStack size="default">
      <PageHeader title="Today" />
      <Box as="section" variant="card" padding="lg" aria-labelledby="today-done-title">
        <h2 id="today-done-title" className="font-lg fw-600 text-primary m-0">
          {DONE_TITLE}
        </h2>
        {summary ? (
          <p className="font-sm text-secondary m-0">
            {`${summary.reviewed} reviewed · ${summary.movedUp} ${summary.movedUp === 1 ? "word" : "words"} moved up · next review tomorrow`}
          </p>
        ) : null}
      </Box>
      <Button variant="secondary" onClick={() => navigate(read_page)}>
        Read something
      </Button>
      <Button variant="secondary" onClick={() => navigate(speak_page)}>
        Practise speaking
      </Button>
    </PageStack>
  );
}
