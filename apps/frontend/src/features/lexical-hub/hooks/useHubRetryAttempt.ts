/**
 * @file hooks/useHubRetryAttempt.ts
 * @description Retry counter for HubSheet. Bumping it remounts the entity view, which
 * re-runs its fetch after an error.
 */

import { useCallback, useState } from "react";

export interface UseHubRetryAttemptResult {
  attempt: number;
  retry: () => void;
}

export function useHubRetryAttempt(): UseHubRetryAttemptResult {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((current) => current + 1), []);
  return { attempt, retry };
}
