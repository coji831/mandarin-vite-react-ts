/**
 * @file apps/backend/src/modules/review/index.ts
 * @description Review module barrel exports (framework-agnostic surface
 * only).
 */
export { ReviewService } from "./services/ReviewService.js";
export { ReviewRepository } from "./repositories/ReviewRepository.js";
export {
  HandwritingSuppressedError,
  WRITING_SUPPRESSED_TRACK,
} from "./services/handwriting-suppressed.error.js";
