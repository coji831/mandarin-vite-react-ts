/**
 * Foundations feature — character foundations learning path
 * Story 18.1: Foundations Page Structure
 * Story 18.2: Pinyin System Guide
 * Story 18.3: Tones Reference & Practice
 *
 * Provides the foundations page with Pinyin, Tones, Strokes, and Animations tabs.
 * Phase-gated as the first content area in Phase 1.
 */

// Components (pinyin, tones, strokes, animations — re-exported through component barrel)
export {
  InitialsGrid,
  FinalsGrid,
  CombinationDisplay,
  SlidingPinyinGrid,
  PinyinCell,
  ToneCell,
  ToneContourCard,
  TonePairDrills,
  ToneChangeRules,
  SandhiDrill,
  FoundationsProgressBar,
  BasicStrokesGrid,
  StrokeRulesList,
  AnimationCanvas,
  AnimationControls,
  StrokeBreakdown,
  StrokeRulesDisplay,
  StrokeReferenceContent,
  CharacterSearchBar,
  AnimationPanel,
  SuggestionPanel,
  PictographGallery,
  PictographMatchGame,
  BLUEPRINT_STEPS,
  BlueprintStepper,
  BlueprintStepBody,
} from "./components";
export type { BlueprintStep, BlueprintStepId } from "./components";
export { useDragToPan } from "./hooks/useDragToPan";
export { useFoundationsProgress } from "./hooks/useFoundationsProgress";
export {
  useBlueprintPosition,
  readBlueprintPosition,
  writeBlueprintPosition,
  clearBlueprintPosition,
  isBlueprintStepId,
} from "./hooks/useBlueprintPosition";
export type { BlueprintPosition } from "./hooks/useBlueprintPosition";
export { isValidHanzi } from "./hooks/useCharacterSearch";
export { useStrokeReferenceData } from "./hooks/useStrokeReferenceData";
export { useStrokeCharacter } from "./hooks/useStrokeCharacter";
export type { UseStrokeCharacterResult } from "./hooks/useStrokeCharacter";
export { foundationsService } from "./services/foundationsService";
export { getSandhiDrillQuestions } from "./services/sandhiDrillService";
export type { DrillQuestion } from "./services/sandhiDrillService";
export {
  TONE_COLORS,
  TONE_LABELS,
  TONE_SYMBOLS,
  getCombination,
  extractToneNumber,
  stripToneMarks,
  getToneVowelIndex,
} from "./utils/pinyinUtils";
export {
  loadStrokeData,
  getCachedStrokeData,
  clearStrokeDataCache,
} from "./utils/strokeDataLoader";
export type { FoundationProgress, PhaseGate, PinyinTonesPool } from "./types";
export type {
  PinyinInitial,
  PinyinFinal,
  PinyinCombination,
  PinyinData,
  ToneDefinition,
  TonePairDrill,
  ToneRuleExample,
  ToneRule,
  ToneData,
} from "./types";
export { usePinyinTonesPool, useTonesTab } from "./hooks";
