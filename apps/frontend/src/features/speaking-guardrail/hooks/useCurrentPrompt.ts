/**
 * @file hooks/useCurrentPrompt.ts
 * @description The prompt the learner is on, from this device's last Done, or the one asked for by id (Epic 56
 *   Story 56-5).
 */
import { useCallback, useState } from "react";
import { getLastDonePromptId, setLastDonePromptId } from "../stores/lastPromptStore";
import { findPrompt, nextPrompt } from "../utils/nextPrompt";

export function useCurrentPrompt(redoPromptId?: string) {
  const [prompt] = useState(() => findPrompt(redoPromptId) ?? nextPrompt(getLastDonePromptId()));

  /** Records the shown prompt as finished; the next screen to mount shows the one after it. */
  const markDone = useCallback(() => setLastDonePromptId(prompt.id), [prompt.id]);

  return { prompt, markDone };
}
