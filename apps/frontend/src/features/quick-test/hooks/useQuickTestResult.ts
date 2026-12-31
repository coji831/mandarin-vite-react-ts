/**
 * @file features/quick-test/hooks/useQuickTestResult.ts
 * @description Result-step state (Epic 55 / Story 55-14). A signed-in learner reads the submit result from the store. A
 * guest has no result: the view asks them to sign in. `hasTest` is false when the page is opened without a test in
 * progress, so the page can send the learner back to the intro.
 */
import { useAuth } from "features/auth";
import type { QuickTestSubmitData } from "@mandarin/shared-types";
import { useQuickTestStore } from "../stores";

export interface UseQuickTestResultResult {
  isAuthenticated: boolean;
  result: QuickTestSubmitData | null;
  /** False when no test has completed in this session. */
  hasTest: boolean;
}

export function useQuickTestResult(): UseQuickTestResultResult {
  const { isAuthenticated } = useAuth();
  const result = useQuickTestStore((s) => s.result);
  const completed = useQuickTestStore((s) => s.completed);
  return { isAuthenticated, result, hasTest: completed };
}
