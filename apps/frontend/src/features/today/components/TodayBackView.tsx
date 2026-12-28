/**
 * @file features/today/components/TodayBackView.tsx
 * @description The "welcome back" Today screen (`today-back`, Epic 51 / Story 51-4), shown after 3 or more days with no
 *   review (question 5). It has no focus toggle: a neutral notice, the small plan card, the primary "Start small" (a
 *   run of a few due words) and the secondary "See everything waiting" (to `progress_page`).
 */
import { useNavigate } from "react-router-dom";
import { Box } from "@coji831/spine-react";
import type { DailyStepList } from "@mandarin/shared-types";
import { Button, PageHeader, PageStack } from "shared/components";
import { progress_page, session_page } from "shared/constants";
import { SMALL_RUN_ITEM_COUNT } from "features/session";

/** The time shown for a small session: review only. */
const SMALL_RUN_MINUTES = 5;

export interface TodayBackViewProps {
  stepList: DailyStepList;
}

export function TodayBackView({ stepList }: TodayBackViewProps) {
  const navigate = useNavigate();
  const due = stepList.steps.find((step) => step.kind === "review_due")?.count ?? 0;
  const words = Math.min(due, SMALL_RUN_ITEM_COUNT);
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
          About {SMALL_RUN_MINUTES} minutes
        </h2>
        <p className="font-sm text-secondary m-0">{`Review ${words} ${words === 1 ? "word" : "words"}`}</p>
      </Box>

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        onClick={() => navigate(`${session_page}?size=small`)}
      >
        Start small
      </Button>

      <Button variant="secondary" onClick={() => navigate(progress_page)}>
        See everything waiting
      </Button>
    </PageStack>
  );
}
