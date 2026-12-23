/**
 * @file apps/backend/src/modules/goal-router/nest/goal-router-nest.controller.ts
 * @description NestJS controller for the goal-router module (Epic 30 / Story 30-3;
 * Story 35-13 preview route).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `goalRouterDecisions` — `POST /v1/goal-router/decisions` (`RequireAuthGuard`).
 *     Validates the raw goal answers, recomputes the decision server-side and
 *     writes track + goal fields through `LearnerTrackService.setTrack` with
 *     `source = "goal_router"`. Guests get no write path (401 `AUTH_REQUIRED`).
 *   - `goalRouterPreview` — `GET /v1/goal-router/preview` (public, read-only).
 *     Serves `{ standardHsk, fastCasual }` from the provider map; no auth, no
 *     request input and no writes (`PhaseGate.track` / `LearnerTrackHistory`
 *     are untouched).
 *
 * Error contract: invalid answers → 400 `VALIDATION_ERROR`
 * (`"Failed to validate goal answers"`); unexpected write failure → 500
 * `UPDATE_FAILED` (`"Failed to update learner track"`); preview failure → 500
 * `LOAD_FAILED` (`"Failed to load loop preview"`). The global
 * `AppExceptionFilter` serializes all errors into the `{ code, message,
 * requestId }` envelope.
 */
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import type { LoopPreviewResponse } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { GoalRouterService } from "../services/GoalRouterService.js";
import { LoopPreviewService } from "../services/LoopPreviewService.js";
import { GoalAnswersValidationError, type GoalDecisionResponseDto } from "../types/index.js";

const logger = createLogger("GoalRouterNestController");

@Controller("v1/goal-router")
export class GoalRouterNestController {
  constructor(
    @Inject(GoalRouterService) private readonly goalRouterService: GoalRouterService,
    @Inject(LoopPreviewService) private readonly loopPreviewService: LoopPreviewService,
  ) {}

  /** POST /v1/goal-router/decisions — validate, recompute and commit. */
  @Post("decisions")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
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

  /** GET /v1/goal-router/preview — public read-only loop previews. */
  @Get("preview")
  async getPreview(): Promise<LoopPreviewResponse> {
    try {
      return await this.loopPreviewService.getPreview();
    } catch (error) {
      logger.error("Failed to load loop preview", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load loop preview",
      });
    }
  }
}
