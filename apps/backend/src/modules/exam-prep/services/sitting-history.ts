/**
 * @file apps/backend/src/modules/exam-prep/services/sitting-history.ts
 * @description Pure grouping for Epic 55 / Story 55-5: stored part rows become whole-mock sittings
 *   (one submit = one sitting = both parts, 40 items). A legacy row (no sitting id, written before
 *   55-5) is its own sitting and is never shown as a complete mock. Pass or fail is read at
 *   `PREDICTION_PASS_THRESHOLD` over the whole mock only.
 */
import {
  EXAM_PARTS,
  PREDICTION_PASS_THRESHOLD,
  type ExamAttemptView,
  type ExamMiss,
  type ExamSittingPartView,
  type ExamSittingView,
  type MockItemResult,
} from "../types/index.js";

/** The key a row's sitting is grouped under: its sitting id, or its own id for a legacy row. */
export function sittingKeyOf(row: ExamAttemptView): string {
  return row.sittingId ?? row.id;
}

/** Rows grouped by sitting, in the order each sitting first appears (newest first from the store). */
export function groupBySitting(
  rows: readonly ExamAttemptView[],
): Array<{ key: string; rows: ExamAttemptView[] }> {
  const groups = new Map<string, ExamAttemptView[]>();
  for (const row of rows) {
    const key = sittingKeyOf(row);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return [...groups].map(([key, groupRows]) => ({ key, rows: groupRows }));
}

/** One sitting as the results screen reads it. The rows are one sitting's part rows. */
export function buildSitting(key: string, rows: readonly ExamAttemptView[]): ExamSittingView {
  const parts: ExamSittingPartView[] = [];
  for (const part of EXAM_PARTS) {
    const row = rows.find((candidate) => candidate.part === part);
    if (!row) continue;
    parts.push({
      part,
      score: row.score,
      total: row.total,
      scaledScore: row.scaledScore,
      misses: row.misses,
    });
  }
  const complete = parts.length === EXAM_PARTS.length;
  const total = parts.reduce((sum, part) => sum + part.total, 0);
  const correct = parts.reduce((sum, part) => sum + part.score, 0);
  const scaledScore = total === 0 ? 0 : Math.round((correct / total) * 100);
  const completedAt = rows.reduce(
    (latest, row) => (Date.parse(row.completedAt) > Date.parse(latest) ? row.completedAt : latest),
    rows[0]?.completedAt ?? new Date(0).toISOString(),
  );
  return {
    sittingId: key,
    level: rows[0]?.level ?? 0,
    completedAt,
    complete,
    total,
    correct,
    scaledScore,
    passThreshold: PREDICTION_PASS_THRESHOLD,
    passed: complete ? scaledScore >= PREDICTION_PASS_THRESHOLD : null,
    parts,
  };
}

/** The misses of one part: every item answered wrongly, or left unanswered. */
export function missesFor(results: readonly MockItemResult[], part: string): ExamMiss[] {
  return results
    .filter((result) => result.part === part && !result.correct)
    .map((result) => ({
      itemId: result.itemId,
      topic: result.topic,
      selectedOptionId: result.selectedOptionId,
      correctOptionId: result.correctOptionId,
    }));
}
