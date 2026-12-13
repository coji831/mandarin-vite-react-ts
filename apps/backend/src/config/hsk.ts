/**
 * @file apps/backend/src/config/hsk.ts
 * @description Resolves the HSK syllabus the API reports counts against, once at
 * module load, from HSK_SYLLABUS with the 2025 syllabus as the default.
 * Story 27.5: HSK counts and the syllabus flag.
 */

import { DEFAULT_HSK_SYLLABUS, HSK_SYLLABUSES } from "@mandarin/shared-constants";

type HskSyllabus = (typeof HSK_SYLLABUSES)[keyof typeof HSK_SYLLABUSES];

const configured: string = process.env.HSK_SYLLABUS ?? DEFAULT_HSK_SYLLABUS;

const known: readonly string[] = Object.values(HSK_SYLLABUSES);
if (!known.includes(configured)) {
  throw new Error(`unknown HSK_SYLLABUS: ${configured}`);
}

// No consumer in this epic — epic 46 (HSK exam prep) reads the selected standard; recorded as constant-only until then.
export const HSK_SYLLABUS: HskSyllabus = configured as HskSyllabus;
