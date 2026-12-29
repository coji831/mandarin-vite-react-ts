/**
 * @file features/goal-router/index.ts
 * @description Consumer-facing barrel for the goal-router feature
 * (re-exports only). Internal step/copy constants, prop/result types and
 * hooks are imported directly inside the feature; only the route surface and
 * the identifiers exercised by consumer tests are public.
 */
export { GoalRouterWizard } from "./components";
export { submitGoalDecision } from "./services/goalRouterService";
export {
  GOAL_ROUTER_STORAGE_KEY,
  readGuestGoalChoice,
  saveGuestGoalChoice,
} from "./services/goalRouterStorage";
export {
  COMMIT_ERROR_MESSAGE,
  GUEST_SAVED_LABEL,
  GUEST_UPSELL_CTA,
  GUEST_UPSELL_DESCRIPTION,
  GUEST_UPSELL_TITLE,
  HANDOFF_CTA,
  studyHoursHelperText,
} from "./constants";
