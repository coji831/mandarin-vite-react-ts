/**
 * @file index.ts
 * @description Barrel exports for the Progress feature (Epic 53 / Story 53-3). Re-exports only.
 */
export { useProgressSummary } from "./hooks/useProgressSummary";
export type { ProgressSummaryStatus, UseProgressSummaryResult } from "./hooks/useProgressSummary";
export {
  fetchLevelTotals,
  fetchProgressSummary,
  localTzOffsetMinutes,
} from "./services/progressSummaryService";
export {
  ProgressEmptyView,
  ProgressErrorView,
  ProgressExpiredView,
  ProgressGuestView,
  ProgressLoadingView,
  ProgressSummaryView,
} from "./components/ProgressViews";
export { useStudyHistory, HISTORY_LIMIT } from "./hooks/useStudyHistory";
export type { StudyHistoryStatus, UseStudyHistoryResult } from "./hooks/useStudyHistory";
export { fetchExamAttempts, fetchQuizAttempts } from "./services/studyHistoryService";
export type { ExamSitting, QuizAttemptRow } from "./types/studyHistory";
export {
  ExamsEmptyView,
  ExamsErrorView,
  ExamsExpiredView,
  ExamsListView,
  ExamsLoadingView,
  ExamsTitleRow,
} from "./components/ExamsViews";
export { formatHistoryDate, quizName, examPartName } from "./utils/studyHistoryFormat";
