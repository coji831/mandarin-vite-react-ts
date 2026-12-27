/**
 * @file features/session/components/SessionSummary.tsx
 * @description The summary at the end of the daily run (Epic 51 / Story 51-8): "Session done", a card with the run's
 *   counts and the next review, then "One more short round" (a new run), "Save by creating an account" and "Back to
 *   Today" (primary). The counts are the run's own totals; a count with no real source yet is not drawn.
 *   stub: "3 moved up" is not drawn. It needs each item's interval before the rating; the run keeps only the answer.
 *   Replaced by epic 53 (Progress counts).
 *   stub: "about 10 words" is not drawn; the count of `SrsCardState` rows due tomorrow has no endpoint yet. Replaced by
 *   epic 53.
 *   stub: "Save by creating an account" routes to register; the guest account is epic 52.
 */
import { Box } from "@coji831/spine-react";
import { useNavigate } from "react-router-dom";
import { Button, PageShell, PageStack } from "shared/components";
import { dashboard_page, register_page } from "shared/constants";
import { RUN_COPY } from "../constants/runCopy";

export type SessionSummaryProps = {
  reviewed: number;
  storiesRead: number;
  /** "One more short round" starts a new run. */
  onOneMoreRound: () => void;
};

export function SessionSummary({ reviewed, storiesRead, onOneMoreRound }: SessionSummaryProps) {
  const navigate = useNavigate();
  const counts = [RUN_COPY.reviewedCount(reviewed), RUN_COPY.storiesReadCount(storiesRead)];
  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <h1 className="font-2xl fw-600 tracking-tight text-primary m-0">{RUN_COPY.sessionDone}</h1>
        <Box as="section" variant="card" padding="lg">
          <p className="font-md text-primary m-0">{counts.join(" · ")}</p>
          <p className="font-sm text-secondary m-0">{RUN_COPY.nextReviewTomorrow}</p>
        </Box>
        <Button variant="secondary" onClick={onOneMoreRound}>
          {RUN_COPY.oneMoreRound}
        </Button>
        <Button variant="secondary" onClick={() => navigate(register_page)}>
          {RUN_COPY.saveAccount}
        </Button>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => navigate(dashboard_page)}
        >
          {RUN_COPY.backToToday}
        </Button>
      </PageStack>
    </PageShell>
  );
}
