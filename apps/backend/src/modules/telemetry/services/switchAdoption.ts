/**
 * @file apps/backend/src/modules/telemetry/services/switchAdoption.ts
 * @description Epic 47 / Story 47-5: switch adoption from `PathTransitionEvent` rows (pure, no I/O,
 *   no clock).
 *
 *   A switch is one `PathTransitionEvent` row (Fast Casual -> Standard HSK, Epic 41). A switch is
 *   completed when `confirmed_at` is set. Adoption is completed switches over all triggered
 *   switches, counted once per `transition_id`. The metric reads committed transition rows only and
 *   introduces no event name: `PathTransitionEvent` is a Prisma model, not an `ActivityEvent` type.
 *
 *   FIXTURE-ONLY: no committed writer of `PathTransitionEvent` exists yet (Epic 41 gap). In
 *   production the rows come from `TelemetryReadRepository.listPathTransitions` and are empty until
 *   Epic 41 ships a writer; this function is exercised only on fixture rows until then.
 *
 *   An empty input returns `value: 0` with `insufficient: true`, never an error.
 */

import type { PathTransitionReadRow } from "../repositories/TelemetryReadRepository.js";

/** The fields of a `PathTransitionEvent` row this metric reads. */
export type SwitchTransitionRecord = Pick<
  PathTransitionReadRow,
  "transitionId" | "triggeredAt" | "confirmedAt"
>;

/** Switch adoption: `value` is `numerator / denominator`, or 0 when the denominator is 0. */
export interface SwitchAdoptionResult {
  value: number;
  /** True when no switch was triggered, so the value is not a measurement. */
  insufficient: boolean;
  /** Completed switches (`confirmedAt` set). */
  numerator: number;
  /** Triggered switches (distinct `transitionId`). */
  denominator: number;
}

/**
 * Completed switches over triggered switches. Rows are keyed by `transitionId`; the first record for
 * an id wins, so a duplicated fixture or read cannot inflate either count.
 */
export function computeSwitchAdoption(
  transitions: readonly SwitchTransitionRecord[],
): SwitchAdoptionResult {
  const byId = new Map<string, SwitchTransitionRecord>();
  for (const transition of transitions) {
    if (!byId.has(transition.transitionId)) byId.set(transition.transitionId, transition);
  }

  const denominator = byId.size;
  let numerator = 0;
  for (const transition of byId.values()) {
    if (transition.confirmedAt !== null) numerator += 1;
  }

  if (denominator === 0) {
    return { value: 0, insufficient: true, numerator: 0, denominator: 0 };
  }
  return { value: numerator / denominator, insufficient: false, numerator, denominator };
}
