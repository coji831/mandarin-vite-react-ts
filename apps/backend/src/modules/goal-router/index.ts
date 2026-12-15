/**
 * @file apps/backend/src/modules/goal-router/index.ts
 * @description Goal-router module barrel exports (framework-agnostic surface only).
 */
export { GoalRouterService } from "./services/GoalRouterService.js";
export {
  GoalAnswersValidationError,
  type GoalAnswerDto,
  type GoalDecisionResponseDto,
} from "./types/index.js";
