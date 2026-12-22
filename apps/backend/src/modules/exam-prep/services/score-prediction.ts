/**
 * @file apps/backend/src/modules/exam-prep/services/score-prediction.ts
 * @description Pure deterministic score prediction for Epic 46 / Story 46-6: per part, the
 *   predicted scaled score is the accuracy percent of the latest completed attempt at that level;
 *   at or above `PREDICTION_PASS_THRESHOLD` the band is `pass`, below it `not_yet`. A part with no
 *   usable attempt is an explicit `none`. An incomplete attempt (no items, or a score outside
 *   `0..total`, or an unreadable timestamp) is ignored.
 */
import {
  EXAM_PARTS,
  PREDICTION_PASS_THRESHOLD,
  type PartPrediction,
  type PredictionAttempt,
  type ScorePrediction,
} from "../types/index.js";

export function isCompleteAttempt(attempt: PredictionAttempt): boolean {
  return (
    Number.isInteger(attempt.score) &&
    Number.isInteger(attempt.total) &&
    attempt.total > 0 &&
    attempt.score >= 0 &&
    attempt.score <= attempt.total &&
    Number.isFinite(Date.parse(attempt.completedAt))
  );
}

export function predictScores(
  level: number,
  attempts: readonly PredictionAttempt[],
): ScorePrediction {
  const parts: PartPrediction[] = EXAM_PARTS.map((part) => {
    let latest: PredictionAttempt | undefined;
    for (const attempt of attempts) {
      if (attempt.part !== part || !isCompleteAttempt(attempt)) continue;
      if (!latest || Date.parse(attempt.completedAt) > Date.parse(latest.completedAt)) {
        latest = attempt;
      }
    }
    if (!latest) return { part, status: "none" };
    const predictedScore = Math.round((latest.score / latest.total) * 100);
    return {
      part,
      status: "predicted",
      predictedScore,
      band: predictedScore >= PREDICTION_PASS_THRESHOLD ? "pass" : "not_yet",
      basedOn: { score: latest.score, total: latest.total, completedAt: latest.completedAt },
    };
  });
  return { level, parts };
}
