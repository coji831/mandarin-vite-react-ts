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
import type { ProgressSummaryEnvelope } from "@mandarin/shared-types";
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

@Controller("v1/progress")
export class ProgressNestController {
  constructor(@Inject(ProgressSummaryService) private readonly summaries: ProgressSummaryService) {}

  /** GET /v1/progress/summary — the signed-in learner's HSK 1 counts and this week's activity. */
  @Get("summary")
  @UseGuards(RequireAuthGuard)
  async summary(
    @Query("tzOffsetMinutes") rawOffset: unknown,
    @Req() req: Request,
  ): Promise<ProgressSummaryEnvelope> {
    const userId = req.userId;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_REQUIRED",
        message: "Please sign in to access this feature",
      });
    }
    const offset = parseTzOffsetQuery(rawOffset);
    if (offset === null) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate progress summary: tzOffsetMinutes is required, -840 to 840",
      });
    }
    try {
      return { success: true, data: await this.summaries.summary(userId, offset) };
    } catch (error) {
      logger.error("Failed to load progress summary", error);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load progress summary",
      });
    }
  }
}
