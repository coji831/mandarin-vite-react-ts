/**
 * @file features/today/utils/todayScreen.ts
 * @description Chooses which Today screen to draw (Epic 51 / Story 51-5). A pure function so the precedence is tested
 *   without rendering. Offline wins over a failed load: a request that failed because the device is offline shows the
 *   offline notice, not the error.
 */
import type { DailyStepList } from "@mandarin/shared-types";
import type { TodayStepListStatus } from "../hooks/useTodayView";

export type TodayScreen = "loading" | "offline" | "error" | "done" | "ready";

export interface ResolveTodayScreenInput {
  online: boolean;
  stepListStatus: TodayStepListStatus;
  stepList: DailyStepList | null;
}

export function resolveTodayScreen({
  online,
  stepListStatus,
  stepList,
}: ResolveTodayScreenInput): TodayScreen {
  if (!online) return "offline";
  if (stepListStatus === "loading") return "loading";
  if (stepListStatus === "failed") return "error";
  if (stepList && stepList.steps.length === 0) return "done";
  return "ready";
}
