/**
 * @file features/hsk/utils/hskView.ts
 * @description Which HSK page state to draw (Epic 55 / Story 55-8). Pure: the hook gathers the loading, error and count
 *   facts, and this decides the frame. `new` is a signed-in learner with no studied words (`hsk-new`); a guest always
 *   gets the guest frame and never calls the server.
 */
import type { ProgressSummary } from "@mandarin/shared-types";

export type HskView = "loading" | "error" | "guest" | "new" | "resume" | "ready";

export interface HskViewFacts {
  authLoading: boolean;
  signedIn: boolean;
  progressStatus: "loading" | "ready" | "failed";
  goalStatus: "loading" | "ready" | "failed";
  summary: ProgressSummary | null;
  /** A daily run is saved and the learner has not left its frame. */
  resume: boolean;
}

export function deriveHskView(facts: HskViewFacts): HskView {
  if (facts.authLoading) return "loading";
  if (!facts.signedIn) return "guest";
  if (facts.progressStatus === "failed" || facts.goalStatus === "failed") return "error";
  if (facts.progressStatus === "loading" || facts.goalStatus === "loading") return "loading";
  if (!facts.summary) return "error";
  if (facts.resume) return "resume";
  // The `hsk-new` frame has no level picker, so only HSK 1 uses it; another level keeps the picker to switch back.
  return facts.summary.level === 1 && facts.summary.words.read === 0 ? "new" : "ready";
}

/** HSK 1 words not yet read, never below zero. */
export function wordsLeft(summary: ProgressSummary): number {
  return Math.max(0, summary.words.total - summary.words.read);
}
