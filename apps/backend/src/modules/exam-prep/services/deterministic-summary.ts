/**
 * @file apps/backend/src/modules/exam-prep/services/deterministic-summary.ts
 * @description The template summary of a scored mock (Epic 46 / Story 46-8). Pure; guests, quota refusals, model errors
 *   and Guardian rejections all fall back to it. It reads the same pass line as the prediction.
 */
import { PREDICTION_PASS_THRESHOLD, type MockScore } from "../types/index.js";

/** One English sentence from the score alone: the result, the pass line, and what to revise. */
export function deterministicSummary(score: MockScore): string {
  const head = `HSK ${score.level} ${score.part}: ${score.correct} of ${score.total} correct (${score.scaledScore}%).`;
  if (score.total === 0) {
    return `HSK ${score.level} ${score.part}: no questions were scored.`;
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
