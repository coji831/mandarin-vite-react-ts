/**
 * @file constants/readerMode.ts
 * @description Pure predicates over the server render mode (Epic 39 / Story 39-4).
 * Fail closed: a missing or unknown mode (null/undefined) shows no Pinyin
 * transcript, no pinyin toggle and no pills.
 */
import type { ReaderMode } from "../types/api";

/** Every mode the server may send. Used to reject unknown wire values. */
export const READER_MODES: readonly ReaderMode[] = [
  "pinyin_assisted",
  "rolling_preview",
  "clean_hanzi",
];

/** Narrows an untrusted wire value to a known ReaderMode. */
export function isReaderMode(value: unknown): value is ReaderMode {
  return typeof value === "string" && (READER_MODES as readonly string[]).includes(value);
}

/** Transcript Pinyin line and its toggle are offered only in these modes. */
export function showsPinyinTranscript(mode: ReaderMode | null | undefined): boolean {
  return mode === "pinyin_assisted" || mode === "rolling_preview";
}

/** Inline pills render only in rolling_preview (and only on pillEligible tokens). */
export function showsPills(mode: ReaderMode | null | undefined): boolean {
  return mode === "rolling_preview";
}
