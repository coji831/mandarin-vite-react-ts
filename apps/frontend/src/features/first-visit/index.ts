/**
 * @file features/first-visit/index.ts
 * @description Public surface of the first-visit feature (Epic 52 / Story 52-2): the start screen and its guard.
 */
export { StartScreen } from "./components/StartScreen";
export { RegisteredOnlyRoute } from "./components/RegisteredOnlyRoute";
export { putFirstRunSkip } from "./services/firstRunService";
