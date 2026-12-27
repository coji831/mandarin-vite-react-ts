/**
 * @file features/today/components/TodayBackView.tsx
 * @description The "welcome back" Today screen (`today-back`, Epic 51 / Story 51-4). It has no focus toggle: a neutral
 *   notice, the plan card, the primary "Start small" (to `session_page`) and the secondary "See everything waiting"
 *   (to `progress_page`). It is shown after 3 or more days with no activity (question 5). The caller decides when to
 *   show it; the activity date is not yet available to the frontend (see the story doc), so this view is not reached
 *   from `/` yet.
 */
import { useNavigate } from "react-router-dom";
import { Box } from "@coji831/spine-react";
import type { DailyStepList } from "@mandarin/shared-types";
import { Button, PageHeader, PageStack } from "shared/components";
import { progress_page, session_page } from "shared/constants";
import { stepLine } from "../utils/stepLine";

export interface TodayBackViewProps {
  stepList: DailyStepList;
}

export function TodayBackView({ stepList }: TodayBackViewProps) {
  const navigate = useNavigate();
  const lines = stepList.steps.map((step) => stepLine(step));
  return (
    <PageStack size="default">
      <PageHeader title="Today" />

      <Box as="section" variant="surface" padding="md" role="status">
        <p className="font-sm text-secondary m-0">
          Welcome back. Here is a small session; the rest can wait.
        </p>
      </Box>

      <Box as="section" variant="card" padding="lg" aria-labelledby="today-back-plan-title">
        <h2 id="today-back-plan-title" className="font-lg fw-600 text-primary m-0">
          About {stepList.totalEstimateMinutes} minutes
        </h2>
        {lines.length > 0 ? (
          <p className="font-sm text-secondary m-0">{lines.join(" · ")}</p>
        ) : null}
      </Box>

      <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(session_page)}>
        Start small
      </Button>

      <Button variant="secondary" onClick={() => navigate(progress_page)}>
        See everything waiting
      </Button>
    </PageStack>
  );
}
