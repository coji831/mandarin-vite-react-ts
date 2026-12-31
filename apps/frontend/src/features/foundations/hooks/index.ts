/**
 * @file hooks/index.ts
 * @description Hook exports for the Foundations feature
 * Story 18.1: Foundations Page Structure
 * Story 18.4: Stroke Order Reference & Animations
 */

export { useFoundationsProgress } from "./useFoundationsProgress";
export { useBlueprintContent } from "./useBlueprintContent";
export {
  useBlueprintPosition,
  readBlueprintPosition,
  writeBlueprintPosition,
  clearBlueprintPosition,
  isBlueprintStepId,
} from "./useBlueprintPosition";
export type { BlueprintPosition } from "./useBlueprintPosition";
export { useHanziWriter } from "shared/components";
export { useStrokeReferenceData } from "./useStrokeReferenceData";
export { isValidHanzi } from "./useCharacterSearch";
export { usePinyinTonesPool } from "./usePinyinTonesPool";
export type { UsePinyinTonesPoolResult } from "./usePinyinTonesPool";
export { useTonesTab } from "./useTonesTab";
export type { UseTonesTabResult } from "./useTonesTab";
export { useStrokeCharacter, DEFAULT_STROKE_CHARACTER } from "./useStrokeCharacter";
export type { UseStrokeCharacterResult } from "./useStrokeCharacter";
