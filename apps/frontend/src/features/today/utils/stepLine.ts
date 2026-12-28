/**
 * @file features/today/utils/stepLine.ts
 * @description The plan-card line (Epic 51 / Story 51-4), in the wireframe's wording: the words the run reviews (due and
 *   new together), then what the run does with them.
 */
import type { DailyStepList, Focus } from "@mandarin/shared-types";

function plural(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

/** The words one run reviews. */
export function runWordCount(stepList: DailyStepList): number {
  return stepList.steps.reduce((sum, step) => sum + step.count, 0);
}

/** "Review 14 words · Read 1 short story · Use 1 word"; the HSK line names its writing and passage. */
export function planLine(stepList: DailyStepList, focus: Focus, writeCount: number): string {
  const review = `Review ${plural(runWordCount(stepList), "word")}`;
  const rest =
    focus === "hsk"
      ? [...(writeCount > 0 ? [`Write ${plural(writeCount, "character")}`] : []), "Read 1 passage"]
      : ["Read 1 short story", "Use 1 word"];
  return [review, ...rest].join(" · ");
}
