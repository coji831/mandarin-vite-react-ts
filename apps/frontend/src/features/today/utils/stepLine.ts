/**
 * @file features/today/utils/stepLine.ts
 * @description The plan-card line for one daily step (Epic 51 / Story 51-4). Only the two kinds the daily step list
 *   returns have a line; the wording follows the wireframe ("Review 14 words", "Learn 4 new words").
 */
import type { DailyStep } from "@mandarin/shared-types";

function plural(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

export function stepLine(step: DailyStep): string {
  if (step.kind === "review_due") return `Review ${plural(step.count, "word")}`;
  return `Learn ${plural(step.count, "new word")}`;
}
