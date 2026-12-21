/**
 * FSRS parameters shared by frontend and backend.
 * The default weight vector is read from the pinned ts-fsrs (5.4.1, FSRS-6, 21 values).
 */
import { default_w } from "ts-fsrs";
import { InvalidRetentionError, InvalidWeightsError } from "./errors.js";

/** Engine identifier stored in UserSrsParams.fsrsVersion. ts-fsrs 5.4.1 implements FSRS-6. */
export const FSRS_VERSION = "fsrs-6";

/** Number of trainable FSRS-6 weights. */
export const FSRS_WEIGHT_COUNT = 21;

export const MIN_REQUEST_RETENTION = 0.85;
export const MAX_REQUEST_RETENTION = 0.9;
export const DEFAULT_REQUEST_RETENTION = 0.9;

export interface SrsParams {
  readonly requestRetention: number;
  readonly weights: readonly number[];
}

/** One shared default weight set (ts-fsrs default_w) at the default retention. */
export const DEFAULT_PARAMS: SrsParams = Object.freeze({
  requestRetention: DEFAULT_REQUEST_RETENTION,
  weights: Object.freeze([...default_w]),
});

/**
 * Throws InvalidRetentionError outside the 0.85-0.90 band (inclusive).
 * Never clamps: an out-of-band value is an error, not a silent adjustment.
 */
export function assertRequestRetention(retention: number): number {
  if (
    typeof retention !== "number" ||
    !Number.isFinite(retention) ||
    retention < MIN_REQUEST_RETENTION ||
    retention > MAX_REQUEST_RETENTION
  ) {
    throw new InvalidRetentionError(retention);
  }
  return retention;
}

/** Throws InvalidWeightsError unless the vector has 21 finite numbers. */
export function assertWeights(weights: readonly number[]): readonly number[] {
  if (
    weights.length !== FSRS_WEIGHT_COUNT ||
    !weights.every((w) => typeof w === "number" && Number.isFinite(w))
  ) {
    throw new InvalidWeightsError(weights.length);
  }
  return weights;
}
