/**
 * @file components/GoalRouterWizard.tsx
 * @description The goal-router wizard surface at `/learn/goal-router`
 * (Epic 30 Story 30-5): wizard/focus archetype, `Step N of 4` eyebrow + live
 * region + Progress, one question per step, preview/confirm step, single
 * primary CTA per step. Composes registry components only.
 *
 * Story 31-9 (moved 30.7 link clause): when `GET /v1/tone-gate/status`
 * reports the gate unpassed, the surface also renders a link to
 * `/learn/tone-gate`. Link-only — the router is never guarded or redirected.
 */
import { Link } from "react-router-dom";
import { Progress, TextLink } from "@coji831/spine-react";
import { Button, PageHeader, PageShell, PageStack } from "shared/components";
import { learn_tone_gate } from "shared/constants";
import {
  BACK_LABEL,
  CONTINUE_LABEL,
  GOAL_ROUTER_STEP_COUNT,
  PROGRESS_LABEL,
  TONE_GATE_LINK_LABEL,
  goalRouterStepAnnouncement,
  goalRouterStepCopy,
  goalRouterStepEyebrow,
} from "../constants";
import { useGoalRouter, useToneGateLink } from "../hooks";
import { GoalRouterCommitArea } from "./GoalRouterCommitArea";
import { GoalRouterPreviewStep } from "./GoalRouterPreviewStep";
import { GoalRouterQuestionStep } from "./GoalRouterQuestionStep";

export function GoalRouterWizard() {
  const router = useGoalRouter();
  const { showToneGateLink } = useToneGateLink();
  const stepCopy = goalRouterStepCopy(router.step);
  const announcement = goalRouterStepAnnouncement(router.step);

  return (
    <PageShell archetype="wizard">
      <PageStack size="default">
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </p>

        <Progress value={(router.step / GOAL_ROUTER_STEP_COUNT) * 100} label={PROGRESS_LABEL} />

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

        {showToneGateLink && (
          <TextLink asChild>
            <Link to={learn_tone_gate}>{TONE_GATE_LINK_LABEL}</Link>
          </TextLink>
        )}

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
              handoffChoice={router.handoffChoice}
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
