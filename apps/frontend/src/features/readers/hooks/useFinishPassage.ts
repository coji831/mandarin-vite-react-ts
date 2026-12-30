/**
 * @file hooks/useFinishPassage.ts
 * @description "Finish reading" for the reader (Epic 54 / Story 54-3). The only action that marks
 * a text finished: reaching the last sentence or the end of audio does not.
 *
 * `finish()` resolves true once the text is marked finished (or, for a guest, there is nothing to
 * mark), and false when the save failed; the page navigates only on true. A failed save leaves the
 * reader where it is with the status `error`, so the learner can try again.
 */
import { useCallback, useState } from "react";
import { readingProgressService } from "../services/readingProgressService";

export type FinishStatus = "idle" | "saving" | "error";

export type UseFinishPassageResult = {
  status: FinishStatus;
  finish: () => Promise<boolean>;
};

export function useFinishPassage(
  passageId: string | null,
  isAuthenticated: boolean,
): UseFinishPassageResult {
  const [status, setStatus] = useState<FinishStatus>("idle");

  const finish = useCallback(async (): Promise<boolean> => {
    if (!passageId) return false;
    // A guest has no progress to mark: finishing only returns to the list.
    if (!isAuthenticated) return true;
    setStatus("saving");
    try {
      await readingProgressService.completePassage(passageId);
      setStatus("idle");
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }, [passageId, isAuthenticated]);

  return { status, finish };
}
