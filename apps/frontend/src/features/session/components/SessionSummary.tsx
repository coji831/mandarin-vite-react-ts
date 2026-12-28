/**
 * @file features/session/components/SessionSummary.tsx
 * @description The summary at the end of the daily run (Epic 51 / Story 51-8): "Session done", a card with the run's
 *   counts and tomorrow's review, then "One more short round", "Save by creating an account" (a guest only) and "Back
 *   to Today" (primary). "Moved up" counts the studied words rated Good or Easy.
 *   stub: the guest account is epic 52; the button routes to register.
 */
import { Box } from "@coji831/spine-react";
import { useNavigate } from "react-router-dom";
import { Button, PageShell, PageStack } from "shared/components";
import { dashboard_page, register_page } from "shared/constants";
import { RUN_COPY } from "../constants/runCopy";
import "./RunFrame.css";

export type SessionSummaryProps = {
  reviewed: number;
  movedUp: number;
  storiesRead: number;
  dueTomorrow: number;
  /** A signed-in learner has an account, so the save button is not drawn. */
  signedIn: boolean;
  /** "One more short round" starts a new run. */
  onOneMoreRound: () => void;
};

export function SessionSummary({
  reviewed,
  movedUp,
  storiesRead,
  dueTomorrow,
  signedIn,
  onOneMoreRound,
}: SessionSummaryProps) {
  const navigate = useNavigate();
  const counts = [
    RUN_COPY.reviewedCount(reviewed),
    RUN_COPY.movedUpCount(movedUp),
    RUN_COPY.storiesReadCount(storiesRead),
  ];
  return (
    <PageShell archetype="detail" className="run-frame flex-col">
      <PageStack size="default">
        <h1 className="font-2xl fw-600 tracking-tight text-primary m-0">{RUN_COPY.sessionDone}</h1>
        <Box as="section" variant="card" padding="lg">
          <p className="font-md text-primary m-0">{counts.join(" · ")}</p>
          {/* A guest's ratings are not kept, so nothing of theirs falls due. */}
          {signedIn && dueTomorrow > 0 ? (
            <p className="font-sm text-secondary m-0">{RUN_COPY.nextReviewCount(dueTomorrow)}</p>
          ) : null}
        </Box>
        <div className="run-frame__push" />
        <Button variant="secondary" onClick={onOneMoreRound}>
          {RUN_COPY.oneMoreRound}
        </Button>
        {signedIn ? null : (
          <Button variant="secondary" onClick={() => navigate(register_page)}>
            {RUN_COPY.saveAccount}
          </Button>
        )}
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
