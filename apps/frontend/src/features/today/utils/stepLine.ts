/**
 * @file features/today/utils/stepLine.ts
 * @description The plan-card line (Epic 51 / Story 51-4), in the wireframe's wording: the words the run reviews (due and
 *   new together), then what the run does with them.
 */
import type { DailyStepList, Focus } from "@mandarin/shared-types";

function plural(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

/** The words one run reviews: the review and new-word steps only; the read step is not a word (Story 54-6). */
export function runWordCount(stepList: DailyStepList): number {
  return stepList.steps.reduce((sum, step) => (step.kind === "read" ? sum : sum + step.count), 0);
}

/**
 * "Review 14 words · Read 1 short story · Use 1 word"; the HSK line names its writing and passage. The review part is
 * left out when no word is due or new, and the read part only when the run has a read step (Story 54-6).
 */
export function planLine(stepList: DailyStepList, focus: Focus, writeCount: number): string {
  const words = runWordCount(stepList);
  const hasRead = stepList.steps.some((step) => step.kind === "read");
  const parts: string[] = [];
  if (words > 0) parts.push(`Review ${plural(words, "word")}`);
  if (focus === "hsk") {
    if (writeCount > 0) parts.push(`Write ${plural(writeCount, "character")}`);
    if (hasRead) parts.push("Read 1 passage");
  } else {
    if (hasRead) parts.push("Read 1 short story");
    parts.push("Use 1 word");
  }
  return parts.join(" · ");
}
