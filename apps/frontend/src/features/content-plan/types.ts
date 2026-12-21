/**
 * @file features/content-plan/types.ts
 * @description View states of the dashboard ContentPlanStrip (Epic 44 / Story 44-07). Distinct from Epic 35's
 * DailyPlanStrip and its `DailyPlanState`. `hidden` is the guest state: the container renders nothing.
 */
export type ContentPlanState = "hidden" | "loading" | "populated" | "empty" | "error" | "offline";
