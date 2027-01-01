/**
 * @file features/quick-test/services/quickTestService.ts
 * @description Quick test API service (Epic 55 / Story 55-14). The only file in the feature that calls `apiClient`.
 * Routes come from `ROUTE_PATTERNS` (`quickTestQuestions`, `quickTestSubmit`). The questions route is public; the
 * submit route needs sign-in, and a guest never calls it (the page sends a guest to sign in instead).
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type {
  QuickTestAnswer,
  QuickTestLastEnvelope,
  QuickTestUndoEnvelope,
  QuickTestQuestion,
  QuickTestQuestionsEnvelope,
  QuickTestSubmitBody,
  QuickTestSubmitData,
  QuickTestSubmitEnvelope,
} from "@mandarin/shared-types";
import { apiClient } from "shared/api";

/** The ten questions in order. The payload carries no answer key. */
export async function fetchQuickTestQuestions(): Promise<QuickTestQuestion[]> {
  const response = await apiClient.get<QuickTestQuestionsEnvelope>(
    ROUTE_PATTERNS.quickTestQuestions,
  );
  return response.data.data.questions;
}

/** Sends one answer per question, in question order. Marks are stored on the server. */
export async function submitQuickTest(answers: QuickTestAnswer[]): Promise<QuickTestSubmitData> {
  const body: QuickTestSubmitBody = { answers };
  const response = await apiClient.post<QuickTestSubmitEnvelope>(
    ROUTE_PATTERNS.quickTestSubmit,
    body,
  );
  return response.data.data;
}

/** How many words the learner's last submit marked and an undo would unmark. Signed-in only. */
export async function fetchLastQuickTest(): Promise<number> {
  const response = await apiClient.get<QuickTestLastEnvelope>(ROUTE_PATTERNS.quickTestLast);
  return response.data.data.markedCount;
}

/** Reverses the last submit and returns how many words were unmarked. */
export async function undoQuickTest(): Promise<number> {
  const response = await apiClient.post<QuickTestUndoEnvelope>(ROUTE_PATTERNS.quickTestUndo, {});
  return response.data.data.unmarkedWordIds.length;
}

/** The answers the submit takes: one per answered question, in question order. */
export function answersFor(
  questions: readonly QuickTestQuestion[],
  selected: Readonly<Record<string, string>>,
): QuickTestAnswer[] {
  return questions.flatMap((question) => {
    const optionId = selected[question.id];
    return optionId ? [{ questionId: question.id, optionId }] : [];
  });
}
