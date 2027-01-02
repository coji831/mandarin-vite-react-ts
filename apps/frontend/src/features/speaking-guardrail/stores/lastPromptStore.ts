/**
 * @file stores/lastPromptStore.ts
 * @description The last phrase prompt finished with Done on this device (Epic 56 Story 56-5). Blocked storage is
 *   never thrown into the UI: the first prompt then comes round again.
 */
export const LAST_PROMPT_STORAGE_KEY = "speakingGuardrail.lastDonePromptId";

export function getLastDonePromptId(): string | null {
  try {
    return localStorage.getItem(LAST_PROMPT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setLastDonePromptId(promptId: string): void {
  try {
    localStorage.setItem(LAST_PROMPT_STORAGE_KEY, promptId);
  } catch {
    // Storage full or blocked: the next visit starts from the same prompt.
  }
}
