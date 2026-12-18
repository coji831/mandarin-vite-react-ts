/**
 * Mastery seam contract (Epic 35 / Story 35-1, D1).
 *
 * One locked predicate for mastery: `audio_spoken` only, stability >= 21 days,
 * >= 3 successful productions across >= 2 sessions. Pure and DB-agnostic —
 * callers read rows from Prisma and pass them in; field names equal the Prisma
 * columns so a row passes straight through.
 */

export const MASTERY_THRESHOLDS = Object.freeze({
  audio_spoken: Object.freeze({
    minStabilityDays: 21,
    minSuccessfulProductions: 3,
    minSessions: 2,
  }),
});

/**
 * @param {{
 *   skillDimension?: string | null,
 *   stabilityDays?: number | null,
 *   productionSuccessCount?: number,
 *   productionSessionCount?: number,
 * } | null | undefined} evidence
 * @returns {boolean} true only for a mastered `audio_spoken` row.
 */
export function isMastered(evidence) {
  if (evidence == null || evidence.skillDimension !== "audio_spoken") return false;

  const thresholds = MASTERY_THRESHOLDS.audio_spoken;
  return (
    (evidence.stabilityDays ?? 0) >= thresholds.minStabilityDays &&
    (evidence.productionSuccessCount ?? 0) >= thresholds.minSuccessfulProductions &&
    (evidence.productionSessionCount ?? 0) >= thresholds.minSessions
  );
}

/**
 * Build the studied-item key set from learner SRS rows.
 *
 * Keys are `${itemType}:${itemId}`; only rows with `studyCount > 0` count.
 * `skillDimension` narrows to one dimension; `masteredOnly` keeps only rows
 * that pass the locked mastery predicate.
 *
 * @param {readonly {
 *   itemType: string,
 *   itemId: string,
 *   skillDimension?: string | null,
 *   studyCount: number,
 *   stabilityDays?: number | null,
 *   productionSuccessCount?: number,
 *   productionSessionCount?: number,
 * }[]} rows
 * @param {{ skillDimension?: string, masteredOnly?: boolean }} [query]
 * @returns {ReadonlySet<string>}
 */
export function getStudiedSet(rows, query = {}) {
  const { skillDimension, masteredOnly = false } = query ?? {};
  const studied = new Set();

  for (const row of rows ?? []) {
    if (!(row.studyCount > 0)) continue;
    if (skillDimension !== undefined && row.skillDimension !== skillDimension) continue;
    if (masteredOnly && !isMastered(row)) continue;
    studied.add(`${row.itemType}:${row.itemId}`);
  }

  return studied;
}
