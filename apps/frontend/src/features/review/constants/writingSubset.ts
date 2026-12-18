/**
 * @file features/review/constants/writingSubset.ts
 * @description Pinned copy for the Standard HSK review surfaces
 * (Epic 35 / Story 35-15, D11 / AC9).
 *
 * Single source for the writing-subset line rendered on the `/practices/review`
 * overview entry and in `ReviewComplete` — only when
 * `phaseGate.track === "standard_hsk"`. The string is exact (en dash U+2013 in
 * `1–2`, colon after "Subset", parentheses around the 80 % clause); never
 * reword it.
 */

/** AC9 — exact writing-subset copy; do not reword. */
export const WRITING_SUBSET_COPY =
  "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)";
