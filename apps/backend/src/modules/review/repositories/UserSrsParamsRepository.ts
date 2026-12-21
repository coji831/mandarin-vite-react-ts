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
import { prisma } from "../../../shared/infrastructure/database/client.js";
import { createLogger } from "../../../shared/utils/logger.js";

const logger = createLogger("UserSrsParamsRepository");

type ParseResult = { ok: true; params: SrsParams } | { ok: false; reason: string };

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

export class UserSrsParamsRepository {
  /**
   * Read the user's FSRS parameters for scheduling. Never throws on a bad row; never creates a row.
   * Database errors other than a missing row propagate to the caller.
   */
  async findParams(userId: string | undefined): Promise<SrsParams> {
    if (!userId) {
      return DEFAULT_PARAMS;
    }
    const row = await prisma.userSrsParams.findUnique({ where: { userId } });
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
    await prisma.userSrsParams.upsert({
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
   * Persist a fitted parameter set (source `fitted`). Validates retention and the 21 weights before
   * any Prisma call. Used only by the fitting job (Story 45-05).
   */
  async saveFit(userId: string, params: SrsParams): Promise<void> {
    requireUserId(userId, "save fitted parameters");
    const requestRetention = assertRequestRetention(params.requestRetention);
    const weights = [...assertWeights(params.weights)];
    const data = {
      fsrsVersion: FSRS_VERSION,
      requestRetention,
      weights: weights as Prisma.InputJsonValue,
      source: "fitted",
    };
    await prisma.userSrsParams.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }
}

function requireUserId(userId: string | undefined, action: string): asserts userId is string {
  if (!userId) {
    throw new Error(`Failed to ${action}: userId is required`);
  }
}
