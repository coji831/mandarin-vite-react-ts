/**
 * @file apps/backend/src/modules/hsk-goal/nest/hsk-goal-nest.controller.ts
 * @description NestJS controller for the signed-in learner's HSK goal (Epic 55 / Story 55-2).
 *
 * Routes (ROUTE_PATTERNS.hskGoal):
 *   - `GET /v1/hsk/goal` -> `RequireAuthGuard`. Returns `{ success, data: { level } }`; `level` is null when no goal is set.
 *   - `PUT /v1/hsk/goal` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Body is exactly `{ level: 1 | 2 }`; any
 *     other shape or level is 400 `VALIDATION_ERROR`.
 *
 * A guest gets 401 `AUTH_REQUIRED` before the handler runs (a guest keeps the goal in device storage).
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
import type { HskGoalEnvelope, HskGoalLevel } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { HskGoalService } from "../services/HskGoalService.js";
import { HSK_GOAL_LEVELS, isHskGoalLevel } from "../types/hsk-goal.js";

const logger = createLogger("HskGoalNestController");

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to save HSK goal: ${detail}`,
  });
}

/** Returns the validated level, or throws a 400 naming what is wrong. */
function parseUpdateBody(body: unknown): HskGoalLevel {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalid("body must be an object");
  }
  const unknownKey = Object.keys(body).find((key) => key !== "level");
  if (unknownKey !== undefined) {
    throw invalid(`unknown field "${unknownKey}"`);
  }
  const { level } = body as { level?: unknown };
  if (!isHskGoalLevel(level)) {
    throw invalid(`level must be one of ${HSK_GOAL_LEVELS.join(", ")}`);
  }
  return level;
}

function requireUserId(req: Request, message: string): string {
  const userId = req.userId as string | undefined;
  if (!userId) {
    throw new UnauthorizedException({
      code: "AUTH_REQUIRED",
      message,
    });
  }
  return userId;
}

@Controller("v1/hsk")
export class HskGoalNestController {
  constructor(@Inject(HskGoalService) private readonly service: HskGoalService) {}

  /** GET /v1/hsk/goal: the caller's HSK goal. */
  @Get("goal")
  @UseGuards(RequireAuthGuard)
  async get(@Req() req: Request): Promise<HskGoalEnvelope> {
    const userId = requireUserId(req, "Failed to load HSK goal");
    try {
      return { success: true, data: await this.service.get(userId) };
    } catch (err) {
      logger.error("Failed to load HSK goal", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load HSK goal",
      });
    }
  }

  /** PUT /v1/hsk/goal: sets the caller's HSK goal. */
  @Put("goal")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async put(@Body() body: unknown, @Req() req: Request): Promise<HskGoalEnvelope> {
    const level = parseUpdateBody(body);
    const userId = requireUserId(req, "Failed to save HSK goal");
    try {
      return { success: true, data: await this.service.set(userId, level) };
    } catch (err) {
      logger.error("Failed to save HSK goal", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save HSK goal",
      });
    }
  }
}
