/**
 * @file apps/backend/src/modules/study/services/band-allocator.ts
 * @description Study-queue band allocator (Epic 35 / Story 35-5, D5).
 *
 * Pure integer allocation over the three closed study bands:
 *   - anchors at the midpoint shares 45 % / 42.5 % / 12.5 % (450 / 425 / 125
 *     per-mille) with largest-remainder integer rounding;
 *   - a short band takes what exists and spills the remainder in band order
 *     (`listening_speaking → reading_recognition → writing`), marking the
 *     queue `degraded: true` and partial bands `inBounds: false`;
 *   - the invariant is checked with integer arithmetic only
 *     (`count * 100` versus the integer-percent bound times the queue size).
 *
 * Anti-passive-grind (AC5): this allocation IS the rebalancer. The recognition
 * band can never consume the whole queue when listening/speaking and writing
 * candidates exist, because every band receives its anchored share first.
 *
 * Rounding caveat: for queue sizes 11, 12 and 13 no integer triple fits inside
 * the 40–50 % / 40–45 % / 10–15 % bounds at all (e.g. at n = 11 the reading
 * band would need 4.4–4.95 items). Those sizes are reported `degraded: true`
 * with the out-of-bounds bands flagged `inBounds: false` instead of silently
 * violating the invariant.
 */
import {
  FAST_CASUAL_BAND_BOUNDS,
  FAST_CASUAL_POST_PIVOT_BAND_BOUNDS,
  STUDY_BAND_BOUNDS,
  STUDY_SKILL_MODES,
} from "@mandarin/shared-constants";
import type { StudyQueueBand, StudySkillMode } from "@mandarin/shared-types";

/** Band order used for allocation, spill and block emission. */
export const STUDY_BAND_ORDER: readonly StudySkillMode[] = Object.freeze([
  STUDY_SKILL_MODES.LISTENING_SPEAKING,
  STUDY_SKILL_MODES.READING_RECOGNITION,
  STUDY_SKILL_MODES.WRITING,
]);

/**
 * Midpoint anchors in per-mille (45 % / 42.5 % / 12.5 %) — integer weights so
 * largest-remainder rounding never touches a float.
 */
export const STUDY_ANCHOR_WEIGHTS: Readonly<Record<StudySkillMode, number>> = Object.freeze({
  [STUDY_SKILL_MODES.LISTENING_SPEAKING]: 450,
  [STUDY_SKILL_MODES.READING_RECOGNITION]: 425,
  [STUDY_SKILL_MODES.WRITING]: 125,
});

const ANCHOR_DENOMINATOR = 1000;

/** The shared bounds expressed as integer percents (40–50 / 40–45 / 10–15). */
const BAND_PERCENT_BOUNDS: Readonly<Record<StudySkillMode, { min: number; max: number }>> =
  Object.freeze({
    [STUDY_SKILL_MODES.LISTENING_SPEAKING]: {
      min: Math.round(STUDY_BAND_BOUNDS.listening_speaking.min * 100),
      max: Math.round(STUDY_BAND_BOUNDS.listening_speaking.max * 100),
    },
    [STUDY_SKILL_MODES.READING_RECOGNITION]: {
      min: Math.round(STUDY_BAND_BOUNDS.reading_recognition.min * 100),
      max: Math.round(STUDY_BAND_BOUNDS.reading_recognition.max * 100),
    },
    [STUDY_SKILL_MODES.WRITING]: {
      min: Math.round(STUDY_BAND_BOUNDS.writing.min * 100),
      max: Math.round(STUDY_BAND_BOUNDS.writing.max * 100),
    },
  });

/** Anchor weights (per-mille) and integer-percent bounds one track allocates by. */
export interface BandProfile {
  anchors: Readonly<Record<StudySkillMode, number>>;
  percentBounds: Readonly<Record<StudySkillMode, { min: number; max: number }>>;
}

/** The standard_hsk profile (45 / 42.5 / 12.5). */
export const STANDARD_BAND_PROFILE: BandProfile = Object.freeze({
  anchors: STUDY_ANCHOR_WEIGHTS,
  percentBounds: BAND_PERCENT_BOUNDS,
});

/** Convert a fractional band-bounds table into integer-percent bounds. */
function toPercentBounds(
  bounds: Readonly<Record<StudySkillMode, { readonly min: number; readonly max: number }>>,
): Readonly<Record<StudySkillMode, { min: number; max: number }>> {
  return Object.freeze({
    [STUDY_SKILL_MODES.LISTENING_SPEAKING]: {
      min: Math.round(bounds.listening_speaking.min * 100),
      max: Math.round(bounds.listening_speaking.max * 100),
    },
    [STUDY_SKILL_MODES.READING_RECOGNITION]: {
      min: Math.round(bounds.reading_recognition.min * 100),
      max: Math.round(bounds.reading_recognition.max * 100),
    },
    [STUDY_SKILL_MODES.WRITING]: {
      min: Math.round(bounds.writing.min * 100),
      max: Math.round(bounds.writing.max * 100),
    },
  });
}

/** The fast_casual profile (80 / 20 / 0), bounds from `FAST_CASUAL_BAND_BOUNDS`. */
export const FAST_CASUAL_BAND_PROFILE: BandProfile = Object.freeze({
  anchors: Object.freeze({
    [STUDY_SKILL_MODES.LISTENING_SPEAKING]: 800,
    [STUDY_SKILL_MODES.READING_RECOGNITION]: 200,
    [STUDY_SKILL_MODES.WRITING]: 0,
  }),
  percentBounds: toPercentBounds(FAST_CASUAL_BAND_BOUNDS),
});

/**
 * The post-pivot fast_casual profile (65 / 35 / 0 midpoints; 65–70 / 30–35 / 0
 * bounds from `FAST_CASUAL_POST_PIVOT_BAND_BOUNDS`). Selected only when the
 * learner has pivoted (Epic 40 / Story 40-2); the pre-pivot profile is unchanged.
 */
export const FAST_CASUAL_POST_PIVOT_BAND_PROFILE: BandProfile = Object.freeze({
  anchors: Object.freeze({
    [STUDY_SKILL_MODES.LISTENING_SPEAKING]: 675,
    [STUDY_SKILL_MODES.READING_RECOGNITION]: 325,
    [STUDY_SKILL_MODES.WRITING]: 0,
  }),
  percentBounds: toPercentBounds(FAST_CASUAL_POST_PIVOT_BAND_BOUNDS),
});

/** Result of one integer band allocation. */
export interface BandAllocation {
  counts: Record<StudySkillMode, number>;
  total: number;
  degraded: boolean;
  bands: StudyQueueBand[];
}

export type BandAvailability = Partial<Record<StudySkillMode, number>>;

/**
 * Integer largest-remainder allocation of `limit` seats over the midpoint
 * anchors. The returned counts always sum to `limit`.
 */
export function anchorTargets(
  limit: number,
  profile: BandProfile = STANDARD_BAND_PROFILE,
): Record<StudySkillMode, number> {
  const counts = {} as Record<StudySkillMode, number>;
  const remainders: Array<{ mode: StudySkillMode; remainder: number; order: number }> = [];
  let allocated = 0;

  STUDY_BAND_ORDER.forEach((mode, order) => {
    const product = limit * profile.anchors[mode];
    const floor = Math.floor(product / ANCHOR_DENOMINATOR);
    counts[mode] = floor;
    allocated += floor;
    remainders.push({ mode, remainder: product % ANCHOR_DENOMINATOR, order });
  });

  // Largest remainder first; ties break by band order (deterministic).
  remainders.sort((a, b) => b.remainder - a.remainder || a.order - b.order);
  let remaining = limit - allocated;
  for (let index = 0; remaining > 0; index += 1, remaining -= 1) {
    counts[remainders[index % remainders.length].mode] += 1;
  }

  return counts;
}

/** Integer bound check: `count * 100` vs the integer-percent bound times `total`. */
export function isBandCountInBounds(
  mode: StudySkillMode,
  count: number,
  total: number,
  profile: BandProfile = STANDARD_BAND_PROFILE,
): boolean {
  if (total <= 0) return false;
  const bounds = profile.percentBounds[mode];
  return count * 100 >= bounds.min * total && count * 100 <= bounds.max * total;
}

/**
 * Allocate `limit` seats across the three bands from the available candidate
 * counts, spilling shortages in band order and flagging `degraded` whenever the
 * result cannot honour the band invariant.
 */
export function allocateBands(
  limit: number,
  available: BandAvailability,
  profile: BandProfile = STANDARD_BAND_PROFILE,
): BandAllocation {
  const targets = anchorTargets(limit, profile);
  const counts = {} as Record<StudySkillMode, number>;
  const short: Record<StudySkillMode, boolean> = {
    listening_speaking: false,
    reading_recognition: false,
    writing: false,
  };
  let hadShortage = false;

  for (const mode of STUDY_BAND_ORDER) {
    const capacity = Math.max(0, Math.floor(available[mode] ?? 0));
    counts[mode] = Math.min(targets[mode], capacity);
    if (counts[mode] < targets[mode]) {
      short[mode] = true;
      hadShortage = true;
    }
  }

  // Spill the shortage of every short band, in band order, into any band that
  // still has unallocated candidates.
  let spill = STUDY_BAND_ORDER.reduce((total, mode) => total + (targets[mode] - counts[mode]), 0);
  for (const mode of STUDY_BAND_ORDER) {
    if (spill <= 0) break;
    const capacity = Math.max(0, Math.floor(available[mode] ?? 0));
    const extra = Math.min(capacity - counts[mode], spill);
    if (extra > 0) {
      counts[mode] += extra;
      spill -= extra;
    }
  }

  const total = STUDY_BAND_ORDER.reduce((sum, mode) => sum + counts[mode], 0);
  const bands: StudyQueueBand[] = STUDY_BAND_ORDER.map((mode) => {
    const count = counts[mode];
    const ratio = total > 0 ? count / total : 0;
    // A partial band is always reported out of bounds, even when its ratio
    // happens to land inside the bound after the spill.
    const inBounds = !short[mode] && isBandCountInBounds(mode, count, total, profile);
    return { skillMode: mode, count, ratio, inBounds };
  });
  const allBandsInBounds = bands.every((band) => band.inBounds);
  const degraded = hadShortage || total < limit || !allBandsInBounds;

  return { counts, total, degraded, bands };
}
