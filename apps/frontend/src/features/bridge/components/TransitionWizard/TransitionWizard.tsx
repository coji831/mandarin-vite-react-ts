/**
 * @file components/TransitionWizard/TransitionWizard.tsx
 * @description The transition wizard surface (Epic 41 / Story 41-8): wizard archetype (720 px,
 * focus). Four steps (review carryover, review residual by tier, confirm daily cap, result),
 * a Progress bar with "Step N of 4" text, one step visible at a time, and a live region that
 * announces each step change. Focus moves to the new step heading on change, never on mount.
 *
 * Presentational only: state arrives as props from `useBridgeTransition`. Guest renders null; a
 * confirmed Standard learner renders the not-available gate with no confirm control; a track that
 * could not be checked renders the neutral error with a retry (Epic 48), never the Standard gate.
 * Page anatomy: PageShell (wizard) -> PageHeader -> PageStack -> step body.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { Empty, Progress } from "@coji831/spine-react";
import type { AudioFirstTrackState } from "features/audio-first";
import { Button, PageHeader, PageShell, PageStack } from "shared/components";
import {
  BACK_LABEL,
  CONTINUE_LABEL,
  GUEST_DESCRIPTION,
  GUEST_TITLE,
  TRACK_GATE_DESCRIPTION,
  TRACK_GATE_TITLE,
  TRANSITION_DESCRIPTION,
  TRANSITION_PROGRESS_LABEL,
  TRANSITION_SECTION_LABEL,
  DAILY_BRIDGE_CAP,
  TRANSITION_STEP_COUNT,
  TRANSITION_STEP_TITLES,
  transitionStepAnnouncement,
  transitionStepEyebrow,
} from "../../constants";
import type { UseBridgeQueueResult, UseBridgeTransitionResult } from "../../hooks";
import { GapQueue } from "../GapQueue";
import {
  CapStep,
  CarryoverErrorStep,
  CarryoverStep,
  LoadingStep,
  ResidualStep,
  ResultStep,
  TrackUnknownStep,
} from "./TransitionSteps";

export type TransitionWizardProps = Pick<
  UseBridgeTransitionResult,
  | "step"
  | "confirmStatus"
  | "transition"
  | "replayed"
  | "handleContinue"
  | "handleBack"
  | "handleConfirm"
> & {
  carryover: UseBridgeTransitionResult["carryover"];
  /** Gap queue state, mounted in step 2 (review residual by tier). */
  queue: UseBridgeQueueResult;
  /**
   * Track read from `useAudioFirstTrack`. Only a Fast Casual learner has a switch to make; a
   * Standard learner sees the not-available state, and an unknown track the neutral error with a
   * retry. Neither shows a step or a confirm control.
   */
  track: AudioFirstTrackState;
  /** Optional manual-placement action when the carryover read fails. */
  onManualPlacement?: () => void;
};

export function TransitionWizard({
  step,
  confirmStatus,
  transition,
  replayed,
  carryover,
  queue,
  track,
  handleContinue,
  handleBack,
  handleConfirm,
  onManualPlacement,
}: TransitionWizardProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const hasMounted = useRef(false);

  // Move focus to the new step heading on step change only (never on mount).
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    anchorRef.current?.focus();
  }, [step]);

  // A guest has no path to switch: the page says so rather than rendering nothing.
  if (carryover.status === "guest") {
    return (
      <PageShell archetype="wizard" aria-label={TRANSITION_SECTION_LABEL}>
        <PageStack size="default">
          <PageHeader title={GUEST_TITLE} description={GUEST_DESCRIPTION} />
        </PageStack>
      </PageShell>
    );
  }

  // A confirmed Standard learner gets the not-available state, with no step and no action.
  if (track.status === "standard") {
    return (
      <PageShell archetype="wizard" aria-label={TRANSITION_SECTION_LABEL}>
        <PageStack size="default">
          <PageHeader title={TRACK_GATE_TITLE} description={TRACK_GATE_DESCRIPTION} />
        </PageStack>
      </PageShell>
    );
  }

  // The track could not be checked: a neutral error with a retry, and no step or confirm control.
  // Never the Standard copy: an unknown track is not a Standard one.
  if (track.status === "unknown") {
    return (
      <PageShell archetype="wizard" aria-label={TRANSITION_SECTION_LABEL}>
        <PageStack size="default">
          <TrackUnknownStep onRetry={track.refetch} />
        </PageStack>
      </PageShell>
    );
  }

  const announcement = transitionStepAnnouncement(step);
  const stepTitle = TRANSITION_STEP_TITLES[step - 1];
  const isResult = step === 4;
  const canContinue =
    carryover.status === "ready" && track.isFastCasual && (step === 1 || step === 2);

  let body: ReactNode;
  if (track.isLoading || carryover.status === "loading") {
    body = <LoadingStep />;
  } else if (carryover.status === "error") {
    body = <CarryoverErrorStep reason={carryover.reason} onManualPlacement={onManualPlacement} />;
  } else if (carryover.summary === null) {
    body = null;
  } else if (step === 1) {
    body = <CarryoverStep summary={carryover.summary} />;
  } else if (step === 2) {
    body = (
      <>
        <ResidualStep residualByTier={carryover.summary.residualByTier} />
        <GapQueue
          status={queue.status}
          rows={queue.rows}
          dailyBridgeCap={queue.dailyBridgeCap}
          reason={queue.reason}
          retry={queue.retry}
          complete={queue.complete}
        />
      </>
    );
  } else if (step === 3) {
    body = (
      <CapStep
        dailyBridgeCap={DAILY_BRIDGE_CAP}
        confirmStatus={confirmStatus}
        onConfirm={handleConfirm}
      />
    );
  } else {
    body = <ResultStep transition={transition} replayed={replayed} />;
  }

  return (
    <PageShell
      archetype="wizard"
      aria-label={TRANSITION_SECTION_LABEL}
      aria-busy={track.isLoading || carryover.status === "loading"}
    >
      <PageStack size="default">
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </p>

        <Progress value={(step / TRANSITION_STEP_COUNT) * 100} label={TRANSITION_PROGRESS_LABEL} />

        <PageHeader
          eyebrow={transitionStepEyebrow(step)}
          title={stepTitle}
          description={TRANSITION_DESCRIPTION}
        />

        {/* Focus anchor for step changes (PageHeader keeps no ref API). */}
        <span ref={anchorRef} tabIndex={-1} className="sr-only">
          {announcement}
        </span>

        {body}

        {!isResult && (
          <div className="flex items-center gap-sm flex-wrap">
            {step > 1 && confirmStatus !== "confirmed" && confirmStatus !== "refused" && (
              <Button
                variant="ghost"
                disabled={confirmStatus === "submitting"}
                onClick={handleBack}
              >
                {BACK_LABEL}
              </Button>
            )}
            {step < 3 && (
              <Button variant="primary" disabled={!canContinue} onClick={handleContinue}>
                {CONTINUE_LABEL}
              </Button>
            )}
          </div>
        )}
      </PageStack>
    </PageShell>
  );
}
