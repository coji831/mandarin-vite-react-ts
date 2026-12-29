/**
 * @file features/progress/hooks/useStudyHistory.ts
 * @description The past-exams page's data (Epic 53 / Story 53-4). Both reads run for a signed-in learner only; a failure
 *   of either makes the whole page `failed`, so no partial list is shown. At most 20 of each, the newest. The hook calls
 *   the services; it never touches `apiClient`.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchExamAttempts, fetchQuizAttempts } from "../services/studyHistoryService";
import type { ExamAttemptRow, QuizAttemptRow } from "../types/studyHistory";

export const HISTORY_LIMIT = 20;

export type StudyHistoryStatus = "loading" | "ready" | "failed";

export interface UseStudyHistoryResult {
  status: StudyHistoryStatus;
  exams: ExamAttemptRow[];
  quizzes: QuizAttemptRow[];
  reload: () => void;
}

export function useStudyHistory(enabled: boolean): UseStudyHistoryResult {
  const [state, setState] = useState<{
    status: StudyHistoryStatus;
    exams: ExamAttemptRow[];
    quizzes: QuizAttemptRow[];
  }>({ status: "loading", exams: [], quizzes: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setState({ status: "loading", exams: [], quizzes: [] });
    Promise.all([fetchExamAttempts(), fetchQuizAttempts()])
      .then(([exams, quizzes]) => {
        if (active) {
          setState({
            status: "ready",
            exams: exams.slice(0, HISTORY_LIMIT),
            quizzes: quizzes.slice(0, HISTORY_LIMIT),
          });
        }
      })
      .catch(() => {
        if (active) setState({ status: "failed", exams: [], quizzes: [] });
      });
    return () => {
      active = false;
    };
  }, [enabled, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  return { status: state.status, exams: state.exams, quizzes: state.quizzes, reload };
}
