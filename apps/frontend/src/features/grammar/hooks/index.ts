/**
 * @file hooks/index.ts
 * @description Barrel exports for Grammar feature hooks.
 * Story 22.3: Grammar UI
 *
 * Only re-exports — no inline definitions.
 */

export { useGrammar, useGrammarDetail } from "./useGrammar";
export type { UseGrammarReturn, UseGrammarDetailReturn } from "./useGrammar";
export { useGrammarByLevel } from "./useGrammarByLevel";
export type { GrammarByLevelStatus, UseGrammarByLevelResult } from "./useGrammarByLevel";
export { useHskGrammarLevel } from "./useHskGrammarLevel";
export type { UseHskGrammarLevelResult } from "./useHskGrammarLevel";
