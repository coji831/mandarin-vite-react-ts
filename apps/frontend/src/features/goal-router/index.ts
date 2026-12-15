/**
 * @file features/goal-router/index.ts
 * @description Barrel exports for the goal-router feature (re-exports only).
 */
export {
  GOAL_ROUTER_STORAGE_KEY,
  buildGuestGoalChoice,
  readGuestGoalChoice,
  saveGuestGoalChoice,
  clearGuestGoalChoice,
} from "./services/goalRouterStorage";
export {
  buildGoalDecisionRequest,
  submitGoalDecision,
  persistGuestGoalChoice,
} from "./services/goalRouterService";
export {
  TRACK_LABELS,
  SYLLABUS_LABELS,
  syllabusLabel,
  GUEST_SAVED_LABEL,
  GUEST_UPSELL_TITLE,
  GUEST_UPSELL_DESCRIPTION,
  GUEST_UPSELL_CTA,
  HANDOFF_CTA,
  handoffPrompt,
  COMMIT_ERROR_MESSAGE,
  TRY_AGAIN_LABEL,
  SIGN_IN_LABEL,
  BACK_TO_DASHBOARD_LABEL,
  GOAL_ROUTER_STEP_COUNT,
  GOAL_ROUTER_STEPS,
  goalRouterStepCopy,
  goalRouterStepEyebrow,
  goalRouterStepAnnouncement,
  PROGRESS_LABEL,
  CONTINUE_LABEL,
  BACK_LABEL,
  CHOOSE_ONE_VALIDATION,
  OBJECTIVE_QUESTION,
  GOAL_ROUTER_OBJECTIVE_OPTIONS,
  CERTIFICATION_SYLLABUS_LINE,
  HORIZON_QUESTION,
  GOAL_ROUTER_HORIZON_OPTIONS,
  HORIZON_HELPER_ID,
  studyHoursHelperText,
  HANDWRITING_QUESTION,
  GOAL_ROUTER_HANDWRITING_OPTIONS,
  CHANGEABLE_LATER_COPY,
  NOT_SURE_COPY,
  PREVIEW_EMPTY_TITLE,
  PREVIEW_EMPTY_DESCRIPTION,
  weeklyTargetCopy,
  syllabusSummaryCopy,
  currentTrackCopy,
  commitCtaLabel,
  noChangeCopy,
} from "./constants";
export type { GoalRouterStepCopy } from "./constants";
export { GoalRouterWizard } from "./components";
export type {
  GoalRouterQuestionStepProps,
  GoalRouterPreviewStepProps,
  GoalRouterCommitAreaProps,
} from "./components";
export { useGoalRouter, useLoopPreviews } from "./hooks";
export type { UseGoalRouterResult, LoopPreviewState } from "./hooks";
export type {
  GoalRouterStep,
  GoalAnswersDraft,
  GuestGoalChoice,
  GoalRouterCommitErrorTarget,
  GoalRouterOutcome,
} from "./types";
