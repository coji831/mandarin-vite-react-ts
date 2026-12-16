/**
 * @file components/GoalRouterCommitArea.tsx
 * @description Step-4 commit controls and outcomes for the goal router
 * (Epic 30 Stories 30-4, 30-5): single primary commit CTA, inline error +
 * retry (role="alert"), authenticated handoff (only when the draft still
 * matches the device-local choice), guest saved variant with `GuestUpsell`
 * carrying the goal-router return path into auth, and the registered success
 * confirmation (server fields, `changed:false` copy, focus target). One
 * saturated primary per state.
 */
import type { RefObject } from "react";
import { Link } from "react-router-dom";
import type { GoalDecision, GoalDecisionResponse } from "@mandarin/shared-types";
import { Badge, Box, TextLink } from "@coji831/spine-react";
import { Button, GuestUpsell, Icon } from "shared/components";
import { dashboard_page, learn_goal_router, login_page, register_page } from "shared/constants";
import {
  BACK_LABEL,
  BACK_TO_DASHBOARD_LABEL,
  COMMIT_ERROR_MESSAGE,
  GUEST_SAVED_LABEL,
  GUEST_UPSELL_CTA,
  GUEST_UPSELL_DESCRIPTION,
  GUEST_UPSELL_TITLE,
  HANDOFF_CTA,
  SIGN_IN_LABEL,
  TRACK_LABELS,
  TRY_AGAIN_LABEL,
  commitCtaLabel,
  handoffPrompt,
  noChangeCopy,
  syllabusSummaryCopy,
  weeklyTargetCopy,
} from "../constants";
import type { GoalRouterOutcome, GuestGoalChoice } from "../types";

export type GoalRouterCommitAreaProps = {
  decision: GoalDecision;
  outcome: GoalRouterOutcome;
  submitting: boolean;
  /** Present only when authenticated and the draft still matches the local choice. */
  handoffChoice: GuestGoalChoice | null;
  outcomeRef: RefObject<HTMLDivElement | null>;
  onBack: () => void;
  onCommit: () => void;
  onHandoffSave: () => void;
  onRetry: () => void;
};

function Confirmation({
  response,
  containerRef,
}: {
  response: GoalDecisionResponse;
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const syllabusLine = syllabusSummaryCopy(response.syllabusPreference);
  const noChangeLine = response.changed ? null : noChangeCopy(response.track);
  const announcement = [
    TRACK_LABELS[response.track],
    weeklyTargetCopy(response.weeklyStudyHours),
    syllabusLine,
    noChangeLine,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Box variant="pass" padding="lg" ref={containerRef} tabIndex={-1} className="flex-col gap-sm">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="flex items-center gap-sm flex-wrap">
        <Icon name="check" aria-hidden />
        <Badge variant="primary">{TRACK_LABELS[response.track]}</Badge>
      </div>
      <p className="font-md text-primary m-0">{weeklyTargetCopy(response.weeklyStudyHours)}</p>
      {syllabusLine && <p className="font-sm text-secondary m-0">{syllabusLine}</p>}
      {noChangeLine && <p className="font-sm text-secondary m-0">{noChangeLine}</p>}
      <TextLink asChild>
        <Link to={dashboard_page}>{BACK_TO_DASHBOARD_LABEL}</Link>
      </TextLink>
    </Box>
  );
}

function HandoffCard({ choice }: { choice: GuestGoalChoice }) {
  return (
    <Box variant="card" padding="lg" className="flex-col gap-sm">
      <p className="font-md text-primary m-0">{handoffPrompt(choice.track)}</p>
    </Box>
  );
}

function GuestSaved({ containerRef }: { containerRef: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={containerRef} tabIndex={-1} className="flex-col gap-md">
      <p role="status" className="font-md text-primary fw-600 m-0">
        {GUEST_SAVED_LABEL}
      </p>
      <GuestUpsell
        title={GUEST_UPSELL_TITLE}
        description={GUEST_UPSELL_DESCRIPTION}
        icon="save"
        ctaLabel={GUEST_UPSELL_CTA}
        to={register_page}
        state={{ from: learn_goal_router }}
      />
      <TextLink asChild>
        <Link to={login_page} state={{ from: learn_goal_router }}>
          {SIGN_IN_LABEL}
        </Link>
      </TextLink>
    </div>
  );
}

export function GoalRouterCommitArea({
  decision,
  outcome,
  submitting,
  handoffChoice,
  outcomeRef,
  onBack,
  onCommit,
  onHandoffSave,
  onRetry,
}: GoalRouterCommitAreaProps) {
  if (outcome.kind === "committed") {
    return <Confirmation response={outcome.response} containerRef={outcomeRef} />;
  }

  const isError = outcome.kind === "error";
  const isGuestSaved = outcome.kind === "guest_saved";
  const showHandoffCard = handoffChoice !== null && !isGuestSaved;
  const showHandoffPrimary = handoffChoice !== null && !isError;

  return (
    <div className="flex-col gap-md">
      {isError && (
        <Box variant="error" padding="md" role="alert" className="flex-col gap-sm">
          <p className="font-md text-primary m-0">{COMMIT_ERROR_MESSAGE}</p>
        </Box>
      )}
      {showHandoffCard && <HandoffCard choice={handoffChoice} />}
      {isGuestSaved && <GuestSaved containerRef={outcomeRef} />}

      <div className="flex items-center gap-sm flex-wrap">
        <Button variant="ghost" onClick={onBack}>
          {BACK_LABEL}
        </Button>
        {!isGuestSaved &&
          (isError ? (
            <Button variant="primary" onClick={onRetry} loading={submitting}>
              {TRY_AGAIN_LABEL}
            </Button>
          ) : showHandoffPrimary ? (
            <Button variant="primary" onClick={onHandoffSave} loading={submitting}>
              {HANDOFF_CTA}
            </Button>
          ) : (
            <Button variant="primary" onClick={onCommit} loading={submitting}>
              {commitCtaLabel(decision.track)}
            </Button>
          ))}
      </div>
    </div>
  );
}
