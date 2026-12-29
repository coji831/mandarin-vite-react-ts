/**
 * @file features/today/utils/todayScreen.ts
 * @description Chooses which Today screen to draw (Epic 51 / Story 51-5). A pure function so the precedence is tested
 *   without rendering. Offline wins over a failed load: a request that failed because the device is offline shows the
 *   offline notice, not the error.
 */
import type { DailyStepList, SessionRunSnapshot } from "@mandarin/shared-types";
import type { TodayStepListStatus } from "../hooks/useTodayView";

export type TodayScreen = "loading" | "offline" | "error" | "resume" | "back" | "done" | "ready";

/** Days without a review after which Today offers a small session (Epic 51 question 5). */
export const BACK_AFTER_DAYS = 3;

export interface ResolveTodayScreenInput {
  online: boolean;
  stepListStatus: TodayStepListStatus;
  stepList: DailyStepList | null;
  /** The saved daily run, or null (story 51-9). */
  savedRun?: SessionRunSnapshot | null;
  /** Status of the saved-run read; a run still loading holds the loading screen. Defaults to ready. */
  savedRunStatus?: TodayStepListStatus;
  /** True when a run was finished today on this device. */
  finishedToday?: boolean;
}

/**
 * Chooses the Today screen. Offline wins; a saved run shows the resume screen before the done and plan screens (story
 * 51-9), after the step list's own loading and error states.
 */
export function resolveTodayScreen({
  online,
  stepListStatus,
  stepList,
  savedRun = null,
  savedRunStatus = "ready",
  finishedToday = false,
}: ResolveTodayScreenInput): TodayScreen {
  if (!online) return "offline";
  if (stepListStatus === "loading" || savedRunStatus === "loading") return "loading";
  if (stepListStatus === "failed") return "error";
  if (savedRun) return "resume";
  if (stepList && stepList.steps.length === 0) return "done";
  // After a finished run only new words may be left; they wait for tomorrow.
  if (finishedToday && stepList && !stepList.steps.some((step) => step.kind === "review_due")) {
    return "done";
  }
  if ((stepList?.daysSinceLastActivity ?? 0) >= BACK_AFTER_DAYS) return "back";
  return "ready";
}
