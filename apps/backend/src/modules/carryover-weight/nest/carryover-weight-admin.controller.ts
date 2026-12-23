/**
 * @file apps/backend/src/modules/carryover-weight/nest/carryover-weight-admin.controller.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): the admin routes for the carryover weight,
 *   `GET /v1/admin/carryover/weight` (read) and `PUT /v1/admin/carryover/weight` (write, ROUTE_PATTERNS
 *   `adminCarryoverWeight`). Both carry `AuthGuard` (401 with no token) then `AdminGuard` (403 for a
 *   non-admin token). The PUT body is validated here, before the service, so a refused body writes no
 *   audit row. Body: `{ weight: number }`, a finite number from CARRYOVER_WEIGHT_MIN to CARRYOVER_WEIGHT_MAX.
 */

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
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
import { validateCarryoverWeight } from "../services/carryover-weight-validation.js";
import { CarryoverWeightService } from "../services/carryover-weight.service.js";
import { CarryoverWeightValidationError } from "../types/carryover-weight.js";

const logger = createLogger("CarryoverWeightAdminController");

export const CARRYOVER_WEIGHT_UPDATE_ERROR_CODE = "UPDATE_ERROR";
export const CARRYOVER_WEIGHT_UPDATE_ERROR_MESSAGE = "Failed to update carryover weight";
export const CARRYOVER_WEIGHT_LOAD_ERROR_CODE = "LOAD_ERROR";
export const CARRYOVER_WEIGHT_LOAD_ERROR_MESSAGE = "Failed to load carryover weight";

const BODY_KEYS: ReadonlySet<string> = new Set(["weight"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to update carryover weight: ${detail}`,
  });
}

/** Returns the validated weight, or throws a 400 naming the first invalid part of the body. */
export function parseCarryoverWeightBody(body: unknown): number {
  if (!isPlainObject(body)) {
    throw invalid("body must be an object");
  }
  for (const key of Object.keys(body)) {
    if (!BODY_KEYS.has(key)) {
      throw invalid(`unknown field "${key}"`);
    }
  }
  try {
    return validateCarryoverWeight(body.weight);
  } catch (error) {
    if (error instanceof CarryoverWeightValidationError) {
      throw invalid(error.message);
    }
    throw error;
  }
}

function requireActorUserId(req: Request): string {
  const user = req.user as { userId?: unknown } | undefined;
  if (!user || typeof user.userId !== "string") {
    throw new UnauthorizedException(AUTH_GUARD_ERRORS.missing);
  }
  return user.userId;
}

@Controller("v1/admin/carryover")
export class CarryoverWeightAdminController {
  constructor(@Inject(CarryoverWeightService) private readonly service: CarryoverWeightService) {}

  /** GET /v1/admin/carryover/weight: the weight in effect (the default when none is stored). */
  @Get("weight")
  @UseGuards(AuthGuard, AdminGuard)
  async getWeight(): Promise<{ success: true; data: { weight: number } }> {
    try {
      const weight = await this.service.readWeight();
      return { success: true, data: { weight } };
    } catch (error) {
      logger.error(CARRYOVER_WEIGHT_LOAD_ERROR_MESSAGE, error);
      throw new InternalServerErrorException({
        code: CARRYOVER_WEIGHT_LOAD_ERROR_CODE,
        message: CARRYOVER_WEIGHT_LOAD_ERROR_MESSAGE,
      });
    }
  }

  /** PUT /v1/admin/carryover/weight: sets the weight and appends one audit row. */
  @Put("weight")
  @HttpCode(200)
  @UseGuards(AuthGuard, AdminGuard)
  async setWeight(
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: { weight: number } }> {
    const weight = parseCarryoverWeightBody(body);
    const actorUserId = requireActorUserId(req);
    try {
      const saved = await this.service.setWeight({ actorUserId, weight });
      return { success: true, data: { weight: saved } };
    } catch (error) {
      logger.error(CARRYOVER_WEIGHT_UPDATE_ERROR_MESSAGE, error);
      throw new InternalServerErrorException({
        code: CARRYOVER_WEIGHT_UPDATE_ERROR_CODE,
        message: CARRYOVER_WEIGHT_UPDATE_ERROR_MESSAGE,
      });
    }
  }
}
