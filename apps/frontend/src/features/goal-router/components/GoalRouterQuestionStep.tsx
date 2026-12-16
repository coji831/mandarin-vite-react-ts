/**
 * @file components/GoalRouterQuestionStep.tsx
 * @description Steps 1–3 of the goal-router wizard: one RadioGroup question per
 * step inside `Box variant="dark"`, plus the certification-gated syllabus line
 * and the timeline hours helper (Epic 30 Story 30-5).
 */
import type { GoalHorizon, GoalObjective, HandwritingTolerance } from "@mandarin/shared-types";
import { Box, RadioGroup } from "@coji831/spine-react";
import { Icon } from "shared/components";
import {
  CERTIFICATION_SYLLABUS_LINE,
  GOAL_ROUTER_HANDWRITING_OPTIONS,
  GOAL_ROUTER_HORIZON_OPTIONS,
  GOAL_ROUTER_OBJECTIVE_OPTIONS,
  HANDWRITING_QUESTION,
  HORIZON_HELPER_ID,
  HORIZON_QUESTION,
  OBJECTIVE_QUESTION,
  studyHoursHelperText,
} from "../constants";
import type { GoalAnswersDraft } from "../types";

export type GoalRouterQuestionStepProps = {
  step: 1 | 2 | 3;
  draft: GoalAnswersDraft;
  validationError: string | null;
  onObjective: (value: GoalObjective) => void;
  onHorizon: (value: GoalHorizon) => void;
  onHandwriting: (value: HandwritingTolerance) => void;
};

export function GoalRouterQuestionStep({
  step,
  draft,
  validationError,
  onObjective,
  onHorizon,
  onHandwriting,
}: GoalRouterQuestionStepProps) {
  return (
    <Box variant="dark" padding="lg" className="flex-col gap-md">
      {step === 1 && (
        <>
          <RadioGroup
            name="goal-router-objective"
            label={OBJECTIVE_QUESTION}
            options={GOAL_ROUTER_OBJECTIVE_OPTIONS}
            value={draft.objective}
            onChange={(value) => onObjective(value as GoalObjective)}
            layout="vertical"
            error={validationError ?? undefined}
          />
          {draft.objective === "certification" && (
            <Box variant="surface" padding="sm" className="flex items-center gap-sm">
              <Icon name="book" aria-hidden />
              <span className="font-sm text-secondary">{CERTIFICATION_SYLLABUS_LINE}</span>
            </Box>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <RadioGroup
            name="goal-router-horizon"
            label={HORIZON_QUESTION}
            options={GOAL_ROUTER_HORIZON_OPTIONS}
            value={draft.horizon}
            onChange={(value) => onHorizon(value as GoalHorizon)}
            layout="vertical"
            aria-describedby={draft.horizon ? HORIZON_HELPER_ID : undefined}
            error={validationError ?? undefined}
          />
          {draft.horizon && (
            <p id={HORIZON_HELPER_ID} className="font-sm text-secondary m-0">
              {studyHoursHelperText(draft.horizon)}
            </p>
          )}
        </>
      )}

      {step === 3 && (
        <RadioGroup
          name="goal-router-handwriting"
          label={HANDWRITING_QUESTION}
          options={GOAL_ROUTER_HANDWRITING_OPTIONS}
          value={draft.handwriting}
          onChange={(value) => onHandwriting(value as HandwritingTolerance)}
          layout="vertical"
          error={validationError ?? undefined}
        />
      )}
    </Box>
  );
}
