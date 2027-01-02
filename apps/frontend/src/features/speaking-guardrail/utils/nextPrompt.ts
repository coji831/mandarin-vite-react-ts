/**
 * @file utils/nextPrompt.ts
 * @description Finds a prompt by id, and the prompt after the last one finished, wrapping; the first when none or
 *   unknown (Epic 56 56-5).
 */
import { SPEAKING_PHRASE_PROMPTS, type SpeakingPhrasePrompt } from "@mandarin/shared-constants";

export function findPrompt(id: string | null | undefined): SpeakingPhrasePrompt | undefined {
  return SPEAKING_PHRASE_PROMPTS.find((prompt) => prompt.id === id);
}

export function nextPrompt(lastDoneId: string | null): SpeakingPhrasePrompt {
  const last = SPEAKING_PHRASE_PROMPTS.findIndex((prompt) => prompt.id === lastDoneId);
  return SPEAKING_PHRASE_PROMPTS[(last + 1) % SPEAKING_PHRASE_PROMPTS.length];
}
