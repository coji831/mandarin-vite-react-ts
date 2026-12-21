/**
 * @file apps/backend/src/modules/ai/types/ai-tasks.ts
 * @description The closed set of AI gateway tasks (Epic 34 / Story 34-2
 *   routing flag defaults; re-exported by the gateway contract in Story 34-4).
 *   Declared here so the flag defaults do not depend on the prompt registry.
 */

export const AI_TASKS = [
  "mnemonic_story",
  "quiz_feedback",
  "passage_generation",
  "explain",
  "made_for_you",
  "conversation_turn",
  "exam_prep_summary",
  "daily_plan_summary",
  "c17_judge",
  "tts",
] as const;

export type AITask = (typeof AI_TASKS)[number];
