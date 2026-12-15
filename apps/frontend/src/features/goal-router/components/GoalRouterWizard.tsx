/**
 * @file components/GoalRouterWizard.tsx
 * @description The goal-router wizard surface at `/learn/goal-router`
 * (Epic 30 Story 30-5): wizard/focus archetype, `Step N of 4` eyebrow + live
 * region + ProgressBar, one question per step, preview/confirm step, single
 * primary CTA per step. Composes registry components only.
 */
import { Button, PageHeader, PageShell, PageStack, ProgressBar } from "shared/components";
import {
  BACK_LABEL,
  CONTINUE_LABEL,
  GOAL_ROUTER_STEP_COUNT,
  PROGRESS_LABEL,
  goalRouterStepAnnouncement,
  goalRouterStepCopy,
  goalRouterStepEyebrow,
} from "../constants";
import { useGoalRouter } from "../hooks";
import { GoalRouterCommitArea } from "./GoalRouterCommitArea";
import { GoalRouterPreviewStep } from "./GoalRouterPreviewStep";
import { GoalRouterQuestionStep } from "./GoalRouterQuestionStep";

export function GoalRouterWizard() {
  const router = useGoalRouter();
  const stepCopy = goalRouterStepCopy(router.step);
  const announcement = goalRouterStepAnnouncement(router.step);

  return (
    <PageShell archetype="wizard">
      <PageStack size="default">
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </p>

        <ProgressBar value={(router.step / GOAL_ROUTER_STEP_COUNT) * 100} label={PROGRESS_LABEL} />

        <PageHeader
          eyebrow={goalRouterStepEyebrow(router.step)}
          title={stepCopy.title}
          description={stepCopy.description}
        />

        {/* Feature-owned focus anchor adjacent to the step header; PageHeader
            keeps no ref API. Focused only on step change, never on mount. */}
        <span ref={router.focusAnchorRef} tabIndex={-1} className="sr-only">
          {announcement}
        </span>

        {router.step === 4 ? (
          router.decision && (
            <GoalRouterPreviewStep decision={router.decision} currentTrack={router.currentTrack} />
          )
        ) : (
          <GoalRouterQuestionStep
            step={router.step}
            draft={router.draft}
            validationError={router.validationError}
            onObjective={router.selectObjective}
            onHorizon={router.selectHorizon}
            onHandwriting={router.selectHandwriting}
          />
        )}

        {router.step === 4 ? (
          router.decision && (
            <GoalRouterCommitArea
              decision={router.decision}
              outcome={router.outcome}
              submitting={router.submitting}
              isAuthenticated={router.isAuthenticated}
              localChoice={router.localChoice}
              outcomeRef={router.outcomeRef}
              onBack={router.handleBack}
              onCommit={router.handleCommit}
              onHandoffSave={router.handleHandoffSave}
              onRetry={router.handleRetry}
            />
          )
        ) : (
          <div className="flex items-center gap-sm flex-wrap">
            {router.step > 1 && (
              <Button variant="ghost" onClick={router.handleBack}>
                {BACK_LABEL}
              </Button>
            )}
            <Button
              variant="primary"
              disabled={!router.canContinue}
              onClick={router.handleContinue}
            >
              {CONTINUE_LABEL}
            </Button>
          </div>
        )}
      </PageStack>
    </PageShell>
  );
}
