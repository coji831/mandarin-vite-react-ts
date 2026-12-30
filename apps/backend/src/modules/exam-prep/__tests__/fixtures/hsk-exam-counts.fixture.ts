/**
 * @file apps/backend/src/modules/exam-prep/__tests__/fixtures/hsk-exam-counts.fixture.ts
 * @description Locked fixtures for Epic 46 / Story 46-4 (S-16 settlement). The measured counts
 *   below are recorded here, not in the seed manifest, and the manifest and `verify-pipeline.ts`
 *   are not edited. A change to the seed or to the 2025 series must fail the fixture test and be
 *   re-measured deliberately.
 */

/** 2025 syllabus word labels, levels 1-6 (cumulative). */
export const LOCKED_2025_WORD_LABELS = [300, 500, 1000, 2000, 3600, 5400] as const;

/** 2025 recognition characters, levels 1-6 (cumulative); the ceiling above level 6 is 3,088. */
export const LOCKED_2025_RECOGNITION_CHARACTERS = [246, 371, 655, 1096, 1527, 1940] as const;

/**
 * Measured over `content/seed/phase2/word-hsk-levels.json` and `words.json` (2026-12-22;
 * re-measured 2026-12-29 after Epic 54 / Story 54-1 added 16 HSK 1-2 dictionary words).
 */
export const LOCKED_HSK12_DATASET = {
  junctionRowsAllLevels: 11058,
  junctionRowsHsk12: 1277,
  distinctWordsHsk12: 1260,
  /** Distinct HSK 1-2 words with glyph, pinyin and meaning: the exam-item pool upper bound. */
  authoredItemWordsHsk12: 1254,
} as const;
