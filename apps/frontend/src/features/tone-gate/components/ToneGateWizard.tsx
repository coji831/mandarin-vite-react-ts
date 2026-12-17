/**
 * @file features/tone-gate/components/ToneGateWizard.tsx
 * @description The tone-gate wizard surface at `/learn/tone-gate` (Epic 31
 * Story 31-8, moved Epic 29 Story 29-6): wizard/focus archetype, `Step N of 4`
 * eyebrow + live `role="status"` region + `Progress`, one task per step, one
 * primary CTA per step, resumable, server-driven result.
 *
 * Composes the approved 14 registry components only:
 * `PageShell`, `PageHeader`, `PageStack`, `Progress`, `Box`, `Card`, `Badge`,
 * `Chip`, `Button`, `Icon`, `Spinner`, `LoadingScreen`, `ErrorScreen`, `Empty`.
 * Step 3's recorder arrives through the required `recorderSlot` prop — this
 * component never imports `PitchRecorder` directly (README Design note §4).
 */
import { Progress } from "@coji831/spine-react";
import {
  Button,
  ErrorScreen,
  LoadingScreen,
  PageHeader,
  PageShell,
  PageStack,
} from "shared/components";
import {
  BACK_LABEL,
  CONTINUE_LABEL,
  LOAD_ERROR_FALLBACK,
  LOAD_ERROR_TITLE,
  LOADING_MESSAGE,
  PROGRESS_LABEL,
  RETRY_DRILLS_LABEL,
  TONE_GATE_STEP_COUNT,
} from "../constants";
import { useToneGate } from "../hooks";
import type { DrillRecorderSlot } from "../types";
import { ToneGateDrillStep } from "./ToneGateDrillStep";
import { ToneGateReferenceStep } from "./ToneGateReferenceStep";
import { ToneGateResultStep } from "./ToneGateResultStep";

export type ToneGateWizardProps = {
  /** Required step-3 recorder provider slot — no built-in fallback recorder. */
  recorderSlot: DrillRecorderSlot;
};

export function ToneGateWizard({ recorderSlot }: ToneGateWizardProps) {
  const gate = useToneGate();

  if (gate.loadState === "loading") {
    return (
      <PageShell archetype="wizard">
        <LoadingScreen message={LOADING_MESSAGE} />
      </PageShell>
    );
  }

  if (gate.loadState === "error") {
    return (
      <PageShell archetype="wizard">
        <ErrorScreen
          title={LOAD_ERROR_TITLE}
          error={gate.loadError ?? LOAD_ERROR_FALLBACK}
          onRetry={gate.handleReload}
        />
      </PageShell>
    );
  }

  const outcomeStatus = gate.outcome?.status ?? null;
  const showControls = gate.step < 4 || outcomeStatus === "passed" || outcomeStatus === "retry";

  return (
    <PageShell archetype="wizard">
      <PageStack size="default">
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {gate.announcement}
        </p>

        <Progress
          value={(gate.step / TONE_GATE_STEP_COUNT) * 100}
          label={PROGRESS_LABEL}
          aria-label={PROGRESS_LABEL}
        />

        <PageHeader
          eyebrow={gate.eyebrow}
          title={gate.stepCopy.title}
          description={gate.stepCopy.description}
        />

        {/* Feature-owned focus anchor adjacent to the step header; PageHeader
            keeps no ref API. Focused only on step change, never on mount. */}
        <span ref={gate.focusAnchorRef} tabIndex={-1} className="sr-only">
          {gate.announcement}
        </span>

        {gate.step === 1 && <ToneGateReferenceStep variant="initials" />}
        {gate.step === 2 && <ToneGateReferenceStep variant="tones" />}
        {gate.step === 3 && (
          <ToneGateDrillStep
            drill={gate.currentDrill}
            drillPosition={gate.drillPosition}
            drillProgress={gate.drillProgress}
            target={gate.target}
            take={gate.take}
            evaluating={gate.evaluating}
            verdict={gate.verdict}
            error={gate.recorderError}
            disabled={gate.quotaExhausted}
            quotaExhausted={gate.quotaExhausted}
            selfCheckNextStep={gate.selfCheckNextStep}
            recorderSlot={recorderSlot}
            onTake={gate.handleTake}
            onRetry={gate.handleRetryScoring}
            onDiscard={gate.handleDiscard}
            onReviewTonePairs={gate.handleReviewTonePairs}
            onReload={gate.handleReload}
          />
        )}
        {gate.step === 4 && (
          <ToneGateResultStep
            outcome={gate.outcome}
            selfCheckNextStep={gate.selfCheckNextStep}
            onReviewTonePairs={gate.handleReviewTonePairs}
            onRetryDrills={gate.handleRetryDrills}
            onConfirmPassRetry={gate.handleConfirmPass}
          />
        )}

        {showControls && (
          <div className="flex items-center gap-md flex-wrap">
            {gate.step > 1 && gate.step < 4 && (
              <Button variant="ghost" onClick={gate.handleBack} disabled={gate.evaluating}>
                {BACK_LABEL}
              </Button>
            )}
            {gate.step < 3 && (
              <Button variant="primary" onClick={gate.handleContinue}>
                {CONTINUE_LABEL}
              </Button>
            )}
            {gate.step === 3 && (
              <Button
                variant="primary"
                onClick={gate.handleNextDrill}
                disabled={!gate.canNext}
                loading={gate.confirming}
              >
                {gate.nextCtaLabel}
              </Button>
            )}
            {gate.step === 4 && outcomeStatus === "passed" && (
              <Button variant="primary" onClick={gate.handlePassCta}>
                {gate.passCtaLabel}
              </Button>
            )}
            {gate.step === 4 && outcomeStatus === "retry" && (
              <Button variant="primary" onClick={gate.handleRetryDrills}>
                {RETRY_DRILLS_LABEL}
              </Button>
            )}
          </div>
        )}
      </PageStack>
    </PageShell>
  );
}
