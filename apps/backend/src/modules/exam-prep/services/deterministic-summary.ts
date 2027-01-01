/**
 * @file apps/backend/src/modules/exam-prep/services/deterministic-summary.ts
 * @description The template summary of a scored mock (Epic 46 / Story 46-8). Pure; guests, quota refusals, model errors
 *   and Guardian rejections all fall back to it. It reads the same pass line as the prediction.
 */
import { PREDICTION_PASS_THRESHOLD, type MockScore } from "../types/index.js";

const PART_LABEL: Record<MockScore["parts"][number]["part"], string> = {
  listening: "Listening",
  reading: "Reading",
};

/** One English sentence from the score alone: the result, the per-part split, the pass line, and what to revise. */
export function deterministicSummary(score: MockScore): string {
  const split = score.parts
    .map((part) => `${PART_LABEL[part.part]} ${part.correct} of ${part.total}`)
    .join(", ");
  const head = `HSK ${score.level} mock: ${score.correct} of ${score.total} correct (${score.scaledScore}%). ${split}.`;
  if (score.total === 0) {
    return `HSK ${score.level} mock: no questions were scored.`;
  }
  const wrong = score.total - score.correct;
  if (wrong === 0) {
    return `${head} Every answer was correct; try a higher level next.`;
  }
  const line =
    score.scaledScore >= PREDICTION_PASS_THRESHOLD
      ? `This is above the ${PREDICTION_PASS_THRESHOLD}% pass line.`
      : `This is below the ${PREDICTION_PASS_THRESHOLD}% pass line.`;
  return `${head} ${line} Review the ${wrong} missed ${wrong === 1 ? "item" : "items"} next.`;
}
