/**
 * @file hooks/useCurrentPrompt.ts
 * @description The prompt the learner is on, from this device's last Done (Epic 56 Story 56-5).
 */
import { useCallback, useState } from "react";
import { getLastDonePromptId, setLastDonePromptId } from "../stores/lastPromptStore";
import { nextPrompt } from "../utils/nextPrompt";

export function useCurrentPrompt() {
  const [prompt] = useState(() => nextPrompt(getLastDonePromptId()));

  /** Records the shown prompt as finished; the next screen to mount shows the one after it. */
  const markDone = useCallback(() => setLastDonePromptId(prompt.id), [prompt.id]);

  return { prompt, markDone };
}
