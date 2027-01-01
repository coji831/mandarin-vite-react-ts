/**
 * @file features/quick-test/hooks/index.ts
 * @description Barrel for the quick test hooks.
 */
export { useQuickTestIntro } from "./useQuickTestIntro";
export type { QuickTestIntroStatus, UseQuickTestIntroResult } from "./useQuickTestIntro";
export { useQuickTestQuestion } from "./useQuickTestQuestion";
export type { QuickTestSubmitStatus, UseQuickTestQuestionResult } from "./useQuickTestQuestion";
export { useQuickTestUndo } from "./useQuickTestUndo";
export type { QuickTestUndoStatus, UseQuickTestUndoResult } from "./useQuickTestUndo";
export { useQuickTestResult } from "./useQuickTestResult";
export type { UseQuickTestResultResult } from "./useQuickTestResult";
