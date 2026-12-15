/**
 * @file apps/backend/src/modules/goal-router/nest/goal-router-nest.controller.ts
 * @description NestJS controller for the goal-router module (Epic 30 / Story 30-3).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `goalRouterDecisions` — `POST /v1/goal-router/decisions` (`RequireAuthGuard`).
 *     Validates the raw goal answers, recomputes the decision server-side and
 *     writes track + goal fields through `LearnerTrackService.setTrack` with
 *     `source = "goal_router"`. Guests get no write path (401 `AUTH_REQUIRED`).
 *
 * Error contract: invalid answers → 400 `VALIDATION_ERROR`
 * (`"Failed to validate goal answers"`); unexpected write failure → 500
 * `UPDATE_FAILED` (`"Failed to update learner track"`). The global
 * `AppExceptionFilter` serializes all errors into the `{ code, message,
 * requestId }` envelope.
 */
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { GoalRouterService } from "../services/GoalRouterService.js";
import { GoalAnswersValidationError, type GoalDecisionResponseDto } from "../types/index.js";

const logger = createLogger("GoalRouterNestController");

@Controller("v1/goal-router")
export class GoalRouterNestController {
  constructor(@Inject(GoalRouterService) private readonly goalRouterService: GoalRouterService) {}

  /** POST /v1/goal-router/decisions — validate, recompute and commit. */
  @Post("decisions")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard)
  async decide(@Body() body: unknown, @Req() req: Request): Promise<GoalDecisionResponseDto> {
    try {
      const userId = req.userId as string;
      return await this.goalRouterService.decideForUser(userId, body);
    } catch (error) {
      if (error instanceof GoalAnswersValidationError) {
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Failed to validate goal answers",
        });
      }
      logger.error("Failed to update learner track", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to update learner track",
      });
    }
  }
}
