/**
 * @file components/TransitionWizard/TransitionSteps.tsx
 * @description Step bodies for the transition wizard (Epic 41 / Story 41-8). Presentational only:
 * every value arrives as props. Imports spine components at the call site.
 */
import { Alert, Badge, Box, Empty, Skeleton, TextLink, Tooltip } from "@coji831/spine-react";
import { Link } from "react-router-dom";
import { Button } from "shared/components";
import { learn_goal_router } from "shared/constants";
import {
  CARRIED_AUDIO_LABEL,
  CARRIED_RECOGNITION_LABEL,
  CARRYOVER_ERROR_REASON,
  CONFIRM_PENDING_REASON,
  CONFIRM_PENDING_TITLE,
  DAILY_BRIDGE_CAP_LABEL,
  DAILY_BRIDGE_CAP_TOOLTIP,
  DAILY_CAP_STATEMENT_PREFIX,
  ERROR_TITLE,
  MANUAL_PLACEMENT_ACTION,
  REFUSED_GOAL_ROUTER_LABEL,
  REFUSED_REASON,
  REFUSED_TITLE,
  RESIDUAL_EMPTY_DESCRIPTION,
  RESIDUAL_EMPTY_TITLE,
  RESIDUAL_HEADING,
  REPLAYED_NOTE,
  RETRY_CONFIRM_LABEL,
  CONFIRM_ACTION_LABEL,
  CONFIRM_RESULT_TITLE,
  TIER_2_UNLOCK_BADGE,
  TIER_LABELS,
  TIER_ORDER,
  TRACK_UNKNOWN_ACTION_LABEL,
  TRACK_UNKNOWN_REASON,
  TRACK_UNKNOWN_TITLE,
  TRANSITION_LOADING_LABEL,
  skippedBeginnerAudioStatement,
} from "../../constants";
import type { BridgeTier, BridgeTransition, CarryoverSummary, ConfirmStatus } from "../../types";

/** Final-height placeholder so the loading layout does not shift (no CLS). */
const LOADING_HEIGHT = "calc(var(--space-2xl) + var(--space-md))";

export interface CarryoverStepProps {
  summary: CarryoverSummary;
}

/** Step 1: carried counts and the beginner-audio statement. */
export function CarryoverStep({ summary }: CarryoverStepProps) {
  return (
    <>
      <Box variant="card" padding="md">
        <p>{CARRIED_AUDIO_LABEL}</p>
        <p>{summary.carriedAudioCount}</p>
        <p>{CARRIED_RECOGNITION_LABEL}</p>
        <p>{summary.carriedRecognitionCount}</p>
      </Box>
      <p>{skippedBeginnerAudioStatement(summary.carriedAudioCount)}</p>
    </>
  );
}

export interface ResidualStepProps {
  residualByTier: Readonly<Record<BridgeTier, number>>;
}

/** Step 2: the gap queue, one row per tier in queue order. Tier 2 carries the unlock badge. */
export function ResidualStep({ residualByTier }: ResidualStepProps) {
  const total = TIER_ORDER.reduce((sum, tier) => sum + residualByTier[tier], 0);
  if (total === 0) {
    return <Empty title={RESIDUAL_EMPTY_TITLE} description={RESIDUAL_EMPTY_DESCRIPTION} />;
  }
  return (
    <Box variant="card" padding="md">
      <h3>{RESIDUAL_HEADING}</h3>
      <ul>
        {TIER_ORDER.map((tier) => (
          <li key={tier}>
            <span>{TIER_LABELS[tier]}</span> <span>{residualByTier[tier]}</span>
            {tier === "tier_2_handwriting" && <Badge variant="accent">{TIER_2_UNLOCK_BADGE}</Badge>}
          </li>
        ))}
      </ul>
    </Box>
  );
}

export interface CapStepProps {
  dailyBridgeCap: number;
  confirmStatus: ConfirmStatus;
  onConfirm: () => void;
}

/**
 * Step 3: the daily cap (with its tooltip) and the confirm action. A `refused` switch is terminal:
 * the refusal is stated, no confirm or retry control is offered, and the one link forward goes to
 * the goal router.
 */
export function CapStep({ dailyBridgeCap, confirmStatus, onConfirm }: CapStepProps) {
  const submitting = confirmStatus === "submitting";
  return (
    <>
      <p>
        <Tooltip content={DAILY_BRIDGE_CAP_TOOLTIP}>
          <span tabIndex={0}>{DAILY_BRIDGE_CAP_LABEL}</span>
        </Tooltip>
        {`: ${DAILY_CAP_STATEMENT_PREFIX} ${dailyBridgeCap} per day.`}
      </p>
      {confirmStatus === "refused" ? (
        <>
          <Alert tone="warn" title={REFUSED_TITLE}>
            {REFUSED_REASON}
          </Alert>
          <TextLink asChild>
            <Link to={learn_goal_router}>{REFUSED_GOAL_ROUTER_LABEL}</Link>
          </TextLink>
        </>
      ) : (
        <>
          {confirmStatus === "pending" && (
            <Alert tone="warn" title={CONFIRM_PENDING_TITLE}>
              {CONFIRM_PENDING_REASON}
            </Alert>
          )}
          <Button variant="primary" disabled={submitting} onClick={onConfirm}>
            {confirmStatus === "pending" ? RETRY_CONFIRM_LABEL : CONFIRM_ACTION_LABEL}
          </Button>
        </>
      )}
    </>
  );
}

export interface ResultStepProps {
  transition: BridgeTransition | null;
  replayed: boolean;
}

/** Step 4: the confirmed transition. */
export function ResultStep({ transition, replayed }: ResultStepProps) {
  return (
    <Alert tone="success" title={CONFIRM_RESULT_TITLE}>
      {transition !== null && (
        <>
          <span>{`${transition.queueItemCount} bridge items queued.`}</span>{" "}
          <span>{`Daily cap: ${transition.dailyBridgeCap}.`}</span>
        </>
      )}
      {replayed && <span>{` ${REPLAYED_NOTE}`}</span>}
    </Alert>
  );
}

export interface LoadingStepProps {
  label?: string;
}

/** Carryover read in flight (Skeleton at final height). */
export function LoadingStep({ label = TRANSITION_LOADING_LABEL }: LoadingStepProps) {
  return (
    <div aria-label={label}>
      <Skeleton variant="card" height={LOADING_HEIGHT} />
    </div>
  );
}

export interface TrackUnknownStepProps {
  onRetry: () => void;
}

/**
 * The learner's track could not be checked (Epic 48): a neutral error with a retry. Claims nothing
 * about the track, offers no step navigation and no confirm control.
 */
export function TrackUnknownStep({ onRetry }: TrackUnknownStepProps) {
  return (
    <Alert
      tone="warn"
      title={TRACK_UNKNOWN_TITLE}
      action={{ label: TRACK_UNKNOWN_ACTION_LABEL, onClick: onRetry }}
    >
      {TRACK_UNKNOWN_REASON}
    </Alert>
  );
}

export interface CarryoverErrorStepProps {
  reason: string | null;
  onManualPlacement?: () => void;
}

/** Carryover read failed: the stated reason and the manual-placement action. */
export function CarryoverErrorStep({ reason, onManualPlacement }: CarryoverErrorStepProps) {
  return (
    <Alert
      tone="warn"
      title={ERROR_TITLE}
      action={
        onManualPlacement
          ? { label: MANUAL_PLACEMENT_ACTION, onClick: onManualPlacement }
          : undefined
      }
    >
      {reason ?? CARRYOVER_ERROR_REASON}
    </Alert>
  );
}
