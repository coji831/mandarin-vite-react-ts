/**
 * @file apps/backend/src/modules/exam-prep/index.ts
 * @description Exam-prep module barrel exports (framework-agnostic surface only).
 */
export { ExamMockService, levelLabelFor } from "./services/ExamMockService.js";
export { assembleMock, countAuthoredItems, mockIdFor } from "./services/mock-assembly.js";
export { ExamAttemptService } from "./services/ExamAttemptService.js";
export { predictScores } from "./services/score-prediction.js";
export { scoreMock } from "./services/mock-scoring.js";
export {
  EXAM_PARTS,
  ExamAnswerError,
  ExamPartEmptyError,
  ExamPoolShortError,
  type ExamAttemptView,
  type ExamPart,
  type ExamPersistence,
  type MockExamView,
  type MockScore,
  type ScorePrediction,
} from "./types/index.js";
export { ExamSummaryService } from "./services/ExamSummaryService.js";
export { deterministicSummary } from "./services/deterministic-summary.js";
export type { ExamSummary, ExamSummarySource } from "./types/index.js";
export { ExamAttemptTimeReader } from "./repositories/ExamAttemptRepository.js";
