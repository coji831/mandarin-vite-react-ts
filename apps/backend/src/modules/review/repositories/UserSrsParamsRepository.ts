/**
 * @file apps/backend/src/modules/review/repositories/UserSrsParamsRepository.ts
 * @description Prisma data access for per-user FSRS parameters (`UserSrsParams`, Epic 45 / Story 45-03).
 *
 * Read path (every schedule call): `findParams` returns the user's stored parameters.
 * - No row: the shared `DEFAULT_PARAMS` from `@mandarin/srs-core`. No row is created on read.
 * - A row that fails validation (retention outside 0.85-0.90, fsrsVersion mismatch, weight count
 *   not 21, non-finite weight): `DEFAULT_PARAMS` is returned and a warning is logged. Never silent.
 * - A guest (no userId) gets `DEFAULT_PARAMS` without a Prisma call (P0-1 pattern).
 *
 * Write path: only `saveRetention` (a retention change) and `saveFit` (the fitting job, Story 45-05).
 * A plain review never writes here. Retention is validated before any Prisma call and is never clamped.
 */
import { Prisma, type UserSrsParams } from "@prisma/client";
import {
  DEFAULT_PARAMS,
  FSRS_VERSION,
  assertRequestRetention,
  assertWeights,
  type SrsParams,
} from "@mandarin/srs-core";
import { prisma, type PrismaClientType } from "../../../shared/infrastructure/database/client.js";
import { createLogger } from "../../../shared/utils/logger.js";

const logger = createLogger("UserSrsParamsRepository");

type ParseResult = { ok: true; params: SrsParams } | { ok: false; reason: string };

/** Cadence state written with a fit: when it ran and the review count it saw (Story 45-05). */
export interface FitState {
  fittedAt: Date;
  reviewCountAtFit: number;
}

/** Validates a stored row. Returns the params, or the reason the row cannot be used. */
function parseStoredParams(row: UserSrsParams): ParseResult {
  if (row.fsrsVersion !== FSRS_VERSION) {
    return { ok: false, reason: `unsupported fsrsVersion "${row.fsrsVersion}"` };
  }
  if (!Array.isArray(row.weights)) {
    return { ok: false, reason: "weights is missing or not an array" };
  }
  try {
    const requestRetention = assertRequestRetention(row.requestRetention);
    const weights = assertWeights(row.weights as unknown[] as number[]);
    return { ok: true, params: { requestRetention, weights: [...weights] } };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

function requireUserId(userId: string | undefined, action: string): asserts userId is string {
  if (!userId) {
    throw new Error(`Failed to ${action}: userId is required`);
  }
}

export class UserSrsParamsRepository {
  /** Defaults to the shared client; tests inject their own client (same seam as ReviewRepository). */
  constructor(private readonly db: PrismaClientType = prisma) {}

  /**
   * Read the user's FSRS parameters for scheduling. Never throws on a bad row; never creates a row.
   * Database errors other than a missing row propagate to the caller.
   */
  async findParams(userId: string | undefined): Promise<SrsParams> {
    if (!userId) {
      return DEFAULT_PARAMS;
    }
    const row = await this.db.userSrsParams.findUnique({ where: { userId } });
    if (!row) {
      return DEFAULT_PARAMS;
    }
    const parsed = parseStoredParams(row);
    if (!parsed.ok) {
      logger.warn(
        `Failed to load UserSrsParams for user ${userId}: ${parsed.reason}; using default parameters`,
      );
      return DEFAULT_PARAMS;
    }
    return parsed.params;
  }

  /**
   * Persist a retention change. Creates the row with the default weights (source `default`) when
   * absent; an existing row keeps its weights and source. Throws InvalidRetentionError outside 0.85-0.90
   * before any Prisma call.
   */
  async saveRetention(userId: string, requestRetention: number): Promise<void> {
    requireUserId(userId, "save retention");
    const retention = assertRequestRetention(requestRetention);
    await this.db.userSrsParams.upsert({
      where: { userId },
      update: { requestRetention: retention },
      create: {
        userId,
        fsrsVersion: FSRS_VERSION,
        requestRetention: retention,
        weights: [...DEFAULT_PARAMS.weights] as Prisma.InputJsonValue,
        source: "default",
      },
    });
  }

  /**
   * Read the last successful fit's cadence state (Story 45-05). Returns null when the user has no
   * row or the row was never fitted (`fittedAt` NULL). Never throws on a bad weight row: cadence
   * only reads the two columns, the weights are validated on the scheduling read path.
   */
  async findFitState(userId: string): Promise<{ fittedAt: Date; reviewCountAtFit: number } | null> {
    requireUserId(userId, "read fitted parameters");
    const row = await this.db.userSrsParams.findUnique({
      where: { userId },
      select: { fittedAt: true, reviewCountAtFit: true },
    });
    if (!row || row.fittedAt === null || row.reviewCountAtFit === null) {
      return null;
    }
    return { fittedAt: row.fittedAt, reviewCountAtFit: row.reviewCountAtFit };
  }

  /**
   * Persist a fitted parameter set (source `fitted`) with the cadence state of that fit
   * (`fittedAt`, `reviewCountAtFit`). Validates retention, the 21 weights and the fit state before
   * any Prisma call. Used only by the fitting job (Story 45-05).
   */
  async saveFit(userId: string, params: SrsParams, fit: FitState): Promise<void> {
    requireUserId(userId, "save fitted parameters");
    const requestRetention = assertRequestRetention(params.requestRetention);
    const weights = [...assertWeights(params.weights)];
    if (!(fit.fittedAt instanceof Date) || Number.isNaN(fit.fittedAt.getTime())) {
      throw new Error("Failed to save fitted parameters: fittedAt must be a valid Date");
    }
    if (!Number.isInteger(fit.reviewCountAtFit) || fit.reviewCountAtFit < 0) {
      throw new Error(
        "Failed to save fitted parameters: reviewCountAtFit must be a non-negative integer",
      );
    }
    const data = {
      fsrsVersion: FSRS_VERSION,
      requestRetention,
      weights: weights as Prisma.InputJsonValue,
      source: "fitted",
      fittedAt: fit.fittedAt,
      reviewCountAtFit: fit.reviewCountAtFit,
    };
    await this.db.userSrsParams.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }
}
