/**
 * Typed errors thrown by @mandarin/srs-core.
 * Messages follow the repo convention: "Failed to {action} {resource}".
 */

export class InvalidRetentionError extends Error {
  readonly retention: number;

  constructor(retention: number) {
    super(
      `Failed to validate requestRetention: ${String(retention)} is outside the 0.85-0.90 band`,
    );
    this.name = "InvalidRetentionError";
    this.retention = retention;
  }
}

export class InvalidWeightsError extends Error {
  readonly length: number;

  constructor(length: number) {
    super(
      `Failed to validate FSRS weights: expected 21 finite numbers, received ${length} entries (or non-finite values)`,
    );
    this.name = "InvalidWeightsError";
    this.length = length;
  }
}
