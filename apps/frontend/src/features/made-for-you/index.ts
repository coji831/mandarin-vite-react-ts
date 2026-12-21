/**
 * @file features/made-for-you/index.ts
 * @description Made-for-You feature barrel (Epic 44 / Story 44-07). The page composes these; the strip on the dashboard
 * does not use them.
 */
export { MadeForYouPanel } from "./components";
export type { MadeForYouPanelProps } from "./components";
export { useMadeForYou, formatResetTime } from "./hooks";
export type { UseMadeForYouResult } from "./hooks";
export type { MadeForYouStatus } from "./types";
