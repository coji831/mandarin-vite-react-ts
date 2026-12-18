/**
 * @file apps/backend/src/prompts/quiz-feedback/v1.ts
 * @description Quiz feedback prompt v1 (Epic 34 / Story 34-4). Preserves the
 *   pre-gateway tutor instructions and asks for the structured `{ text }` JSON
 *   response; timeout 5000 ms; `fallbackText` is the deterministic string
 *   callers returned before (shared `DEFAULT_FALLBACK` constant).
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";
import { DEFAULT_FALLBACK } from "../../shared/constants/ai.js";

export interface QuizFeedbackInput {
  wordId: string;
  userAnswer: string;
  correctAnswer: string;
  questionType: string;
}

export interface QuizFeedbackOutput {
  text: string;
}

export const quizFeedbackOutputSchema = z.object({
  text: z.string(),
});

export const quizFeedbackV1 = definePrompt<QuizFeedbackInput, QuizFeedbackOutput>({
  id: "quiz_feedback",
  version: "v1",
  task: "quiz_feedback",
  schema: quizFeedbackOutputSchema,
  schemaName: "quiz_feedback.v1",
  fallbackText: DEFAULT_FALLBACK,
  defaults: {
    timeoutMs: 5000,
  },
  build(input: QuizFeedbackInput): string {
    return `You are a Mandarin Chinese tutor. The student answered incorrectly.
    Question type: ${input.questionType}
    Student answered: "${input.userAnswer}"
    Correct answer: "${input.correctAnswer}"
    Explain the mistake briefly (2-3 sentences).

Respond ONLY with a valid JSON object in this exact format:
{
  "text": "The explanation here."
}

Do not include any text before or after the JSON object.`;
  },
});
