/**
 * @file features/today/components/TodayStateViews.tsx
 * @description The non-plan Today screens (Epic 51 / Story 51-5): `today-loading` (notice over two spine Skeleton
 *   cards), `today-error` (notice, primary "Try again" that reloads the step list, secondary "Read something") and
 *   `today-done` (the "Done for today" card; no run counts until a run exists, story 51-6). Props only; navigation is
 *   local, data comes from `TodayView` through `useTodayView`.
 */
import { useNavigate } from "react-router-dom";
import { Alert, Box, Skeleton } from "@coji831/spine-react";
import { Button, PageHeader, PageStack } from "shared/components";
import { read_page, speak_page } from "shared/constants";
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
      <Alert tone="error" title={ERROR_TITLE} />
      <Button variant="primary" size="lg" className="w-full" onClick={onRetry}>
        Try again
      </Button>
      <Button variant="secondary" onClick={() => navigate(read_page)}>
        Read something
      </Button>
    </PageStack>
  );
}

export function TodayDoneView() {
  const navigate = useNavigate();
  return (
    <PageStack size="default">
      <PageHeader title="Today" />
      <Box as="section" variant="card" padding="lg" aria-labelledby="today-done-title">
        <h2 id="today-done-title" className="font-lg fw-600 text-primary m-0">
          {DONE_TITLE}
        </h2>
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
