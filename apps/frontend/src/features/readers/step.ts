/**
 * @file features/readers/step.ts
 * @description What a run's read step takes from readers, without the reader screens: importing the
 *   feature barrel from here made every test of the app depend on every reader screen.
 */
export { SentenceDisplay } from "./components/SentenceDisplay";
export { PLAYBACK_SPEEDS } from "./constants";
export { useRecordReveal } from "./hooks/useRecordReveal";
export { useSaveWord, type UseSaveWordResult } from "./hooks/useSaveWord";
export { useWordLookup, type UseWordLookupResult } from "./hooks/useWordLookup";
export { fetchPassages, fetchPassageDetail } from "./services/passageService";
export type { PassageSummary, SentenceData, WordLookupResponse, WordSource } from "./types";
