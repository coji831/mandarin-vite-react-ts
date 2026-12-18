/**
 * @file apps/backend/src/modules/quiz/utils/comprehension-answer.ts
 * @description Normalisation + matching for typed comprehension answers
 * (Epic 35 / Story 35-11, D9).
 *
 * Grading is server-side: the client submits what the learner typed and the
 * server compares it against the strategy's `acceptedAnswers`. Both sides are
 * normalised the same way before comparison:
 *   - Unicode NFKC (full-width IME glyphs / compatibility forms → canonical);
 *   - leading/trailing whitespace trimmed;
 *   - internal whitespace collapsed to a single ASCII space.
 *
 * Matching is then an EXACT (case-sensitive) string comparison. The
 * comprehension answers are Hanzi extracted from passage sentences, so case
 * does not arise for them; preserving case keeps the rule literal and
 * predictable.
 */

/**
 * Normalise a typed comprehension answer (or an accepted candidate) for
 * comparison: NFKC → trim → collapse internal whitespace.
 */
export function normalizeTypedComprehensionAnswer(value: string): string {
  if (typeof value !== "string") return "";
  return value.normalize("NFKC").trim().replace(/\s+/g, " ");
}

/**
 * Build the persisted/served `acceptedAnswers` list from candidate strings:
 * normalise each, drop empties, and de-duplicate while preserving order.
 */
export function buildAcceptedComprehensionAnswers(candidates: string[]): string[] {
  const seen = new Set<string>();
  const accepted: string[] = [];
  for (const candidate of candidates) {
    const normalized = normalizeTypedComprehensionAnswer(candidate);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    accepted.push(normalized);
  }
  return accepted;
}

/**
 * True when the learner's typed answer matches one of the accepted answers
 * after normalisation (NFKC + trim + collapse spaces, exact match).
 */
export function isAcceptedComprehensionAnswer(input: string, acceptedAnswers: string[]): boolean {
  const normalizedInput = normalizeTypedComprehensionAnswer(input);
  if (!normalizedInput) return false;
  return acceptedAnswers.some(
    (accepted) => normalizeTypedComprehensionAnswer(accepted) === normalizedInput,
  );
}
