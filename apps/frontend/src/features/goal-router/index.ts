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
} from "./constants";
export type {
  GoalRouterStep,
  GoalAnswersDraft,
  GuestGoalChoice,
  GoalRouterCommitErrorTarget,
  GoalRouterOutcome,
} from "./types";
