/**
 * @file features/session/index.ts
 * @description Public surface of the session feature (Epic 51). Story 51-3 adds the word sheet;
 * the session run arrives in later stories.
 */
export { WordSheet } from "./components";
export type { WordSheetProps } from "./components";
export { useWordSheet } from "./hooks";
export type { UseWordSheetResult } from "./hooks";
