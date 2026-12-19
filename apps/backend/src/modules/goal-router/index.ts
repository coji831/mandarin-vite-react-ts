/**
 * @file apps/backend/src/modules/goal-router/index.ts
 * @description Goal-router module barrel exports (framework-agnostic surface only).
 */
export { GoalRouterService } from "./services/GoalRouterService.js";
export { LoopPreviewService } from "./services/LoopPreviewService.js";
export {
  FastCasualLoopPreviewProvider,
  StandardHskLoopPreviewProvider,
  createLoopPreviewProviderMap,
} from "./providers/index.js";
export {
  GoalAnswersValidationError,
  LOOP_PREVIEW_PROVIDER_MAP,
  type GoalDecisionResponseDto,
} from "./types/index.js";
