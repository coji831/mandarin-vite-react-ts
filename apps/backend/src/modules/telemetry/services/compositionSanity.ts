/**
 * @file apps/backend/src/modules/telemetry/services/compositionSanity.ts
 * @description Epic 47 / Story 47-7: composition sanity (pure, no I/O, no clock).
 *
 * Computes the served mix of composed study queues per skill mode and compares it with the
 * intended band bounds (for example `FAST_CASUAL_BAND_BOUNDS`, the 75-85 / 15-25 / 0 Fast Casual
 * band contract). A weighting bug in a composer therefore shows up as an out-of-band mix.
 *
 * Inputs are plain fixture records of composed queues: per queue, the served item count for each
 * skill mode. The composer owner is not named in a single place: the band allocator
 * (`band-allocator.ts`, Epic 35 / 35-5) owns the integer allocation, and the fast_casual branch of
 * `StudyQueueComposer` (Epic 38 / 38-2) owns the 80/20/0 composition. This module takes an explicit
 * input shape and does not import the composer, so it reads fixtures from either epic the same way.
 *
 * Served mix: the item counts of all queues are summed per skill mode, and each share is the mode
 * count over the total. The comparison uses integer percent arithmetic (the bounds are rounded to
 * whole percents, then `count * 100` is compared with `percent * total`), the same integer rule the
 * band allocator uses, so no float ratio decides a band.
 *
 * Empty input (no queues, or queues with zero items) returns every value 0 with
 * `insufficient: true` and no out-of-band report: there is no mix to judge, which is not an error.
 *
 * No new `ActivityEvent` member is read or written (clause 7).
 */

import type { StudySkillMode } from "@mandarin/shared-types";

/** Multiplier that turns a fractional band bound into an integer percent. */
export const PERCENT_SCALE = 100;

/** Skill modes the composition check covers, in the shared band order. */
export const COMPOSITION_SKILL_MODES: readonly StudySkillMode[] = [
  "listening_speaking",
  "reading_recognition",
  "writing",
];

/** Empty-input value for every count, share and total. */
export const COMPOSITION_EMPTY_VALUE = 0;

/** One composed queue as far as the composition check reads it. */
export interface ComposedQueueFixture {
  /** Stable label for the fixture, carried into the report. */
  label: string;
  /** Served item count per skill mode; a missing mode counts as 0. */
  itemsBySkillMode: Readonly<Partial<Record<StudySkillMode, number>>>;
}

/** Fractional `{ min, max }` share bounds per skill mode (the shared band-bounds shape). */
export type CompositionBounds = Readonly<
  Record<StudySkillMode, { readonly min: number; readonly max: number }>
>;

/** The served mix of one skill mode against its intended band. */
export interface CompositionBandResult {
  skillMode: StudySkillMode;
  /** Served items in this mode across all queues. */
  count: number;
  /** `count / total`, or 0 when there are no items. */
  share: number;
  /** Intended lower share bound (fractional). */
  min: number;
  /** Intended upper share bound (fractional). */
  max: number;
  /** True when the served share sits inside `[min, max]`. False when the mix is empty. */
  inBounds: boolean;
}

/** The composition sanity report over a set of composed queues. */
export interface CompositionSanityResult {
  /** Served items across all queues, all skill modes. */
  totalItems: number;
  /** One entry per skill mode, in the shared band order. */
  bands: CompositionBandResult[];
  /** Skill modes whose served share falls outside the intended band. Empty when insufficient. */
  outOfBand: StudySkillMode[];
  /** True when there are no served items to judge. */
  insufficient: boolean;
}

/** Convert a fractional bound to an integer percent, matching the band allocator. */
function toPercent(fraction: number): number {
  return Math.round(fraction * PERCENT_SCALE);
}

/** Integer share check: `count * 100` against the integer-percent bounds times `total`. */
function isShareInBounds(
  count: number,
  total: number,
  bound: { readonly min: number; readonly max: number },
): boolean {
  const minPercent = toPercent(bound.min);
  const maxPercent = toPercent(bound.max);
  return count * PERCENT_SCALE >= minPercent * total && count * PERCENT_SCALE <= maxPercent * total;
}

/** Non-negative integer item count; anything else is treated as 0 (fixtures are trusted, not parsed). */
function normaliseCount(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

/**
 * Served mix of the composed queues against the intended band bounds.
 *
 * Every skill mode in `COMPOSITION_SKILL_MODES` gets an entry, so a mode the bounds pin to 0 (the
 * Fast Casual writing band) is reported even when no queue serves it. A non-zero count in a band
 * pinned to 0 is out of band and is listed in `outOfBand`.
 */
export function computeCompositionSanity(
  queues: readonly ComposedQueueFixture[],
  bounds: CompositionBounds,
): CompositionSanityResult {
  const counts = {} as Record<StudySkillMode, number>;
  for (const mode of COMPOSITION_SKILL_MODES) {
    counts[mode] = 0;
  }
  for (const queue of queues) {
    for (const mode of COMPOSITION_SKILL_MODES) {
      counts[mode] += normaliseCount(queue.itemsBySkillMode[mode]);
    }
  }

  const totalItems = COMPOSITION_SKILL_MODES.reduce((sum, mode) => sum + counts[mode], 0);
  const insufficient = totalItems === 0;

  const bands: CompositionBandResult[] = COMPOSITION_SKILL_MODES.map((mode) => {
    const count = counts[mode];
    const share = insufficient ? COMPOSITION_EMPTY_VALUE : count / totalItems;
    const inBounds = !insufficient && isShareInBounds(count, totalItems, bounds[mode]);
    return {
      skillMode: mode,
      count,
      share,
      min: bounds[mode].min,
      max: bounds[mode].max,
      inBounds,
    };
  });

  const outOfBand = insufficient
    ? []
    : bands.filter((band) => !band.inBounds).map((band) => band.skillMode);

  return { totalItems, bands, outOfBand, insufficient };
}
