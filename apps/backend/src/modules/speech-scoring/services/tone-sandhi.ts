/**
 * @file apps/backend/src/modules/speech-scoring/services/tone-sandhi.ts
 * @description Seam-level neutral-tone and tone-sandhi rule set (Epic 31 /
 * Story 31-2, AC5). This is the documented M1 half of the AC: the vendor's
 * neutral-tone / tone-sandhi failure-mode quantification is the M2 Q11 record.
 *
 * Rules covered:
 *
 * - **Third-tone sandhi (三声变调):** in a run of third tones, every syllable
 *   except the last is spoken as a second tone (3+3 → 2+3; 3+3+3 → 2+2+3).
 * - **一/不 sandhi (一/不变调):** 一 (`yi`, dictionary tone 1) is spoken as tone
 *   2 before a fourth tone and as tone 4 before tones 1, 2 or 3; 不 (`bu`,
 *   dictionary tone 4) is spoken as tone 2 before a fourth tone and as tone 4
 *   otherwise.
 * - **Neutral tone (轻声, tone 5):** neutral tones are preserved by every rule
 *   and never changed. A neutral-tone syllable has **no fixed pitch target**:
 *   it is judged as an unstressed syllable and is never required to carry one
 *   of the four lexical contours. A neutral tone following 一 or 不 leaves that
 *   syllable at its dictionary tone because the neutral syllable has no
 *   lexical contour to trigger a sandhi change against.
 *
 * The rules operate on pinyin syllables and tone numbers, so `basePinyin`
 * cannot distinguish homophones that share a syllable spelling (e.g. 衣 vs 一).
 * Callers pass the dictionary tone numbers alongside the pinyin syllables.
 */

/** The five scored tones: the four lexical tones plus neutral tone (轻声). */
export type ScoredTone = 1 | 2 | 3 | 4 | 5;

const NEUTRAL_TONE: ScoredTone = 5;
const THIRD_TONE: ScoredTone = 3;
const SECOND_TONE: ScoredTone = 2;
const FIRST_TONE: ScoredTone = 1;
const FOURTH_TONE: ScoredTone = 4;

/** True for neutral tone (轻声, tone 5) — no fixed pitch target. */
export function isNeutralTone(tone: ScoredTone): boolean {
  return tone === NEUTRAL_TONE;
}

/**
 * Parse a tone pattern such as `"1+2"` into tone numbers. Malformed tokens
 * (anything other than a single digit 1–5) are dropped.
 */
export function parseTonePattern(pattern: string): ScoredTone[] {
  if (typeof pattern !== "string") return [];
  const tones: ScoredTone[] = [];
  for (const part of pattern.split("+")) {
    const token = part.trim();
    if (!/^[1-5]$/.test(token)) continue;
    tones.push(Number(token) as ScoredTone);
  }
  return tones;
}

/**
 * Apply third-tone sandhi (三声变调): in a run of third tones, every syllable
 * except the last is spoken as a second tone. Neutral tones do not trigger or
 * receive the change (a run ends at a neutral tone).
 */
export function applyThirdToneSandhi(tones: readonly ScoredTone[]): ScoredTone[] {
  const spoken = [...tones];
  for (let index = 0; index < spoken.length - 1; index += 1) {
    if (spoken[index] === THIRD_TONE && spoken[index + 1] === THIRD_TONE) {
      spoken[index] = SECOND_TONE;
    }
  }
  return spoken;
}

/**
 * Strip tone marks (Unicode NFD + combining marks), tone digits and
 * whitespace, and lowercase the syllable: `"bù"` → `"bu"`, `"yī"` → `"yi"`,
 * `"ma5"` → `"ma"`.
 */
export function basePinyin(syllable: string): string {
  if (typeof syllable !== "string") return "";
  return syllable
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[0-9]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * Apply 一/不 sandhi to dictionary tones (or tones already passed through
 * third-tone sandhi):
 *
 * - 一 (`yi`, dictionary tone 1) → 2 before a fourth tone, 4 before tones
 *   1/2/3; unchanged before a neutral tone or at the end.
 * - 不 (`bu`, dictionary tone 4) → 2 before a fourth tone, 4 otherwise.
 * - Neutral tones (5) are never changed.
 */
export function applyYiBuSandhi(
  syllables: readonly string[],
  tones: readonly ScoredTone[],
): ScoredTone[] {
  const spoken = [...tones];
  for (let index = 0; index < spoken.length; index += 1) {
    const tone = spoken[index];
    if (tone === undefined || isNeutralTone(tone)) continue;
    const base = basePinyin(syllables[index] ?? "");
    const next = spoken[index + 1];

    if (base === "yi" && tone === FIRST_TONE) {
      if (next === FOURTH_TONE) {
        spoken[index] = SECOND_TONE;
      } else if (next === FIRST_TONE || next === SECOND_TONE || next === THIRD_TONE) {
        spoken[index] = FOURTH_TONE;
      }
      continue;
    }

    if (base === "bu" && tone === FOURTH_TONE) {
      spoken[index] = next === FOURTH_TONE ? SECOND_TONE : FOURTH_TONE;
    }
  }
  return spoken;
}

/**
 * Expected spoken tones for a drill: dictionary tones with third-tone sandhi
 * and 一/不 sandhi applied. Neutral tone (5, 轻声) is preserved — it has no
 * fixed pitch target, is judged as an unstressed syllable, and is never
 * required to carry one of the four lexical contours.
 */
export function expectedSpokenTones(
  syllables: readonly string[],
  dictionaryTones: readonly ScoredTone[],
): ScoredTone[] {
  const afterThirdToneSandhi = applyThirdToneSandhi(dictionaryTones);
  return applyYiBuSandhi(syllables, afterThirdToneSandhi);
}
