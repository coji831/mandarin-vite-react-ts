/**
 * @file apps/backend/src/modules/progress/nest/progress-nest.controller.ts
 * @description `GET /v1/progress/summary?tzOffsetMinutes=` (Epic 53 / Story 53-2). Signed in only: a guest gets 401 from
 *   `RequireAuthGuard` before this handler runs. The offset is minutes east of UTC; a missing or out-of-range offset is 400.
 */
import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  InternalServerErrorException,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import type {
  HskGoalLevel,
  HskLevelTotalsEnvelope,
  ProgressSummaryEnvelope,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { ProgressSummaryService, isValidTzOffset } from "../services/ProgressSummaryService.js";

const logger = createLogger("ProgressNestController");

/** Parses the query value: a whole number of minutes, or null when it is missing or not a number. */
export function parseTzOffsetQuery(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^-?\d+$/.test(raw)) return null;
  const value = Number(raw);
  return isValidTzOffset(value) ? value : null;
}

/** The `level` query: 1 or 2, and 1 when it is left out. Anything else is null. */
export function parseLevelQuery(raw: unknown): HskGoalLevel | null {
  if (raw === undefined) return 1;
  return raw === "1" ? 1 : raw === "2" ? 2 : null;
}

function requireLevel(raw: unknown): HskGoalLevel {
  const level = parseLevelQuery(raw);
  if (level === null) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to validate progress level: level is 1 or 2",
    });
  }
  return level;
}

@Controller("v1/progress")
export class ProgressNestController {
  constructor(@Inject(ProgressSummaryService) private readonly summaries: ProgressSummaryService) {}

  /** GET /v1/progress/level-totals — how many words and writing-list characters a level has. Public. */
  @Get("level-totals")
  async levelTotals(@Query("level") rawLevel: unknown): Promise<HskLevelTotalsEnvelope> {
    const level = requireLevel(rawLevel);
    try {
      return { success: true, data: await this.summaries.levelTotals(level) };
    } catch (error) {
      logger.error("Failed to load level totals", error);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load level totals",
      });
    }
  }

  /** GET /v1/progress/summary — the signed-in learner's counts for a level and this week's activity. */
  @Get("summary")
  @UseGuards(RequireAuthGuard)
  async summary(
    @Query("tzOffsetMinutes") rawOffset: unknown,
    @Req() req: Request,
    @Query("level") rawLevel?: unknown,
  ): Promise<ProgressSummaryEnvelope> {
    const userId = req.userId;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_REQUIRED",
        message: "Failed to load progress summary",
      });
    }
    const offset = parseTzOffsetQuery(rawOffset);
    if (offset === null) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate progress summary: tzOffsetMinutes is required, -840 to 840",
      });
    }
    const level = requireLevel(rawLevel);
    try {
      const data = await this.summaries.summary(userId, offset, new Date(), level);
      return { success: true, data };
    } catch (error) {
      logger.error("Failed to load progress summary", error);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load progress summary",
      });
    }
  }
}
