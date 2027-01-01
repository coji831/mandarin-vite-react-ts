/**
 * @file hooks/useCurrentPrompt.ts
 * @description The prompt the learner is on, from this device's last Done (Epic 56 Story 56-5).
 */
import { useCallback, useState } from "react";
import { getLastDonePromptId, setLastDonePromptId } from "../stores/lastPromptStore";
import { nextPrompt } from "../utils/nextPrompt";

export function useCurrentPrompt() {
  const [prompt, setPrompt] = useState(() => nextPrompt(getLastDonePromptId()));

  /** Records the shown prompt as finished and moves to the next one. */
  const advance = useCallback(() => {
    setLastDonePromptId(prompt.id);
    setPrompt(nextPrompt(prompt.id));
  }, [prompt.id]);

  return { prompt, advance };
}
