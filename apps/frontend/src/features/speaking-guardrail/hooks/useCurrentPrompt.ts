/**
 * @file hooks/useCurrentPrompt.ts
 * @description The prompt the learner is on, from this device's last Done (Epic 56 Story 56-5).
 */
import { useCallback, useState } from "react";
import { getLastDonePromptId, setLastDonePromptId } from "../stores/lastPromptStore";
import { nextPrompt } from "../utils/nextPrompt";

export function useCurrentPrompt() {
  const [prompt, setPrompt] = useState(() => nextPrompt(getLastDonePromptId()));

  /** Records the shown prompt as finished; it stays shown until `showNext`. */
  const markDone = useCallback(() => setLastDonePromptId(prompt.id), [prompt.id]);

  const showNext = useCallback(() => setPrompt((shown) => nextPrompt(shown.id)), []);

  return { prompt, markDone, showNext };
}
