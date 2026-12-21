/**
 * @file apps/backend/src/modules/study/index.ts
 * @description Study module barrel exports (framework-agnostic public surface).
 */
export { StudyQueueService } from "./services/StudyQueueService.js";
export { StudyQueueRepository } from "./repositories/StudyQueueRepository.js";
export type {
  StudyBandCandidates,
  StudyCandidate,
  StudyCandidateContext,
  StudyCandidateProvider,
  StudyLearnerProfile,
  StudyQueueIdentity,
  StudyQueueRequest,
} from "./types/index.js";
export type {
  StudyQueueBand,
  StudyQueueBlock,
  StudyQueueItem,
  StudyQueueResponse,
  StudySkillMode,
} from "@mandarin/shared-types";
