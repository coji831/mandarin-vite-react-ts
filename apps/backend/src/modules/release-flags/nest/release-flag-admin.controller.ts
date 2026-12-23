/**
 * @file apps/backend/src/modules/release-flags/nest/release-flag-admin.controller.ts
 * @description Epic 48 / Story 48-4 with 48-2 audit: `PUT /v1/admin/flags/:flagKey` (ROUTE_PATTERNS
 *   `adminFlagToggle`). Guarded by `AuthGuard` (401 with no token) then `AdminGuard` (403 for a
 *   non-admin token). The body is validated here, before the service, so a refused body writes no
 *   audit row. Body: `{ isEnabled: boolean, rolloutCohort: string[] }`, a full replacement of the
 *   flag's state. Responds with the `{ success, data }` envelope.
 */

import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Param,
  Put,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { AdminGuard } from "../../../nest/guards/admin.guard.js";
import { AuthGuard } from "../../../nest/guards/auth-guard.js";
import { AUTH_GUARD_ERRORS } from "../../../nest/guards/auth-guard.shared.js";
import { createLogger } from "../../../shared/utils/logger.js";
import { ReleaseFlagAdminService } from "../services/release-flag-admin.service.js";
import {
  isReleaseFlagKey,
  type ReleaseFlagKey,
  type ReleaseFlagRow,
} from "../types/release-flags.js";

const logger = createLogger("ReleaseFlagAdminController");

export const FLAG_UPDATE_ERROR_CODE = "UPDATE_ERROR";
export const FLAG_UPDATE_ERROR_MESSAGE = "Failed to update release feature flag";

/** Largest rollout cohort a single write may carry. */
export const MAX_ROLLOUT_COHORT_SIZE = 1000;
/** Longest accepted `User.id` in a cohort. */
export const MAX_COHORT_USER_ID_LENGTH = 64;

const BODY_KEYS: ReadonlySet<string> = new Set(["isEnabled", "rolloutCohort"]);

export interface ReleaseFlagWriteBody {
  isEnabled: boolean;
  rolloutCohort: string[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to update release feature flag: ${detail}`,
  });
}

/** Returns the flag key when it is in the closed release-key set, or throws a 400. */
export function parseFlagKey(value: unknown): ReleaseFlagKey {
  if (!isReleaseFlagKey(value)) {
    throw invalid("flagKey is not a known release flag");
  }
  return value;
}

/** Returns the validated write body, or throws a 400 naming the first invalid field. */
export function parseFlagWriteBody(body: unknown): ReleaseFlagWriteBody {
  if (!isPlainObject(body)) {
    throw invalid("body must be an object");
  }
  for (const key of Object.keys(body)) {
    if (!BODY_KEYS.has(key)) {
      throw invalid(`unknown field "${key}"`);
    }
  }
  const { isEnabled, rolloutCohort } = body;
  if (typeof isEnabled !== "boolean") {
    throw invalid("isEnabled must be a boolean");
  }
  if (!Array.isArray(rolloutCohort)) {
    throw invalid("rolloutCohort must be an array of user ids");
  }
  if (rolloutCohort.length > MAX_ROLLOUT_COHORT_SIZE) {
    throw invalid(`rolloutCohort must hold ${MAX_ROLLOUT_COHORT_SIZE} user ids or fewer`);
  }
  const seen = new Set<string>();
  for (const userId of rolloutCohort) {
    if (
      typeof userId !== "string" ||
      userId.trim().length === 0 ||
      userId.length > MAX_COHORT_USER_ID_LENGTH
    ) {
      throw invalid(
        `rolloutCohort entries must be non-empty strings of ${MAX_COHORT_USER_ID_LENGTH} characters or fewer`,
      );
    }
    if (seen.has(userId)) {
      throw invalid("rolloutCohort must not repeat a user id");
    }
    seen.add(userId);
  }
  return { isEnabled, rolloutCohort: [...rolloutCohort] as string[] };
}

@Controller("v1/admin/flags")
export class ReleaseFlagAdminController {
  constructor(@Inject(ReleaseFlagAdminService) private readonly service: ReleaseFlagAdminService) {}

  /** PUT /v1/admin/flags/:flagKey: sets the flag and appends one audit row. */
  @Put(":flagKey")
  @HttpCode(200)
  @UseGuards(AuthGuard, AdminGuard)
  async setFlag(
    @Param("flagKey") flagKeyParam: string,
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: ReleaseFlagRow }> {
    const flagKey = parseFlagKey(flagKeyParam);
    const write = parseFlagWriteBody(body);

    const user = req.user as { userId?: unknown } | undefined;
    if (!user || typeof user.userId !== "string") {
      throw new UnauthorizedException(AUTH_GUARD_ERRORS.missing);
    }

    try {
      const row = await this.service.setFlag({
        actorUserId: user.userId,
        flagKey,
        isEnabled: write.isEnabled,
        rolloutCohort: write.rolloutCohort,
      });
      return { success: true, data: row };
    } catch (error) {
      logger.error(FLAG_UPDATE_ERROR_MESSAGE, error);
      throw new InternalServerErrorException({
        code: FLAG_UPDATE_ERROR_CODE,
        message: FLAG_UPDATE_ERROR_MESSAGE,
      });
    }
  }
}
