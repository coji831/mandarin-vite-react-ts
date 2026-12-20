/**
 * @file components/TransitionWizard/TransitionWizard.tsx
 * @description The transition wizard surface (Epic 41 / Story 41-8): wizard archetype (720 px,
 * focus). Four steps (review carryover, review residual by tier, confirm daily cap, result),
 * a Progress bar with "Step N of 4" text, one step visible at a time, and a live region that
 * announces each step change. Focus moves to the new step heading on change, never on mount.
 *
 * Presentational only: state arrives as props from `useBridgeTransition`. Guest renders null.
 * Page anatomy: PageShell (wizard) -> PageHeader -> PageStack -> step body.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { Progress } from "@coji831/spine-react";
import { Button, PageHeader, PageShell, PageStack } from "shared/components";
import {
  BACK_LABEL,
  CONTINUE_LABEL,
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

  if (carryover.status === "guest") return null;

  const announcement = transitionStepAnnouncement(step);
  const stepTitle = TRANSITION_STEP_TITLES[step - 1];
  const isResult = step === 4;
  const canContinue = carryover.status === "ready" && (step === 1 || step === 2);

  let body: ReactNode;
  if (carryover.status === "loading") {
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
      aria-busy={carryover.status === "loading"}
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
            {step > 1 && confirmStatus !== "confirmed" && (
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
