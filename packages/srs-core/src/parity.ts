/**
 * Parity runner for the shared fixtures in `packages/srs-core/fixtures/parity.json`.
 *
 * The same `runParityCase` runs in the backend (Node) and the frontend (jsdom) test environments,
 * and its output is compared with exact equality against the fixture's `expect` block. The
 * serialization is the comparison surface: Dates become epoch-ms integers, integers stay numbers,
 * and every non-integer number becomes a fixed six-decimal string, so a divergence shows as a
 * changed string rather than a float that tolerance could hide.
 *
 * Fixtures are data. This module computes outputs only when `scripts/generate-parity-fixtures.mjs`
 * regenerates the expected blocks; the suite never derives an expectation from the engine.
 */
import { InvalidRetentionError } from "./errors.js";
import { createCard, getRetrievability, next, repeat, type SrsGrade } from "./scheduler.js";
import type { SrsParams } from "./params.js";

export interface ParityParamSet {
  readonly requestRetention: number;
  readonly weights: readonly number[];
}

export interface ParityHistoryStep {
  readonly at: string;
  readonly grade: SrsGrade;
}

export interface ParityCase {
  readonly id: string;
  readonly paramSet: string;
  readonly start: string;
  readonly history: readonly ParityHistoryStep[];
  readonly queryAt: string;
  readonly expect: unknown;
}

export interface ParityFixture {
  readonly fixtureVersion: number;
  readonly engine: string;
  readonly paramSets: Readonly<Record<string, ParityParamSet>>;
  readonly cases: readonly ParityCase[];
}

function serializeValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return Number.isInteger(value) ? value : value.toFixed(6);
  if (Array.isArray(value)) return value.map(serializeValue);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) out[key] = serializeValue(inner);
    return out;
  }
  return value;
}

/**
 * Runs one fixture case through srs-core and returns its serialized output, or
 * `{ error: "InvalidRetentionError" }` when the parameter set is outside the retention band.
 */
export function runParityCase(paramSet: ParityParamSet, fixtureCase: ParityCase): unknown {
  const params: SrsParams = {
    requestRetention: paramSet.requestRetention,
    weights: paramSet.weights,
  };
  try {
    let card = createCard(new Date(fixtureCase.start));
    const initial = serializeValue(card);
    const steps: unknown[] = [];
    for (const step of fixtureCase.history) {
      const outcome = next(card, new Date(step.at), step.grade, params);
      card = outcome.card;
      steps.push(serializeValue(outcome));
    }
    const queryAt = new Date(fixtureCase.queryAt);
    return serializeValue({
      initial,
      steps,
      preview: repeat(card, queryAt, params),
      retrievability: getRetrievability(card, queryAt, params),
    });
  } catch (error) {
    if (error instanceof InvalidRetentionError) return { error: "InvalidRetentionError" };
    throw error;
  }
}
